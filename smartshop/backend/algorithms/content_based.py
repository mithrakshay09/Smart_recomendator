"""Content-based recommendation module using TF-IDF Vectorization and Cosine Similarity."""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


def _build_text_corpus(products_df: pd.DataFrame) -> pd.Series:
    """Combine product name, category, description, and features for TF-IDF vectorization."""
    name = products_df["name"].fillna("").astype(str)
    category = products_df["category"].fillna("").astype(str)
    description = products_df["description"].fillna("").astype(str)
    features = products_df["features"].fillna("").astype(str)
    # Repeat category and features gently so core product attributes carry strong weight
    return name + " " + name + " " + category + " " + category + " " + features + " " + description


def build_content_model(products_df: pd.DataFrame) -> tuple[list[str], np.ndarray, TfidfVectorizer]:
    """Fit TF-IDF vectorizer and return (product_ids, cosine_similarity_matrix, vectorizer)."""
    product_ids = products_df["product_id"].astype(str).tolist()
    if len(product_ids) == 0:
        return [], np.zeros((0, 0)), TfidfVectorizer()

    corpus = _build_text_corpus(products_df)
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        min_df=1,
        max_features=4000,
        sublinear_tf=True,
    )
    tfidf_matrix = vectorizer.fit_transform(corpus)
    similarity_matrix = cosine_similarity(tfidf_matrix, tfidf_matrix)
    return product_ids, similarity_matrix, vectorizer


def _min_max_normalize(values: np.ndarray) -> np.ndarray:
    if values.size == 0:
        return values
    vmin = float(values.min())
    vmax = float(values.max())
    if vmax > vmin:
        return (values - vmin) / (vmax - vmin)
    if vmax > 0:
        return np.ones_like(values)
    return np.zeros_like(values)


def get_similar_products(
    products_df: pd.DataFrame,
    product_id: str,
    top_n: int = 6,
) -> list[dict]:
    """Return top-N similar products for a given product_id, excluding itself.

    Works seamlessly for new products with zero ratings because it relies purely on
    name, category, description, and features.
    """
    product_ids, sim_matrix, _ = build_content_model(products_df)
    if product_id not in product_ids:
        return []

    target_idx = product_ids.index(product_id)
    sim_scores = sim_matrix[target_idx].copy()
    sim_scores[target_idx] = -1.0  # Never recommend exact same product

    target_row = products_df.iloc[target_idx]
    target_name = str(target_row["name"])
    target_cat = str(target_row["category"])

    ranked_indices = np.argsort(sim_scores)[::-1][:top_n]
    results = []
    for idx in ranked_indices:
        raw_sim = max(0.0, float(sim_scores[idx]))
        row = products_df.iloc[idx]
        item_cat = str(row["category"])
        if item_cat == target_cat:
            reason = f"Similar product in {item_cat} to {target_name}."
        else:
            reason = f"Pairs closely with {target_name} based on shared features."
        results.append(
            {
                "product_id": str(row["product_id"]),
                "content_score": round(raw_sim, 4),
                "reason": reason,
            }
        )
    return results


