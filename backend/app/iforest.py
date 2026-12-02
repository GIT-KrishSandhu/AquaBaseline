"""Pure-NumPy Isolation Forest (Liu, Ting, Zhou 2008) fallback.
Used automatically when scikit-learn is omitted from serverless deployments
(e.g. Vercel 225 MB lambda limit) while preserving the exact sklearn API.
"""

import numpy as np
from typing import Any, Optional, Union


def _c_factor(n: int) -> float:
    """Average path length of unsuccessful search in a Binary Search Tree."""
    if n <= 1:
        return 0.0
    if n == 2:
        return 1.0
    return 2.0 * (np.log(n - 1.0) + 0.5772156649) - (2.0 * (n - 1.0) / n)


class _ITreeNode:
    __slots__ = ("feature", "threshold", "left", "right", "size")

    def __init__(
        self,
        size: int,
        feature: int = -1,
        threshold: float = 0.0,
        left: Optional["_ITreeNode"] = None,
        right: Optional["_ITreeNode"] = None,
    ):
        self.size = size
        self.feature = feature
        self.threshold = threshold
        self.left = left
        self.right = right


def _build_tree(
    X: np.ndarray, depth: int, max_depth: int, rng: np.random.Generator
) -> _ITreeNode:
    n_samples, n_features = X.shape
    if depth >= max_depth or n_samples <= 1:
        return _ITreeNode(size=n_samples)

    # Pick a random feature with non-constant values
    perm = rng.permutation(n_features)
    for feat in perm:
        col = X[:, feat]
        lo = col.min()
        hi = col.max()
        if hi > lo:
            thresh = float(rng.uniform(lo, hi))
            left_mask = col < thresh
            return _ITreeNode(
                size=n_samples,
                feature=int(feat),
                threshold=thresh,
                left=_build_tree(X[left_mask], depth + 1, max_depth, rng),
                right=_build_tree(X[~left_mask], depth + 1, max_depth, rng),
            )

    return _ITreeNode(size=n_samples)


def _path_lengths(node: _ITreeNode, X: np.ndarray, depth: int, out: np.ndarray, idx: np.ndarray) -> None:
    if len(idx) == 0:
        return
    if node.feature == -1:
        out[idx] = depth + _c_factor(node.size)
        return
    go_left = X[idx, node.feature] < node.threshold
    if node.left is not None and np.any(go_left):
        _path_lengths(node.left, X, depth + 1, out, idx[go_left])
    if node.right is not None and np.any(~go_left):
        _path_lengths(node.right, X, depth + 1, out, idx[~go_left])


class NumpyIsolationForest:
    """Drop-in replacement for sklearn.ensemble.IsolationForest using only NumPy."""

    def __init__(
        self,
        n_estimators: int = 200,
        max_samples: Union[str, int] = "auto",
        contamination: float = 0.01,
        random_state: Optional[int] = None,
    ):
        self.n_estimators = n_estimators
        self.max_samples = max_samples
        self.contamination = contamination
        self.random_state = random_state
        self.trees_: list[_ITreeNode] = []
        self.max_samples_: int = 256
        self.offset_: float = -0.5

    def fit(self, X: Any) -> "NumpyIsolationForest":
        arr = np.asarray(X, dtype=np.float64)
        n_samples = arr.shape[0]
        if self.max_samples == "auto":
            self.max_samples_ = min(256, n_samples)
        else:
            self.max_samples_ = min(int(self.max_samples), n_samples)

        max_depth = int(np.ceil(np.log2(max(self.max_samples_, 2))))
        rng = np.random.default_rng(self.random_state)

        self.trees_ = []
        for _ in range(self.n_estimators):
            sample_idx = rng.choice(n_samples, size=self.max_samples_, replace=False)
            self.trees_.append(_build_tree(arr[sample_idx], 0, max_depth, rng))

        scores = self.score_samples(arr)
        self.offset_ = float(np.percentile(scores, 100.0 * self.contamination))
        return self

    def score_samples(self, X: Any) -> np.ndarray:
        """Return negative anomaly score (matches sklearn: lower = more anomalous)."""
        arr = np.asarray(X, dtype=np.float64)
        n = arr.shape[0]
        total_depth = np.zeros(n, dtype=np.float64)
        all_idx = np.arange(n)

        for tree in self.trees_:
            depths = np.zeros(n, dtype=np.float64)
            _path_lengths(tree, arr, 0, depths, all_idx)
            total_depth += depths

        mean_depth = total_depth / float(len(self.trees_))
        c_n = _c_factor(self.max_samples_)
        if c_n == 0.0:
            return np.full(n, -0.5)
        # sklearn score_samples = -2^(-E(h)/c(n))
        return -(2.0 ** (-mean_depth / c_n))

    def predict(self, X: Any) -> np.ndarray:
        """Return -1 for anomalies, 1 for inliers."""
        scores = self.score_samples(X)
        return np.where(scores < self.offset_, -1, 1)
