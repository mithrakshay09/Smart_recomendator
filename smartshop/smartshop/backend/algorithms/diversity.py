"""Product diversity module preventing repetitive same-category recommendations."""

from __future__ import annotations


def apply_diversity_filter(
    ranked_candidates: list[dict],
    limit: int = 12,
    max_per_category: int = 2,
    exclude_ids: set[str] | None = None,
) -> list[dict]:
    """Select top diverse recommendations while preserving relevance.

    Guarantees:
    - Maximum `max_per_category` items from any single category in the initial window.
    - No duplicate product IDs.
    - Excludes products the user already liked or rated (`exclude_ids`).
    - Maintains high relevance ordering with balanced cross-category variety.
    """
    exclude = exclude_ids or set()
    seen_ids: set[str] = set()
    category_counts: dict[str, int] = {}
    selected: list[dict] = []
    overflow: list[dict] = []

    for item in ranked_candidates:
        pid = str(item["product_id"])
        cat = str(item["category"])

        if pid in exclude or pid in seen_ids:
            continue
        seen_ids.add(pid)

        current_count = category_counts.get(cat, 0)
        if current_count < max_per_category:
            selected.append(item)
            category_counts[cat] = current_count + 1
            if len(selected) >= limit:
                break
        else:
            overflow.append(item)

    # Only draw from overflow if the user requested more items than unique categories × max_per_category
    if len(selected) < limit and overflow:
        for item in overflow:
            selected.append(item)
            if len(selected) >= limit:
                break

    return selected
