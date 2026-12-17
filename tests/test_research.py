"""Regression tests for all 12 supplied runs, batch predictions and original artifacts."""

import base64
import csv
import io
import json
import sys
import unittest
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from features import FEATURE_NAMES, extract_features
from inference import ARCHIVE, DEFAULT, LABELS, MODELS, chuan_hoa, forward
from main import app
from tools.prepare import read_set

LAB = ROOT / "lab"


class ResearchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)
        cls.doc = json.loads((LAB / "report.json").read_text("utf8"))
        cls.runs = {r["id"]: r for r in cls.doc["runs"]}

    def test_public_and_private_files(self):
        for file in [
            "app.js",
            "models.js",
            "predict.js",
            "research.js",
            "explore.js",
            "ui.css",
            "multi.css",
            "report.json",
            "previews.json",
            "fonts/inter-400.woff2",
            "fonts/inter-700.woff2",
        ]:
            self.assertEqual(self.client.get("/lab/" + file).content, (LAB / file).read_bytes())
        for url in [
            "/models/ket_qua.zip",
            "/lab/models/ket_qua.zip",
            f"/api/results/{DEFAULT}/model.npz",
            f"/api/results/{DEFAULT}/scaler.npz",
            "/api/results/fake/config.json",
        ]:
            self.assertEqual(self.client.get(url).status_code, 404)
        self.assertEqual(self.client.get("/api/health").json()["model_count"], 12)
        meta = self.client.get("/api/models").json()
        self.assertEqual({row["id"] for row in meta["models"]}, set(self.runs))
        self.assertEqual(
            self.doc["default"], min(self.runs, key=lambda k: self.runs[k]["valid"]["loss"])
        )

    def test_all_charts(self):
        previews = json.loads((LAB / "previews.json").read_text("utf8"))
        self.assertEqual(set(previews), set(self.doc["images"]))
        self.assertEqual(len(previews), 89)
        for image, (path, w, h) in self.doc["images"].items():
            with self.subTest(image=image):
                response = self.client.get("/" + path if path.startswith("api/") else "/lab/" + path)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.headers["content-type"], "image/png")
                self.assertEqual(response.content[:4], b"\x89PNG")
                self.assertEqual(int.from_bytes(response.content[16:20], "big"), w)
                self.assertEqual(int.from_bytes(response.content[20:24], "big"), h)
                self.assertEqual(base64.b64decode(previews[image])[8:12], b"WEBP")

    def test_archive(self):
        with ZipFile(ARCHIVE) as z:
            self.assertIsNone(z.testzip())
            files = [name for name in z.namelist() if not name.endswith("/")]
            self.assertEqual(len(files), 348)
            for name in files:
                _, key, path = name.split("/", 2)
                self.assertIn(key, self.runs)
                data = z.read(name)
                if path.endswith(".npz"):
                    continue
                if path.endswith(".csv"):
                    delivered = self.doc["csv"][f"runs/{key}/{path}"].encode("utf8")
                elif path.startswith("standardization/"):
                    delivered = (LAB / "charts/standardization_A" / Path(path).name).read_bytes()
                else:
                    delivered = self.client.get(f"/api/results/{key}/{Path(path).name}").content
                self.assertEqual(data, delivered, name)
        self.assertEqual(len(self.doc["csv"]), 94)
        for txt in self.doc["csv"].values():
            plain = txt.lstrip("\ufeff")
            self.assertEqual(
                list(csv.reader(io.StringIO(plain))), [line.split(",") for line in plain.splitlines()]
            )

    def test_datasets(self):
        for s, n in [("train", 10500), ("valid", 2250), ("test", 2250)]:
            names, x, y = read_set("A", s)
            self.assertEqual(names, list(FEATURE_NAMES))
            self.assertEqual(len(y), n)
            self.assertEqual(np.bincount(y).tolist(), self.doc["splits"][s]["counts"])
            for group, width in zip("ABCD", (20, 16, 11, 9)):
                cols, v, t = read_set(group, s)
                self.assertEqual(cols, self.doc["sets"][group])
                self.assertEqual(v.shape, (n, width))
                np.testing.assert_array_equal(t, y)
                np.testing.assert_array_equal(v, x[:, [names.index(c) for c in cols]])
                self.assertTrue(np.isfinite(v).all())

    def test_every_checkpoint(self):
        sets = {(s, k): read_set(s, k) for s in "ABCD" for k in ("train", "valid", "test")}
        self.assertEqual(len(MODELS), 12)
        for key, m in MODELS.items():
            r = self.runs[key]
            csvbase = f"runs/{key}/"

            def records(suffix, csvbase=csvbase):
                return list(
                    csv.DictReader(io.StringIO(self.doc["csv"][csvbase + suffix].lstrip("\ufeff")))
                )

            hist = records("training/training_history.csv")
            best = min(hist, key=lambda h: float(h["valid_loss"]))
            self.assertEqual(int(best["epoch"]), r["metrics"]["best_epoch"])
            self.assertEqual(len(hist), r["metrics"]["epochs_run"])
            for split in ("train", "valid", "test"):
                cols, x, y = sets[m.dataset, split]
                self.assertEqual(cols, list(m.names))
                if split == "train":
                    np.testing.assert_allclose(m.mean, x.mean(0), atol=1e-10)
                    np.testing.assert_allclose(m.std, x.std(0), atol=1e-10)
                p = forward(chuan_hoa(x, m.mean, m.std), m.param)[-1]
                pred = p.argmax(1)
                ref = best if split != "test" else m.metrics
                self.assertAlmostEqual((pred == y).mean(), float(ref[split + "_accuracy"]))
                self.assertAlmostEqual(
                    -np.log(p[np.arange(len(y)), y]).mean(), float(ref[split + "_loss"])
                )
            self.assertEqual("".join(map(str, pred)), r["pred"])
            self.assertEqual(r["errors"], int((pred != y).sum()))
            cm = np.zeros((3, 3), int)
            np.add.at(cm, (y, pred), 1)
            np.testing.assert_array_equal(cm, r["matrix"])
            raw = records("test/confusion_matrix.csv")
            norm = records("test/confusion_matrix_normalized.csv")
            np.testing.assert_array_equal(cm, np.array([list(row.values())[1:] for row in raw], int))
            np.testing.assert_allclose(
                cm / cm.sum(1, keepdims=True) * 100,
                np.array([list(row.values())[1:] for row in norm], float),
            )
            true = np.diag(cm)
            precision = true / cm.sum(0)
            recall = true / cm.sum(1)
            f1 = 2 * precision * recall / (precision + recall)
            self.assertAlmostEqual(r["macro"], f1.mean())
            for i, row in enumerate(records("test/classification_report.csv")):
                for field, values in [("precision", precision), ("recall", recall), ("f1_score", f1)]:
                    self.assertAlmostEqual(float(row[field]), values[i])
            self.assertAlmostEqual(
                float(records("test/classification_summary.csv")[0]["f1_score"]), r["macro"]
            )

    def test_batch_all_models(self):
        arrays = [[1, 2, 2, 5], list(range(400)), [9] * 45, list(range(4000))]
        ids = list(reversed(MODELS))
        response = self.client.post("/api/predict", json={"arrays": arrays, "models": ids})
        self.assertEqual(response.status_code, 200)
        result = response.json()["results"]
        self.assertEqual(len(result), 4)
        self.assertIsNone(result[1]["majority"])
        self.assertEqual(result[1]["votes"], dict(zip(LABELS, [6, 5, 1])))
        for a, d in zip(arrays, result):
            f = extract_features(a)
            self.assertEqual(d["features"], f)
            self.assertEqual([row["model"] for row in d["predictions"]], ids)
            for item in d["predictions"]:
                m = MODELS[item["model"]]
                x = (np.array([f[k] for k in m.names]) - m.mean) / m.std
                self.assertEqual(tuple(item["scaled"]), m.names)
                np.testing.assert_allclose(list(item["scaled"].values()), x)
                w1, b1, w2, b2, w3, b3 = m.param
                z = np.maximum(np.maximum(x @ w1 + b1, 0) @ w2 + b2, 0) @ w3 + b3
                q = np.exp(z - z.max())
                q /= q.sum()
                self.assertEqual(item["algorithm"], LABELS[q.argmax()])
                np.testing.assert_allclose(q, list(item["probabilities"].values()), atol=1e-14)
            self.assertEqual(sum(d["votes"].values()), 12)

    def test_bad_requests(self):
        examples = [
            {"array": [1, 2], "models": v}
            for v in [[], ["abc"], None, DEFAULT, [DEFAULT, DEFAULT], [{}]]
        ]
        examples += [
            {"array": [1, 2], "arrays": [[1, 2]]},
            {"arrays": []},
            {"arrays": [[1, 2], [1]]},
            {"arrays": [[1, 2]] * 101},
            {"arrays": [[0] * 50001] * 2},
            {"arrays": [[True, False]]},
        ]
        for req in examples:
            self.assertEqual(self.client.post("/api/predict", json=req).status_code, 400)

    def test_correlations(self):
        for filename in ["high_correlation", "high_gap"]:
            rows = csv.DictReader(
                io.StringIO(self.doc["csv"]["correlation/" + filename + ".csv"].lstrip("\ufeff"))
            )
            for row in rows:
                i, j = [FEATURE_NAMES.index(row[k]) for k in ["feature_1", "feature_2"]]
                for method in ("pearson", "spearman"):
                    self.assertAlmostEqual(float(row[method]), self.doc[method][i][j], places=9)


if __name__ == "__main__":
    unittest.main()
