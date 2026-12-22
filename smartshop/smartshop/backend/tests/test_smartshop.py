"""Comprehensive automated tests for SmartShop covering all four problem-statement limitations."""

from __future__ import annotations

import sys
import tempfile
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

from algorithms.collaborative import build_user_item_matrix, compute_collaborative_scores_for_user
from algorithms.content_based import get_similar_products
from algorithms.hybrid import generate_recommendations
from algorithms.popularity import compute_popularity_scores
from database import (
    generate_anonymous_user_id,
    get_user,
    get_user_interaction_map,
    init_db,
    load_interactions_df,
    load_products_df,
    save_user_interests,
    set_product_like,
    upsert_product_rating,
)


def _setup_temp_db() -> Path:
    tmp_dir = Path(tempfile.mkdtemp(prefix="smartshop_test_"))
    db_path = tmp_dir / "test.db"
    init_db(db_path)
    return db_path


def test_case_1_cold_start_new_user_and_new_product():
    db = _setup_temp_db()
    products_df = load_products_df(db)
    interactions_df = load_interactions_df(db)

    assert len(products_df) >= 100, "Dataset must contain at least 100 products"
    assert interactions_df["user_id"].nunique() >= 30, "Dataset must contain at least 30 anonymous users"

    # New anonymous user onboarding
    new_user = generate_anonymous_user_id(db)
    uid = new_user["user_id"]
    assert uid.startswith("USER_")
    save_user_interests(uid, ["Electronics", "Books", "Sports"], db)

    user = get_user(uid, db)
    assert user is not None and user["interests"] == ["Electronics", "Books", "Sports"]

    res = generate_recommendations(
        products_df=products_df,
        interactions_df=interactions_df,
        user_id=uid,
        user_interests=user["interests"],
        user_interactions={},
        limit=6,
        max_per_category=2,
    )
    recs = res["recommendations"]
    assert len(recs) == 6
    assert res["weights"]["collaborative"] == 0.0, "Cold-start user should not rely on collaborative score"
    assert res["weights"]["popularity"] > 0.0, "Cold-start user should include popularity weight"
    matched_cats = sum(1 for item in recs if item["category"] in user["interests"])
    assert matched_cats >= 4, f"Expected interest-matched recommendations, got {matched_cats}/6"

    # New product cold-start (P014 AeroDock has 0 interactions initially)
    sim_for_new = get_similar_products(products_df, "P014", top_n=5)
    assert len(sim_for_new) == 5
    assert all(item["product_id"] != "P014" for item in sim_for_new)

    print("[PASS] Test Case 1: Cold-start new user & new product handled cleanly.")


def test_case_2_limited_ratings_and_missing_values():
    db = _setup_temp_db()
    products_df = load_products_df(db)

    # User with just 1 interaction (HP Pavilion Laptop P001)
    u = generate_anonymous_user_id(db)
    uid = u["user_id"]
    save_user_interests(uid, ["Electronics", "Accessories", "Furniture"], db)
    set_product_like(uid, "P001", True, db)
    upsert_product_rating(uid, "P001", 5, db)

    # Updating rating must NOT create duplicate rows
    upsert_product_rating(uid, "P001", 4, db)
    inter_df = load_interactions_df(db)
    assert len(inter_df[(inter_df["user_id"] == uid) & (inter_df["product_id"] == "P001")]) == 1

    # Missing ratings stay NaN in matrix (never treated as 0 / dislike)
    matrix = build_user_item_matrix(inter_df)
    assert matrix.isna().sum().sum() > 0, "Missing ratings must remain NaN"
    assert (matrix.dropna(how="all").min().min()) >= 1.0, "No rating should be coerced to 0"

    # Content-based similar products for HP Laptop (P001) should include other laptops/accessories
    similar = get_similar_products(products_df, "P001", top_n=6)
    sim_ids = [s["product_id"] for s in similar]
    assert "P001" not in sim_ids, "Must never recommend the exact same product"
    assert any(pid in sim_ids for pid in ("P002", "P003", "P004")), "Should recommend similar laptops"

    user_map = get_user_interaction_map(uid, db)
    res = generate_recommendations(
        products_df=products_df,
        interactions_df=inter_df,
        user_id=uid,
        user_interests=["Electronics", "Accessories", "Furniture"],
        user_interactions=user_map,
        limit=8,
        max_per_category=2,
    )
    assert res["weights"]["content"] >= 0.50, "Content should dominate for limited ratings"
    assert all(r["product_id"] != "P001" for r in res["recommendations"])

    # Verify full hybrid activates for well-rated dataset user USER_1001
    full_map = get_user_interaction_map("USER_1001", db)
    full_res = generate_recommendations(
        products_df=products_df,
        interactions_df=inter_df,
        user_id="USER_1001",
        user_interests=["Electronics", "Accessories", "Furniture"],
        user_interactions=full_map,
        limit=8,
        max_per_category=2,
    )
    assert full_res["weights"]["content"] == 0.50
    assert full_res["weights"]["collaborative"] == 0.40
    assert full_res["weights"]["popularity"] == 0.10

    print("[PASS] Test Case 2: Limited ratings, NaN handling, no duplicate ratings, and adaptive hybrid passed.")


