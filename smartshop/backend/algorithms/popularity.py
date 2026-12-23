"""Popularity-based recommendation algorithm using likes, Bayesian-weighted ratings, and volume."""

from __future__ import annotations

import numpy as np
import pandas as pd


def compute_popularity_scores(products_df: pd.DataFrame) -> dict[str, float]:
    """Return normalized [0, 1] popularity score for each product_id.

    Uses:
    - Number of likes (log-scaled & normalized)
    - Bayesian-weighted average rating (prevents 1 five-star rating from beating 10 strong ratings)
    - Number of ratings (log-scaled & normalized)
    """
    if products_df.empty:
        return {}

    rated_mask = products_df["rating_count"] > 0
    if rated_mask.any():
        global_mean = float(
            np.average(
                products_df.loc[rated_mask, "avg_rating"],
                weights=products_df.loc[rated_mask, "rating_count"],
            )
        )
    else:
        global_mean = 3.5

    m = 3.0  # Smoothing prior (minimum ratings confidence)
    v = products_df["rating_count"].astype(float)
    r = products_df["avg_rating"].astype(float)
    bayesian_rating = (v / (v + m)) * r + (m / (v + m)) * global_mean
    # Normalize rating from [1, 5] into [0, 1]
    rating_norm = np.clip((bayesian_rating - 1.0) / 4.0, 0.0, 1.0)

    like_log = np.log1p(products_df["like_count"].astype(float).clip(lower=0))
    max_like = float(like_log.max())
    like_norm = like_log / max_like if max_like > 0 else np.zeros(len(products_df))

    count_log = np.log1p(v.clip(lower=0))
    max_count = float(count_log.max())
    count_norm = count_log / max_count if max_count > 0 else np.zeros(len(products_df))

    # Weighted blend of signals (likes 45%, Bayesian rating 35%, rating volume 20%)
    raw_score = 0.45 * like_norm + 0.35 * rating_norm + 0.20 * count_norm
    # Items with zero interactions still keep a small baseline from Bayesian prior
    zero_inter_mask = (products_df["rating_count"] == 0) & (products_df["like_count"] == 0)
    raw_score = np.where(zero_inter_mask, raw_score * 0.25, raw_score)

    max_raw = float(np.max(raw_score))
    min_raw = float(np.min(raw_score))
    if max_raw > min_raw:
        normalized = (raw_score - min_raw) / (max_raw - min_raw)
    elif max_raw > 0:
        normalized = np.ones(len(products_df))
    else:
        normalized = np.zeros(len(products_df))

    return {
        str(pid): round(float(score), 4)
        for pid, score in zip(products_df["product_id"].tolist(), normalized.tolist())
    }


def get_trending_products(
    products_df: pd.DataFrame,
    top_n: int = 8,
    exclude_ids: set[str] | None = None,
) -> list[dict]:
    """Return top trending products ordered by normalized popularity score."""
    if products_df.empty:
        return []

    scores = compute_popularity_scores(products_df)
    exclude = exclude_ids or set()

    df = products_df.copy()
    df["popularity_score"] = df["product_id"].map(scores).fillna(0.0)
    if exclude:
        df = df[~df["product_id"].isin(exclude)]

    df = df.sort_values(
        by=["popularity_score", "like_count", "avg_rating", "rating_count"],
        ascending=[False, False, False, False],
    ).head(top_n)

    results = []
    for _, row in df.iterrows():
        results.append(
            {
                "product_id": str(row["product_id"]),
                "popularity_score": float(row["popularity_score"]),
                "reason": "Trending among SmartShop users based on likes and ratings.",
            }
        )
    return results
