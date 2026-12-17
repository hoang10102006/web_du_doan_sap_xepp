import sys
from pathlib import Path
import unittest
import numpy as np
from fastapi.testclient import TestClient
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from main import app
from features import extract_features, FEATURE_NAMES
from inference import predict, PARAM, MEAN, STD, NAMES, LABELS

class SmartSortTests(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def test_home_health(self):
        self.assertEqual(self.client.get('/').status_code, 200)
        self.assertIn('Smart Sort', self.client.get('/').text)
        self.assertEqual(self.client.get('/api/health').json()['architecture'], [20,64,32,3])

    def test_runs(self):
        for a, runs, adj in [([1,2,3],(3,1,1,3),(2,0)),([3,2,1],(1,3,3,1),(0,2)),([1,1,1],(1,1,3,3),(0,0)),([1,2,2,1],(2,2,3,3),(1,1))]:
            f = extract_features(a)
            self.assertEqual(tuple(f[k] for k in ('max_inc','max_dec','max_non_inc','max_non_dec')),runs)
            self.assertEqual(tuple(f[k] for k in ('adj_inc','adj_dec')),adj)

    def test_entropy(self):
        f=extract_features([1,1,2,3]); self.assertAlmostEqual(f['entropy'],1.5)
        self.assertAlmostEqual(f['normalized_entropy'],1.5/np.log2(3))
        self.assertEqual(f['singleton_count'],2);self.assertEqual(f['unique_count'],3)
        self.assertEqual(extract_features([1,1])['normalized_entropy'],0)

    def test_real_model_and_api(self):
        rng=np.random.default_rng(42)
        for a in [[49823,93825,6543,-2389745],[1,2],[2,1],[0]*100, list(range(100)),list(range(100,0,-1)),rng.normal(size=1500).tolist(),rng.normal(size=100000).tolist(),[-1e308,1e308]]:
            with self.subTest(n=len(a)):
                label,p,f=predict(a)
                self.assertEqual(tuple(f), FEATURE_NAMES)
                self.assertTrue(np.isfinite(p).all());self.assertAlmostEqual(float(p.sum()),1)
                # Independent direct computation of forward pass from uploaded parameters.
                w1,b1,w2,b2,w3,b3=PARAM
                x=(np.array([f[k] for k in NAMES])-MEAN)/STD
                z=np.maximum(np.maximum(x@w1+b1,0)@w2+b2,0)@w3+b3
                q=np.exp(z-z.max());q/=q.sum()
                np.testing.assert_allclose(p,q,rtol=1e-12,atol=1e-12)
                r=self.client.post('/api/predict',json={'array':a}); self.assertEqual(r.status_code,200,r.text)
                d=r.json(); self.assertEqual(d['algorithm'],label); self.assertEqual(label,LABELS[int(q.argmax())]);self.assertEqual(len(d['features']),20)
                np.testing.assert_allclose([d['probabilities'][k] for k in LABELS],q,rtol=1e-12,atol=1e-12)

    def test_invalid(self):
        for a in [[],[1], [1,'2'], [1,True], [[1],[2]], [1,None], {'x':1}, [1]*100001]:
            self.assertEqual(self.client.post('/api/predict',json={'array':a}).status_code,400)
        for raw in ['{bad', '{"array":[1,NaN]}','{"array":[1,Infinity]}','{"array":[1,1e999]}']:
            self.assertEqual(self.client.post('/api/predict',content=raw).status_code,400)
        self.assertEqual(self.client.post('/api/predict',content=' '*3000001).status_code,413)

if __name__=='__main__': unittest.main()
