"""Verify results and prepare the browser report. Run only when maintaining the dataset."""

import argparse
import base64
import csv
import io
import json
import struct
import sys
from pathlib import Path
from zipfile import ZipFile

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from inference import (
    ARCHIVE,
    DEFAULT,
    LABELS,
    MEAN,
    MODELS,
    NAMES,
    STD,
    chuan_hoa,
    forward,
)

LAB = ROOT / "lab"
REPORT = LAB / "report.json"
SPLITS = ("train", "valid", "test")


def read_set(letter, part):
    path = LAB / f"dataset_{letter}" / (part + ".csv")
    with path.open(encoding="utf-8-sig") as stream:
        header, *rows = csv.reader(stream)
    assert header[-1] == "label"
    return (
        header[:-1],
        np.array([r[:-1] for r in rows], dtype=float),
        np.array([LABELS.index(r[-1]) for r in rows]),
    )


def rank(x):
    _, inv, counts = np.unique(x, return_inverse=True, return_counts=True)
    return (counts.cumsum() - (counts - 1) / 2)[inv]


def summarize(x):
    n = len(x)
    z = (x - x.mean()) / x.std()
    skew = (z**3).mean() * np.sqrt(n * (n - 1)) / (n - 2)
    kurt = ((n + 1) * ((z**4).mean() - 3) + 6) * (n - 1) / ((n - 2) * (n - 3))
    return dict(
        zip(
            ("min", "q1", "median", "q3", "max", "mean", "std", "skew", "kurt"),
            [*np.percentile(x, [0, 25, 50, 75, 100]), x.mean(), x.std(ddof=1), skew, kurt],
        )
    )


def build(thumbs=None):
    """Keep the original EDA, replace previous training results with all archived runs."""
    original = json.loads(REPORT.read_text("utf8"))
    doc = {
        "csv": {
            k: v
            for k, v in original["csv"].items()
            if not k.startswith(("training_A/", "runs/", "standardization_A/"))
        },
        "images": {},
        "runs": [],
        "default": DEFAULT,
    }
    previews = json.loads((LAB / "previews.json").read_text())
    for p in sorted((LAB / "charts").rglob("*.png")):
        with p.open("rb") as stream:
            doc["images"][p.stem] = [
                p.relative_to(LAB).as_posix(),
                *struct.unpack(">II", stream.read(24)[16:24]),
            ]
    sets = {}
    groups = {}
    for part in SPLITS:
        names, x, y = read_set("A", part)
        assert names == list(NAMES) and np.isfinite(x).all()
        for group in "ABCD":
            cols, xx, yy = read_set(group, part)
            assert np.array_equal(x[:, [names.index(c) for c in cols]], xx)
            assert np.array_equal(y, yy) and cols == sets.setdefault(group, cols)
            groups[group, part] = (xx, yy)
    doc["splits"] = {s: {"counts": np.bincount(groups["A", s][1]).tolist()} for s in SPLITS}
    x = np.vstack([groups["A", s][0] for s in SPLITS])
    doc.update(
        sets=sets,
        mean=MEAN.tolist(),
        std=STD.tolist(),
        stats={key: summarize(col) for key, col in zip(NAMES, x.T)},
        duplicateFeatures=int(len(x) - len(np.unique(x, axis=0))),
        pearson=np.corrcoef(x.T).tolist(),
        spearman=np.corrcoef([rank(c) for c in x.T]).tolist(),
    )
    with ZipFile(ARCHIVE) as z:
        for m in MODELS.values():
            folder = "ket_qua/" + m.id + "/"
            item = m.describe()
            assert sets[m.dataset] == list(m.names)
            # One shared chart and scale per feature, because these are equal in all supplied runs.
            for k, mu, sd in zip(m.names, m.mean, m.std):
                assert mu == MEAN[NAMES.index(k)] and sd == STD[NAMES.index(k)]
                file = "standardization_" + k + ".png"
                assert (
                    z.read(folder + "standardization/" + file)
                    == (LAB / "charts/standardization_A" / file).read_bytes()
                )
            for key in sorted(z.namelist()):
                if not key.startswith(folder) or key.endswith("/"):
                    continue
                rel = key[len(folder) :]
                if rel.endswith(".csv"):
                    doc["csv"]["runs/" + m.id + "/" + rel] = z.read(key).decode("utf8")
                if rel.endswith(".png") and not rel.startswith("standardization/"):
                    chart = m.id + "_" + Path(rel).stem
                    doc["images"][chart] = [
                        "api/results/" + m.id + "/" + Path(rel).name,
                        *struct.unpack(">II", z.read(key)[16:24]),
                    ]
                    if thumbs:
                        previews[chart] = base64.b64encode(
                            (thumbs / (chart + ".webp")).read_bytes()
                        ).decode()

            def table(file, folder=folder):
                return list(csv.DictReader(io.StringIO(z.read(folder + file).decode("utf-8-sig"))))

            hist = table("training/training_history.csv")
            best = min(hist, key=lambda r: float(r["valid_loss"]))
            assert int(best["epoch"]) == m.metrics["best_epoch"] and len(hist) == m.metrics["epochs_run"]
            for split in SPLITS:
                x, y = groups[m.dataset, split]
                if split == "train":
                    np.testing.assert_allclose(x.mean(0), m.mean, atol=1e-10)
                    np.testing.assert_allclose(x.std(0), m.std, atol=1e-10)
                p = forward(chuan_hoa(x, m.mean, m.std), m.param)[-1]
                pred = p.argmax(axis=1)
                loss = float(-np.log(p[np.arange(len(x)), y]).mean())
                acc = float((pred == y).mean())
                ref = m.metrics if split == "test" else best
                np.testing.assert_allclose(
                    [loss, acc],
                    [float(ref[split + "_loss"]), float(ref[split + "_accuracy"])],
                    rtol=1e-9,
                    atol=1e-10,
                )
                item[split] = {"loss": loss, "accuracy": acc}
                if split == "test":
                    cm = np.zeros((3, 3), dtype=int)
                    np.add.at(cm, (y, pred), 1)
                    np.testing.assert_array_equal(
                        cm,
                        np.load(
                            io.BytesIO(z.read(folder + "test/confusion_matrix.npy")), allow_pickle=False
                        ),
                    )
                    summary = table("test/classification_summary.csv")
                    f1 = float(np.mean(2 * np.diag(cm) / (cm.sum(0) + cm.sum(1))))
                    assert abs(f1 - float(summary[0]["f1_score"])) < 1e-12
                    item.update(
                        pred="".join(map(str, pred)),
                        matrix=cm.tolist(),
                        errors=int((pred != y).sum()),
                        macro=f1,
                        weighted=float(summary[1]["f1_score"]),
                    )
            doc["runs"].append(item)
    assert min(doc["runs"], key=lambda r: r["valid"]["loss"])["id"] == DEFAULT
    previews = {k: previews[k] for k in doc["images"]}
    for filename, data in [("previews.json", previews), ("report.json", doc)]:
        (LAB / filename).write_text(
            json.dumps(data, allow_nan=False, ensure_ascii=False, separators=(",", ":")), "utf8"
        )
    print(
        "Verified",
        len(doc["runs"]),
        "experiments,",
        len(previews),
        "distinct charts and",
        len(doc["csv"]),
        "CSV tables.",
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--thumbs", type=Path)
    build(parser.parse_args().thumbs)
