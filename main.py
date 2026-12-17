"""Smart Sort — FastAPI for local use and Vercel. No training at request time."""

import json
import logging
import math
from functools import lru_cache
from pathlib import Path
from time import perf_counter
from zipfile import ZipFile

import numpy as np
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from inference import ARCHIVE, BASE, DEFAULT, LABELS, MODELS, predict_many
from starlette.concurrency import run_in_threadpool

app = FastAPI(title="Smart Sort API", version="3.0.0")
ROOT = Path(__file__).resolve().parent
PAGE = (ROOT / "templates/index.html").read_text(encoding="utf-8")
MAX_N = 100_000
MAX_BATCH = 100
MAX_BYTES = 3_000_000
app.mount("/lab", StaticFiles(directory=ROOT / "lab"), name="lab")


def error(message, status=400):
    return JSONResponse({"error": message}, status_code=status)


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def home():
    return HTMLResponse(PAGE, headers={"Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff"})


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "model": DEFAULT,
        "architecture": BASE.arch,
        "feature_count": len(BASE.names),
        "model_count": len(MODELS),
        "labels": LABELS,
        "max_array_size": MAX_N,
        "max_batch": MAX_BATCH,
    }


@app.get("/api/models")
def models():
    return {"default": DEFAULT, "labels": LABELS, "models": [m.describe() for m in MODELS.values()]}


# Only public reports can be retrieved. No user-provided archive or file path is accepted.
ASSETS = {
    "training_history.png": "training/training_history.png",
    "confusion_matrix.png": "test/confusion_matrix.png",
    "classification_report.png": "test/classification_report.png",
    "metrics.json": "test/metrics.json",
    "config.json": "config.json",
    "training_history.npy": "training/training_history.npy",
    "confusion_matrix.npy": "test/confusion_matrix.npy",
}


@lru_cache(maxsize=40)
def artifact(key, name):
    with ZipFile(ARCHIVE) as z:
        return z.read(f"ket_qua/{key}/{ASSETS[name]}")


@app.get("/api/results/{key}/{name}", include_in_schema=False)
def report_file(key: str, name: str):
    if key not in MODELS or name not in ASSETS:
        return error("Không tìm thấy tệp kết quả.", 404)
    mime = {".png": "image/png", ".json": "application/json", ".npy": "application/octet-stream"}[
        Path(name).suffix
    ]
    return Response(
        artifact(key, name),
        media_type=mime,
        headers={
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": f'inline; filename="{key}_{name}"',
        },
    )


def validate(data):
    if not isinstance(data, dict) or ("array" in data) == ("arrays" in data):
        raise ValueError("Cần đúng một trường array hoặc arrays.")
    ids = data.get("models", [DEFAULT])
    if (
        not isinstance(ids, list)
        or not 1 <= len(ids) <= len(MODELS)
        or any(type(k) is not str or k not in MODELS for k in ids)
        or len(ids) != len(set(ids))
    ):
        raise ValueError("Chọn từ 1 đến 12 mã mô hình hợp lệ, không trùng nhau.")
    rows = data["arrays"] if "arrays" in data else [data["array"]]
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_BATCH:
        raise ValueError("Mỗi lần dự đoán nhận từ 1 đến 100 mảng.")
    arrays = []
    total = 0
    for j, values in enumerate(rows, 1):
        if not isinstance(values, list) or not 2 <= len(values) <= MAX_N:
            raise ValueError(f"Mảng {j} cần từ 2 đến 100.000 phần tử.")
        total += len(values)
        if total > MAX_N:
            raise ValueError("Tổng số phần tử của các mảng vượt 100.000.")
        for i, v in enumerate(values, 1):
            try:
                ok = type(v) in (int, float) and math.isfinite(v)
            except OverflowError:
                ok = False
            if not ok:
                raise ValueError(f"Phần tử {i} của mảng {j} phải là số thực hữu hạn.")
        arrays.append(np.asarray(values, dtype=np.float64))
    return arrays, ids


def infer(arrays, ids):
    results = []
    for a in arrays:
        start = perf_counter()
        row = predict_many(a, ids)
        row["inference_ms"] = (perf_counter() - start) * 1000
        warnings = []
        if len(a) > 10000:
            warnings.append("Mảng dài hơn mức tối đa 10.000 phần tử quan sát ở tập train.")
        if row["minimum"] < -1000 or row["maximum"] > 1000:
            warnings.append("Có số ngoài khoảng tham chiếu [−1.000, 1.000] của bộ sinh.")
        row["warnings"] = warnings
        results.append(row)
    return results


@app.post("/api/predict")
async def api_predict(request: Request):
    """Send array or arrays plus an optional list of IDs from GET /api/models."""
    raw = bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw) > MAX_BYTES:
            return error("Dữ liệu vượt giới hạn 3 MB.", 413)
    try:
        data = json.loads(raw)
    except (ValueError, UnicodeError, RecursionError):
        return error("JSON không hợp lệ.")
    try:
        arrays, ids = validate(data)
    except ValueError as exc:
        return error(str(exc))
    try:
        results = await run_in_threadpool(infer, arrays, ids)
        payload = results[0] if "array" in data else {"results": results, "models": ids}
        return JSONResponse(payload, headers={"Cache-Control": "no-store"})
    except Exception:
        logging.getLogger(__name__).exception("Smart Sort inference failed")
        return error("Không thể thực hiện dự đoán.", 500)


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8000)
