"""Load the actual experiment archive once. Ordered scalers are bound to their own weights."""

import json
from dataclasses import dataclass
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from features import FEATURE_NAMES, extract_features

ROOT = Path(__file__).resolve().parent
ARCHIVE = ROOT / "models" / "ket_qua.zip"
LABELS = ("quick_sort", "shell_sort", "tim_sort")
DEFAULT = "A_64_32_1000e"


@dataclass(frozen=True)
class Model:
    id: str
    dataset: str
    names: tuple
    param: tuple
    mean: np.ndarray
    std: np.ndarray
    arch: tuple
    config: dict
    metrics: dict

    def describe(self):
        return {
            "id": self.id,
            "dataset": self.dataset,
            "features": self.names,
            "architecture": self.arch,
            "parameters": sum(a.size for a in self.param),
            "config": self.config,
            "metrics": self.metrics,
        }


def load_runs():
    models = {}
    with ZipFile(ARCHIVE) as z:
        for group in "ABCD":
            for h1, h2 in [(64, 32), (32, 16), (16, 8)]:
                key = f"{group}_{h1}_{h2}_1000e"
                prefix = f"ket_qua/{key}/"
                config = json.loads(z.read(prefix + "config.json"))
                metrics = json.loads(z.read(prefix + "test/metrics.json"))
                with np.load(BytesIO(z.read(prefix + "model.npz")), allow_pickle=False) as data:
                    param = tuple(data[k] for k in ("W1", "b1", "W2", "b2", "W3", "b3"))
                with np.load(
                    BytesIO(z.read(prefix + "standardization/scaler.npz")), allow_pickle=False
                ) as data:
                    mean, std = data["mean"], data["std"]
                    names = tuple(data["feature_names"].tolist())
                d = len(names)
                if (
                    config["run_name"] != key
                    or config["dataset"] != "dataset_" + group
                    or config["train"]["h1"] != h1
                    or config["train"]["h2"] != h2
                    or tuple(config["feature_names"]) != names
                    or d != len(set(names))
                    or not set(names).issubset(FEATURE_NAMES)
                ):
                    raise ValueError(f"Incompatible experiment: {key}")
                if tuple(p.shape for p in param) != ((d, h1), (h1,), (h1, h2), (h2,), (h2, 3), (3,)):
                    raise ValueError(f"Invalid weight shapes in {key}")
                if mean.shape != (d,) or std.shape != (d,) or np.any(std <= 0):
                    raise ValueError(f"Invalid scaler in {key}")
                if not all(np.isfinite(p).all() for p in (*param, mean, std)):
                    raise ValueError(f"Non-finite weights or scaler in {key}")
                models[key] = Model(key, group, names, param, mean, std, (d, h1, h2, 3), config, metrics)
    return models


MODELS = load_runs()
BASE = MODELS[DEFAULT]
PARAM, MEAN, STD, NAMES = BASE.param, BASE.mean, BASE.std, BASE.names


def chuan_hoa(X, mean, std):
    X = np.asarray(X, dtype=np.float64)
    if X.ndim not in (1, 2) or X.shape[-1] != len(mean) or not np.isfinite(X).all():
        raise ValueError("Vector đặc trưng không hợp lệ.")
    return (X - mean) / std


def forward(X, param):
    W1, b1, W2, b2, W3, b3 = param
    Z1 = X @ W1 + b1
    A1 = np.maximum(Z1, 0)
    Z2 = A1 @ W2 + b2
    A2 = np.maximum(Z2, 0)
    Z3 = A2 @ W3 + b3
    E = np.exp(Z3 - np.max(Z3, axis=1, keepdims=True))
    return Z1, A1, Z2, A2, Z3, E / E.sum(axis=1, keepdims=True)


def run_model(features, model):
    x = np.array([[features[k] for k in model.names]], dtype=np.float64)
    scaled = chuan_hoa(x, model.mean, model.std)
    scores = forward(scaled, model.param)[-1][0]
    if not np.isfinite(scores).all():
        raise ValueError("Điểm Softmax không hữu hạn.")
    return scores, scaled[0]


def predict(a, key=DEFAULT):
    f = extract_features(a)
    scores, _ = run_model(f, MODELS[key])
    return LABELS[int(scores.argmax())], scores, f


def predict_many(a, ids):
    """Extract once, then select each model's columns in the stored order."""
    f = extract_features(a)
    results = []
    votes = dict.fromkeys(LABELS, 0)
    for key in ids:
        m = MODELS[key]
        scores, z = run_model(f, m)
        label = LABELS[int(scores.argmax())]
        votes[label] += 1
        results.append(
            {
                "model": key,
                "dataset": m.dataset,
                "architecture": m.arch,
                "algorithm": label,
                "confidence": float(scores.max()),
                "probabilities": dict(zip(LABELS, scores.tolist())),
                "scaled": dict(zip(m.names, z.tolist())),
            }
        )
    majority = next((key for key, n in votes.items() if 2 * n > len(ids)), None)
    out = {
        "features": f,
        "predictions": results,
        "votes": votes,
        "majority": majority,
        "array_size": len(a),
        "minimum": float(a.min()),
        "maximum": float(a.max()),
    }
    # Retain former single-model response fields.
    if len(results) == 1:
        for k in ("model", "algorithm", "confidence", "probabilities"):
            out[k] = results[0][k]
    return out