def test_case_3_diversity_and_no_duplicates():
    db = _setup_temp_db()
    products_df = load_products_df(db)
    interactions_df = load_interactions_df(db)

    u = generate_anonymous_user_id(db)
    uid = u["user_id"]
    save_user_interests(uid, ["Electronics", "Accessories", "Furniture"], db)
    for pid in ["P001", "P002", "P003", "P005"]:
        set_product_like(uid, pid, True, db)
        upsert_product_rating(uid, pid, 5, db)

    user_map = get_user_interaction_map(uid, db)
    res = generate_recommendations(
        products_df=products_df,
        interactions_df=interactions_df,
        user_id=uid,
        user_interests=["Electronics", "Accessories", "Furniture"],
        user_interactions=user_map,
        limit=8,
        max_per_category=2,
    )
    recs = res["recommendations"]
    rec_ids = [r["product_id"] for r in recs]
    assert len(rec_ids) == len(set(rec_ids)), "Duplicate product IDs found"
    for already in ["P001", "P002", "P003", "P005"]:
        assert already not in rec_ids, f"Already interacted item {already} should be excluded"

    cat_counts = {}
    for r in recs:
        cat_counts[r["category"]] = cat_counts.get(r["category"], 0) + 1
    assert max(cat_counts.values()) <= 2, f"Category cap violated: {cat_counts}"
    assert len(cat_counts) >= 4, f"Expected diverse categories, got {cat_counts}"

    print(f"[PASS] Test Case 3: Diversity passed -> {cat_counts}")


def test_case_4_privacy_anonymous_ids():
    db = _setup_temp_db()
    u1 = generate_anonymous_user_id(db)
    u2 = generate_anonymous_user_id(db)
    assert u1["user_id"] != u2["user_id"]
    assert u1["user_id"].startswith("USER_") and u2["user_id"].startswith("USER_")
    # Ensure no PII columns exist
    for forbidden in ("name", "email", "phone", "address", "password"):
        assert forbidden not in u1, f"Forbidden PII field '{forbidden}' found"

    # Separate user histories
    set_product_like(u1["user_id"], "P010", True, db)
    assert "P010" in get_user_interaction_map(u1["user_id"], db)
    assert "P010" not in get_user_interaction_map(u2["user_id"], db)

    print("[PASS] Test Case 4: Anonymous ID privacy and user isolation passed.")


def test_popularity_scores_normalized():
    db = _setup_temp_db()
    products_df = load_products_df(db)
    scores = compute_popularity_scores(products_df)
    assert len(scores) == len(products_df)
    assert min(scores.values()) >= 0.0 and max(scores.values()) <= 1.0
    print("[PASS] Popularity scores normalized in [0, 1].")


if __name__ == "__main__":
    test_case_1_cold_start_new_user_and_new_product()
    test_case_2_limited_ratings_and_missing_values()
    test_case_3_diversity_and_no_duplicates()
    test_case_4_privacy_anonymous_ids()
    test_popularity_scores_normalized()
    print("\nALL BACKEND ALGORITHM TESTS PASSED!")
