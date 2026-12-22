"""User-based Collaborative Filtering module using Cosine Similarity.

Properly handles missing ratings as NaN (never assumes missing means dislike).
Computes user-user similarity strictly over co-interacted items and reports
confidence so the Hybrid engine can adapt weights when data is sparse.
"""

from __future__ import annotations

import numpy as np
import pandas as pd


def build_user_item_matrix(interactions_df: pd.DataFrame) -> pd.DataFrame:
    """Create user-product matrix with ratings 1-5 and implicit likes as 4.0.

    Missing entries stay NaN so unrated products are never treated as dislikes.
    """
    if interactions_df.empty:
        return pd.DataFrame()

    df = interactions_df.copy()
    score = df["rating"].astype(float)
    # Implicit positive signal when a user liked an item without giving a numeric rating yet
    liked_only = score.isna() & (df["liked"].fillna(0).astype(int) == 1)
    score = score.where(~liked_only, 4.0)
    df["pref_score"] = score
    df = df.dropna(subset=["pref_score"])

    if df.empty:
        return pd.DataFrame()

    matrix = df.pivot_table(
        index="user_id",
        columns="product_id",
        values="pref_score",
        aggfunc="mean",
    )
    return matrix


def _overlap_cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> tuple[float, int]:
    """Compute cosine similarity strictly on jointly rated (non-NaN) items."""
    mask = ~np.isnan(vec_a) & ~np.isnan(vec_b)
    overlap_count = int(mask.sum())
    if overlap_count == 0:
        return 0.0, 0

    a = vec_a[mask]
    b = vec_b[mask]
    norm_a = float(np.linalg.norm(a))
    norm_b = float(np.linalg.norm(b))
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0, overlap_count

    sim = float(np.dot(a, b) / (norm_a * norm_b))
    # Slight overlap shrinkage so 1 shared item doesn't artificially dominate 4 shared items
    shrinkage = overlap_count / (overlap_count + 2.0)
    return sim * shrinkage, overlap_count


def compute_collaborative_scores_for_user(
    products_df: pd.DataFrame,
    interactions_df: pd.DataFrame,
    user_id: str,
    min_interactions_for_full: int = 3,
    top_k_neighbors: int = 10,
) -> tuple[dict[str, float], dict[str, str], dict]:
    """Return (normalized_scores, reasons, metadata) for user-based collaborative filtering."""
    all_pids = products_df["product_id"].astype(str).tolist()
    empty_scores = {pid: 0.0 for pid in all_pids}
    empty_reasons = {pid: "" for pid in all_pids}

    matrix = build_user_item_matrix(interactions_df)
    if matrix.empty or user_id not in matrix.index:
        return empty_scores, empty_reasons, {
            "user_interaction_count": 0,
            "similar_users_found": 0,
            "predicted_items_count": 0,
            "has_sufficient_data": False,
            "confidence": 0.0,
            "top_neighbors": [],
        }

    target_vec = matrix.loc[user_id].to_numpy(dtype=float)
    user_inter_count = int((~np.isnan(target_vec)).sum())
    if user_inter_count == 0:
        return empty_scores, empty_reasons, {
            "user_interaction_count": 0,
            "similar_users_found": 0,
            "predicted_items_count": 0,
            "has_sufficient_data": False,
            "confidence": 0.0,
            "top_neighbors": [],
        }

    # Mean-center target user's observed ratings (only on non-NaN entries)
    target_mean = float(np.nanmean(target_vec))

    neighbor_sims: list[tuple[str, float, int]] = []
    for other_uid in matrix.index:
        if other_uid == user_id:
            continue
        other_vec = matrix.loc[other_uid].to_numpy(dtype=float)
        sim, overlap = _overlap_cosine_similarity(target_vec, other_vec)
        if sim > 0.0 and overlap >= 1:
            neighbor_sims.append((str(other_uid), sim, overlap))

    neighbor_sims.sort(key=lambda item: (item[1], item[2]), reverse=True)
    top_neighbors = neighbor_sims[:top_k_neighbors]

    if not top_neighbors:
        return empty_scores, empty_reasons, {
            "user_interaction_count": user_inter_count,
            "similar_users_found": 0,
            "predicted_items_count": 0,
            "has_sufficient_data": False,
            "confidence": 0.0,
            "top_neighbors": [],
        }

    raw_predictions: dict[str, float] = {}
    supporters: dict[str, int] = {}
    target_interacted_cols = set(matrix.columns[~np.isnan(target_vec)].tolist())

    for pid in matrix.columns:
        if pid in target_interacted_cols:
            continue

        weighted_sum = 0.0
        sim_sum = 0.0
        count = 0
        for other_uid, sim, _ in top_neighbors:
            val = matrix.at[other_uid, pid]
            if pd.isna(val):
                continue
            other_mean = float(np.nanmean(matrix.loc[other_uid].to_numpy(dtype=float)))
            # Mean-centered prediction preserves personal rating strictness
            weighted_sum += sim * (float(val) - other_mean)
            sim_sum += sim
            count += 1

        if sim_sum > 0.0 and count > 0:
            pred = target_mean + (weighted_sum / sim_sum)
            raw_predictions[str(pid)] = float(np.clip(pred, 1.0, 5.0))
            supporters[str(pid)] = count

    # Normalize predicted scores into [0, 1]
    scores = empty_scores.copy()
    reasons = empty_reasons.copy()
    if raw_predictions:
        pred_vals = np.array(list(raw_predictions.values()), dtype=float)
        pmin, pmax = float(pred_vals.min()), float(pred_vals.max())
        for pid, pred in raw_predictions.items():
            if pmax > pmin:
                # Blend relative rank with absolute rating strength
                rel = (pred - pmin) / (pmax - pmin)
                abs_norm = (pred - 1.0) / 4.0
                norm = 0.55 * rel + 0.45 * abs_norm
            else:
                norm = (pred - 1.0) / 4.0
            scores[pid] = round(float(np.clip(norm, 0.0, 1.0)), 4)
            sup_count = supporters[pid]
            if sup_count >= 2:
                reasons[pid] = f"Recommended because {sup_count} users with similar interests liked this product."
            else:
                reasons[pid] = "Recommended because a user with similar interests liked this product."

    interaction_factor = min(1.0, user_inter_count / float(min_interactions_for_full))
    neighbor_factor = min(1.0, len(top_neighbors) / 3.0)
    confidence = round(interaction_factor * neighbor_factor, 3)
    has_sufficient_data = (
        user_inter_count >= min_interactions_for_full
        and len(top_neighbors) >= 2
        and len(raw_predictions) >= 4
    )

    return scores, reasons, {
        "user_interaction_count": user_inter_count,
        "similar_users_found": len(top_neighbors),
        "predicted_items_count": len(raw_predictions),
        "has_sufficient_data": has_sufficient_data,
        "confidence": confidence,
        "top_neighbors": [
            {"user_id": uid, "similarity": round(sim, 3), "shared_items": ov}
            for uid, sim, ov in top_neighbors[:3]
        ],
    }
