"""Hybrid recommendation engine combining Content-Based, Collaborative, and Popularity scores."""

from __future__ import annotations

import pandas as pd

from algorithms.collaborative import compute_collaborative_scores_for_user
from algorithms.content_based import compute_content_scores_for_user
from algorithms.diversity import apply_diversity_filter
from algorithms.popularity import compute_popularity_scores


def generate_recommendations(
    products_df: pd.DataFrame,
    interactions_df: pd.DataFrame,
    user_id: str,
    user_interests: list[str] | None = None,
    user_interactions: dict[str, dict] | None = None,
    limit: int = 12,
    max_per_category: int = 2,
    algorithm: str = "hybrid",
) -> dict:
    """Compute personalized recommendations with dynamic weighting, diversity, and explanations."""
    if products_df.empty:
        return {
            "user_id": user_id,
            "algorithm_used": algorithm,
            "mode": "Empty Catalog",
            "weights": {"content": 0.50, "collaborative": 0.40, "popularity": 0.10},
            "diversity_max_per_category": max_per_category,
            "collaborative_meta": {},
            "recommendations": [],
        }

    interactions_map = user_interactions or {}
    interests = user_interests or []
    exclude_ids = {
        pid
        for pid, info in interactions_map.items()
        if bool(info.get("liked")) or info.get("rating") is not None
    }

    pop_scores = compute_popularity_scores(products_df)
    content_scores, content_reasons = compute_content_scores_for_user(
        products_df=products_df,
        user_interactions=interactions_map,
        user_interests=interests,
    )
    collab_scores, collab_reasons, collab_meta = compute_collaborative_scores_for_user(
        products_df=products_df,
        interactions_df=interactions_df,
        user_id=user_id,
    )

    # Determine adaptive weights
    user_inter_count = collab_meta.get("user_interaction_count", 0)
    has_sufficient_collab = bool(collab_meta.get("has_sufficient_data", False))
    confidence = float(collab_meta.get("confidence", 0.0))

    mode = "Full Hybrid (50 / 40 / 10)"
    if algorithm == "content":
        w_content, w_collab, w_pop = 1.0, 0.0, 0.0
        mode = "Content-Based Only (TF-IDF + Cosine Similarity)"
    elif algorithm == "collaborative":
        if collab_meta.get("predicted_items_count", 0) > 0:
            w_content, w_collab, w_pop = 0.0, 1.0, 0.0
            mode = "Collaborative Filtering Only (User-User Cosine)"
        else:
            w_content, w_collab, w_pop = 0.60, 0.0, 0.40
            mode = "Collaborative Fallback (Insufficient Data → Content + Popularity)"
    elif algorithm == "popularity":
        w_content, w_collab, w_pop = 0.0, 0.0, 1.0
        mode = "Popularity-Based Only"
    else:
        # Hybrid dynamic adaptation
        if has_sufficient_collab:
            w_content, w_collab, w_pop = 0.50, 0.40, 0.10
            mode = "Full Hybrid (50% Content · 40% Collaborative · 10% Popularity)"
        elif user_inter_count == 0:
            # Cold-start user: rely on 3 selected categories + popularity
            w_content, w_collab, w_pop = 0.60, 0.0, 0.40
            mode = "Cold-Start Mode (60% Interest Content · 0% Collaborative · 40% Popularity)"
        else:
            # Limited ratings (1-2 interactions or sparse overlap): scale collab proportionally
            w_collab = round(0.25 * confidence, 2)
            w_content = round(0.65 - 0.10 * confidence, 2)
            w_pop = round(max(0.10, 1.0 - w_content - w_collab), 2)
            mode = (
                f"Adaptive Limited-Data Hybrid "
                f"({int(w_content * 100)}% Content · {int(w_collab * 100)}% Collaborative · {int(w_pop * 100)}% Popularity)"
            )

    candidates: list[dict] = []
    for _, row in products_df.iterrows():
        pid = str(row["product_id"])
        if pid in exclude_ids:
            continue

        c_score = float(content_scores.get(pid, 0.0))
        cf_score = float(collab_scores.get(pid, 0.0))
        p_score = float(pop_scores.get(pid, 0.0))

        # Per-item dynamic reweighting when a specific product has no neighbor predictions yet
        item_wc, item_wcf, item_wp = w_content, w_collab, w_pop
        if algorithm == "hybrid" and item_wcf > 0 and cf_score == 0.0:
            # Reallocate collaborative weight proportionally to content & popularity for new/unrated items
            redist = item_wcf
            item_wcf = 0.0
            item_wc = item_wc + redist * 0.75
            item_wp = item_wp + redist * 0.25

        final_score = item_wc * c_score + item_wcf * cf_score + item_wp * p_score

        # Pick the clearest, most honest explanation for why this item was recommended
        is_new_item = bool(row.get("is_new", 0))
        if algorithm == "popularity":
            reason = "Popular among SmartShop users based on likes and ratings."
            source = "popularity"
        elif algorithm == "collaborative" and cf_score > 0:
            reason = collab_reasons.get(pid) or "Recommended because users with similar interests liked this product."
            source = "collaborative"
        elif algorithm == "content":
            reason = content_reasons.get(pid) or "Matches your taste profile using TF-IDF similarity."
            source = "content"
        else:
            contrib_c = item_wc * c_score
            contrib_cf = item_wcf * cf_score
            contrib_p = item_wp * p_score

            if contrib_cf >= contrib_c and contrib_cf >= contrib_p and collab_reasons.get(pid):
                reason = collab_reasons[pid]
                source = "collaborative"
            elif contrib_p > contrib_c and contrib_p > contrib_cf:
                reason = "Popular among SmartShop users."
                source = "popularity"
            else:
                reason = content_reasons.get(pid) or "Recommended based on your product preferences."
                source = "content"
            if is_new_item and "New arrival" not in reason:
                reason = f"New arrival — {reason[0].lower()}{reason[1:]}"

        candidates.append(
            {
                "product_id": pid,
                "name": str(row["name"]),
                "category": str(row["category"]),
                "description": str(row["description"]),
                "features": str(row["features"]),
                "price": float(row["price"]),
                "image_url": str(row["image_url"]),
                "avg_rating": float(row["avg_rating"]),
                "rating_count": int(row["rating_count"]),
                "like_count": int(row["like_count"]),
                "is_new": is_new_item,
                "liked": False,
                "user_rating": None,
                "content_score": round(c_score, 4),
                "collaborative_score": round(cf_score, 4),
                "popularity_score": round(p_score, 4),
                "final_score": round(final_score, 4),
                "reason": reason,
                "algorithm_source": source,
            }
        )

    candidates.sort(
        key=lambda item: (item["final_score"], item["content_score"], item["popularity_score"]),
        reverse=True,
    )

    diverse_results = apply_diversity_filter(
        ranked_candidates=candidates,
        limit=limit,
        max_per_category=max_per_category,
        exclude_ids=exclude_ids,
    )

    return {
        "user_id": user_id,
        "algorithm_used": algorithm,
        "mode": mode,
        "weights": {
            "content": round(w_content, 2),
            "collaborative": round(w_collab, 2),
            "popularity": round(w_pop, 2),
        },
        "diversity_max_per_category": max_per_category,
        "collaborative_meta": collab_meta,
        "category_distribution": _count_categories(diverse_results),
        "recommendations": diverse_results,
    }


def _count_categories(items: list[dict]) -> dict[str, int]:
    counts: dict[str, int] = {}
    for item in items:
        cat = str(item["category"])
        counts[cat] = counts.get(cat, 0) + 1
    return counts