def compute_content_scores_for_user(
    products_df: pd.DataFrame,
    user_interactions: dict[str, dict],
    user_interests: list[str] | None = None,
) -> tuple[dict[str, float], dict[str, str]]:
    """Compute normalized [0, 1] content-based scores and explanations for every product.

    Handles:
    - Users with likes / ratings (weighted similarity to positively rated/liked items)
    - Cold-start users with 3 selected onboarding categories
    - New products with zero interactions (scored purely via TF-IDF similarity & category match)
    """
    product_ids, sim_matrix, _ = build_content_model(products_df)
    n = len(product_ids)
    if n == 0:
        return {}, {}

    id_to_idx = {pid: i for i, pid in enumerate(product_ids)}
    interests = [c for c in (user_interests or []) if c]
    interest_set = set(interests)

    positive_anchors: list[tuple[int, float, str, str]] = []
    for pid, info in user_interactions.items():
        if pid not in id_to_idx:
            continue
        rating = info.get("rating")
        liked = bool(info.get("liked", False))

        # Ignore disliked items (rating 1-2 without like) as positive anchors
        weight = 0.0
        if liked and rating is not None:
            if rating >= 4:
                weight = 1.0 + (rating - 3) * 0.25
            elif rating == 3:
                weight = 0.65
            else:
                weight = 0.15
        elif liked:
            weight = 1.0
        elif rating is not None:
            if rating >= 4:
                weight = 0.85 if rating == 4 else 1.15
            elif rating == 3:
                weight = 0.35

        if weight > 0:
            idx = id_to_idx[pid]
            row = products_df.iloc[idx]
            positive_anchors.append((idx, weight, str(row["name"]), str(row["category"])))

    raw_scores = np.zeros(n, dtype=float)
    reasons: dict[str, str] = {}

    if positive_anchors:
        weight_sum = sum(w for _, w, _, _ in positive_anchors)
        best_contrib = np.full(n, -1.0)
        best_anchor_info: list[tuple[str, str] | None] = [None] * n

        for anchor_idx, w, anchor_name, anchor_cat in positive_anchors:
            sims = np.maximum(sim_matrix[anchor_idx], 0.0)
            contrib = sims * w
            raw_scores += contrib
            better_mask = contrib > best_contrib
            for j in np.where(better_mask)[0]:
                if j != anchor_idx:
                    best_contrib[j] = float(contrib[j])
                    best_anchor_info[j] = (anchor_name, anchor_cat)

        raw_scores = raw_scores / weight_sum

        # Add gentle boost for user's explicitly chosen onboarding interests so diversity stays relevant
        if interest_set:
            interest_bonus = np.array(
                [0.18 if str(cat) in interest_set else 0.0 for cat in products_df["category"]],
                dtype=float,
            )
            raw_scores = raw_scores + interest_bonus

        # Normalize only over non-interacted candidate indices so scores span cleanly [0, 1]
        interacted_indices = {id_to_idx[pid] for pid in user_interactions if pid in id_to_idx}
        candidate_mask = np.array([i not in interacted_indices for i in range(n)], dtype=bool)
        norm_scores = np.zeros(n, dtype=float)
        if candidate_mask.any():
            norm_scores[candidate_mask] = _min_max_normalize(raw_scores[candidate_mask])

        for i, pid in enumerate(product_ids):
            if i in interacted_indices:
                norm_scores[i] = 0.0
                reasons[pid] = "Already interacted with this product."
                continue
            item_cat = str(products_df.iloc[i]["category"])
            is_new_item = bool(products_df.iloc[i].get("is_new", 0))
            anchor = best_anchor_info[i]
            if is_new_item and anchor is not None:
                reasons[pid] = f"New arrival matching your interest in {anchor[0]}."
            elif anchor is not None and best_contrib[i] > 0.08:
                reasons[pid] = f"Similar to {anchor[0]} ({anchor[1]}) that you liked."
            elif item_cat in interest_set:
                reasons[pid] = f"Recommended because you selected {item_cat}."
            else:
                reasons[pid] = "Matches your overall product preferences via TF-IDF similarity."
        scores_dict = {pid: round(float(norm_scores[i]), 4) for i, pid in enumerate(product_ids)}
        return scores_dict, reasons

    # Cold-start user path (no positive interactions yet): score using selected 3 categories + TF-IDF overlap
    if interest_set:
        interest_indices = [
            i for i, cat in enumerate(products_df["category"].astype(str)) if cat in interest_set
        ]
        # Build TF-IDF centroid similarity to items in the selected 3 categories
        if interest_indices:
            centroid_sim = sim_matrix[:, interest_indices].mean(axis=1)
        else:
            centroid_sim = np.zeros(n, dtype=float)

        cat_match = np.array(
            [1.0 if str(cat) in interest_set else 0.0 for cat in products_df["category"]],
            dtype=float,
        )
        # Prioritize direct category match while keeping cross-category TF-IDF related items ranked nicely
        raw_scores = 0.65 * cat_match + 0.35 * _min_max_normalize(centroid_sim)
        norm_scores = _min_max_normalize(raw_scores)

        for i, pid in enumerate(product_ids):
            item_cat = str(products_df.iloc[i]["category"])
            is_new_item = bool(products_df.iloc[i].get("is_new", 0))
            if item_cat in interest_set:
                if is_new_item:
                    reasons[pid] = f"New arrival in your favourite category: {item_cat}."
                else:
                    reasons[pid] = f"Recommended because you selected {item_cat}."
            else:
                reasons[pid] = "Related cross-category discovery matching your selected interests."

        return {pid: round(float(norm_scores[i]), 4) for i, pid in enumerate(product_ids)}, reasons

    # No interactions and no interests selected yet
    return {pid: 0.0 for pid in product_ids}, {
        pid: "Popular starter recommendation." for pid in product_ids
    }
