"""20 original Smart Sort features; no fitted preprocessing here."""
import math
import numpy as np

FEATURE_NAMES = (
    'n', 'log_size', 'max_inc', 'max_dec', 'max_non_inc', 'max_non_dec',
    'inc_ratio', 'dec_ratio', 'non_inc_ratio', 'non_dec_ratio',
    'adj_inc', 'adj_dec', 'adj_inc_ratio', 'adj_dec_ratio',
    'unique_count', 'unique_ratio', 'singleton_count', 'singleton_ratio',
    'entropy', 'normalized_entropy',
)


def _max_run(breaks, n):
    return int(np.diff(np.r_[0, np.flatnonzero(breaks) + 1, n]).max())


def extract_features(a):
    a = np.asarray(a, dtype=np.float64)
    if a.ndim != 1 or a.size < 2 or not np.isfinite(a).all():
        raise ValueError('Mảng phải là mảng số hữu hạn một chiều, ít nhất 2 phần tử.')
    n = len(a)
    # Compare directly instead of subtracting: avoids overflow for large floats.
    inc = a[1:] > a[:-1]
    dec = a[1:] < a[:-1]
    mi, md = _max_run(~inc, n), _max_run(~dec, n)
    mni, mnd = _max_run(inc, n), _max_run(dec, n)
    ai, ad = int(inc.sum()), int(dec.sum())
    _, counts = np.unique(a, return_counts=True)
    k = len(counts)
    s = int(np.count_nonzero(counts == 1))
    h = float(-np.sum((counts / n) * np.log2(counts / n)))
    hn = h / math.log2(k) if k > 1 else 0.0
    return dict(zip(FEATURE_NAMES, (
        n, float(np.log(n)), mi, md, mni, mnd,
        mi/n, md/n, mni/n, mnd/n, ai, ad, ai/(n-1), ad/(n-1),
        k, k/n, s, s/n, h, hn,
    )))
