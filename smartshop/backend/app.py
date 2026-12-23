"""SmartShop FastAPI Backend - AI-Based Product Recommendation System."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from algorithms.content_based import get_similar_products
from algorithms.hybrid import generate_recommendations
from algorithms.popularity import get_trending_products
from database import (
    ANON_ID_PATTERN,
    CATEGORIES,
    generate_anonymous_user_id,
    get_dashboard_totals,
    get_user,
    get_user_history,
    get_user_interaction_map,
    init_db,
    list_anonymous_users,
    load_interactions_df,
    load_products_df,
    save_user_interests,
    set_product_like,
    upsert_product_rating,
)
from models import InterestsUpdateRequest, LikeRequest, RateRequest


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="SmartShop AI Recommendation API",
    description="Privacy-friendly hybrid product recommendation backend using TF-IDF, Collaborative Filtering, Popularity Scoring, and Diversity Reranking.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _validate_user_id(user_id: str) -> str:
    uid = user_id.strip().upper()
    if not ANON_ID_PATTERN.match(uid):
        raise HTTPException(
            status_code=400,
            detail="Invalid anonymous user ID format. Expected format like USER_1001.",
        )
    return uid


def _row_to_product_dict(row, user_map: dict[str, dict]) -> dict:
    pid = str(row["product_id"])
    inter = user_map.get(pid, {})
    return {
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
        "is_new": bool(row["is_new"]),
        "liked": bool(inter.get("liked", False)),
        "user_rating": inter.get("rating"),
    }


@app.get("/api/health")
def health_check():
    return {"status": "ok", "service": "SmartShop AI Recommendation API"}


@app.get("/api/categories")
def get_categories():
    products_df = load_products_df()
    counts = products_df["category"].value_counts().to_dict() if not products_df.empty else {}
    return {
        "categories": [
            {"name": cat, "count": int(counts.get(cat, 0))}
            for cat in CATEGORIES
        ]
    }


@app.post("/api/users/anonymous")
def create_anonymous_user():
    """Generate a unique anonymous user ID without collecting any personal data."""
    user = generate_anonymous_user_id()
    return {
        **user,
        "privacy_notice": "Your shopping preferences are stored using an anonymous ID.",
    }


@app.get("/api/users")
def get_users():
    """List anonymous user IDs and interaction counts (no PII stored or returned)."""
    return {"users": list_anonymous_users()}


@app.get("/api/users/{user_id}")
def get_user_profile(user_id: str):
    uid = _validate_user_id(user_id)
    user = get_user(uid)
    if user is None:
        raise HTTPException(status_code=404, detail=f"Anonymous user '{uid}' not found.")
    return {
        **user,
        "privacy_notice": "Your shopping preferences are stored using an anonymous ID.",
    }


@app.put("/api/users/{user_id}/interests")
def update_user_interests(user_id: str, payload: InterestsUpdateRequest):
    uid = _validate_user_id(user_id)
    try:
        updated = save_user_interests(uid, payload.interests)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return updated


@app.get("/api/products")
def list_products(
    search: Optional[str] = Query(default=None, max_length=120),
    category: Optional[str] = Query(default=None, max_length=60),
    sort: str = Query(default="popular", pattern="^(popular|price_asc|price_desc|rating|newest|name)$"),
    user_id: Optional[str] = Query(default=None, max_length=24),
):
    products_df = load_products_df()
    user_map: dict[str, dict] = {}
    if user_id:
        uid = _validate_user_id(user_id)
        if get_user(uid) is not None:
            user_map = get_user_interaction_map(uid)

    if category and category.strip() and category.strip().lower() != "all":
        cat_clean = category.strip()
        if cat_clean not in CATEGORIES:
            raise HTTPException(status_code=400, detail=f"Unknown category '{cat_clean}'.")
        products_df = products_df[products_df["category"] == cat_clean]

    if search and search.strip():
        q = search.strip().lower()
        mask = (
            products_df["name"].str.lower().str.contains(q, regex=False)
            | products_df["category"].str.lower().str.contains(q, regex=False)
            | products_df["description"].str.lower().str.contains(q, regex=False)
            | products_df["features"].str.lower().str.contains(q, regex=False)
        )
        products_df = products_df[mask]

    if sort == "price_asc":
        products_df = products_df.sort_values(by=["price", "name"], ascending=[True, True])
    elif sort == "price_desc":
        products_df = products_df.sort_values(by=["price", "name"], ascending=[False, True])
    elif sort == "rating":
        products_df = products_df.sort_values(by=["avg_rating", "rating_count"], ascending=[False, False])
    elif sort == "newest":
        products_df = products_df.sort_values(by=["is_new", "product_id"], ascending=[False, False])
    elif sort == "name":
        products_df = products_df.sort_values(by=["name"], ascending=[True])
    else:
        products_df = products_df.sort_values(
            by=["like_count", "avg_rating", "rating_count"], ascending=[False, False, False]
        )

    items = [_row_to_product_dict(row, user_map) for _, row in products_df.iterrows()]
    return {"count": len(items), "products": items}


@app.get("/api/products/{product_id}")
def get_product_detail(
    product_id: str,
    user_id: Optional[str] = Query(default=None, max_length=24),
):
    pid = product_id.strip().upper()
    products_df = load_products_df()
    match = products_df[products_df["product_id"] == pid]
    if match.empty:
        raise HTTPException(status_code=404, detail=f"Product '{pid}' not found.")

    user_map: dict[str, dict] = {}
    if user_id:
        uid = _validate_user_id(user_id)
        if get_user(uid) is not None:
            user_map = get_user_interaction_map(uid)

    product = _row_to_product_dict(match.iloc[0], user_map)
    similar_raw = get_similar_products(products_df, pid, top_n=6)
    by_id = {str(r["product_id"]): r for _, r in products_df.iterrows()}
    similar_products = []
    for sim in similar_raw:
        srow = by_id.get(sim["product_id"])
        if srow is not None:
            entry = _row_to_product_dict(srow, user_map)
            entry["content_score"] = sim["content_score"]
            entry["reason"] = sim["reason"]
            similar_products.append(entry)

    return {"product": product, "similar_products": similar_products}


@app.post("/api/interactions/like")
def like_product(payload: LikeRequest):
    try:
        result = set_product_like(payload.user_id, payload.product_id, payload.liked)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return result


@app.post("/api/interactions/rate")
def rate_product(payload: RateRequest):
    try:
        result = upsert_product_rating(payload.user_id, payload.product_id, payload.rating)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return result


@app.get("/api/interactions/{user_id}")
def user_interactions(user_id: str):
    uid = _validate_user_id(user_id)
    if get_user(uid) is None:
        raise HTTPException(status_code=404, detail=f"Anonymous user '{uid}' not found.")
    history = get_user_history(uid)
    return {"user_id": uid, "count": len(history), "interactions": history}


@app.get("/api/recommendations/trending")
def trending_products(
    limit: int = Query(default=8, ge=1, le=30),
    user_id: Optional[str] = Query(default=None, max_length=24),
):
    products_df = load_products_df()
    user_map: dict[str, dict] = {}
    if user_id:
        uid = _validate_user_id(user_id)
        if get_user(uid) is not None:
            user_map = get_user_interaction_map(uid)

    trending_raw = get_trending_products(products_df, top_n=limit)
    by_id = {str(r["product_id"]): r for _, r in products_df.iterrows()}
    items = []
    for entry in trending_raw:
        row = by_id.get(entry["product_id"])
        if row is not None:
            item = _row_to_product_dict(row, user_map)
            item["popularity_score"] = entry["popularity_score"]
            item["reason"] = entry["reason"]
            items.append(item)
    return {"count": len(items), "products": items}


@app.get("/api/recommendations/{user_id}")
def personalized_recommendations(
    user_id: str,
    limit: int = Query(default=12, ge=1, le=40),
    max_per_category: int = Query(default=2, ge=1, le=10),
    algorithm: str = Query(default="hybrid", pattern="^(hybrid|content|collaborative|popularity)$"),
):
    uid = _validate_user_id(user_id)
    user = get_user(uid)
    if user is None:
        raise HTTPException(status_code=404, detail=f"Anonymous user '{uid}' not found.")

    products_df = load_products_df()
    interactions_df = load_interactions_df()
    user_map = get_user_interaction_map(uid)

    result = generate_recommendations(
        products_df=products_df,
        interactions_df=interactions_df,
        user_id=uid,
        user_interests=user["interests"],
        user_interactions=user_map,
        limit=limit,
        max_per_category=max_per_category,
        algorithm=algorithm,
    )
    return result


@app.get("/api/dashboard")
def recommendation_dashboard(
    user_id: Optional[str] = Query(default=None, max_length=24),
):
    totals = get_dashboard_totals()
    products_df = load_products_df()
    user_map: dict[str, dict] = {}
    user_obj = None
    if user_id:
        uid = _validate_user_id(user_id)
        user_obj = get_user(uid)
        if user_obj is not None:
            user_map = get_user_interaction_map(uid)

    trending_raw = get_trending_products(products_df, top_n=6)
    by_id = {str(r["product_id"]): r for _, r in products_df.iterrows()}
    trending = []
    for entry in trending_raw:
        row = by_id.get(entry["product_id"])
        if row is not None:
            item = _row_to_product_dict(row, user_map)
            item["popularity_score"] = entry["popularity_score"]
            item["reason"] = entry["reason"]
            trending.append(item)

    recommendations_block = None
    if user_obj is not None:
        interactions_df = load_interactions_df()
        recommendations_block = generate_recommendations(
            products_df=products_df,
            interactions_df=interactions_df,
            user_id=user_obj["user_id"],
            user_interests=user_obj["interests"],
            user_interactions=user_map,
            limit=6,
            max_per_category=2,
            algorithm="hybrid",
        )

    algorithms_info = [
        {
            "name": "Content-Based Filtering",
            "module": "algorithms/content_based.py",
            "weight": "50%",
            "technique": "TF-IDF Vectorization + Cosine Similarity",
            "solves": "Limited ratings & brand-new product cold-start",
            "summary": "Matches product names, categories, features, and descriptions to build similarity scores — works even when a product has zero ratings.",
        },
        {
            "name": "User-Based Collaborative Filtering",
            "module": "algorithms/collaborative.py",
            "weight": "40%",
            "technique": "Mean-Centered User-User Cosine Similarity",
            "solves": "Personalized discovery from similar anonymous shoppers",
            "summary": "Finds shoppers with overlapping preferences while keeping missing ratings as NaN so unrated products are never treated as dislikes.",
        },
        {
            "name": "Popularity-Based Ranking",
            "module": "algorithms/popularity.py",
            "weight": "10%",
            "technique": "Normalized Likes + Bayesian Rating + Volume",
            "solves": "First-time user cold-start",
            "summary": "Surfaces trending products immediately using smoothed ratings, likes, and total feedback volume.",
        },
        {
            "name": "Diversity Re-Ranking",
            "module": "algorithms/diversity.py",
            "weight": "Filter",
            "technique": "Category Cap (Max 2 per category) + Deduplication",
            "solves": "Repeated same-category recommendations",
            "summary": "Caps any single category to 2 items in the initial recommendation list while preserving relevance and hiding already-rated items.",
        },
    ]

    return {
        **totals,
        "privacy_notice": "Your shopping preferences are stored using an anonymous ID.",
        "trending_products": trending,
        "algorithms": algorithms_info,
        "personalized": recommendations_block,
    }
