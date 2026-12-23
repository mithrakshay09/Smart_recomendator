"""SQLite database setup, seeding, and parameterized query helpers for SmartShop."""

from __future__ import annotations

import json
import re
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import pandas as pd

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = DATA_DIR / "smartshop.db"
PRODUCTS_CSV = DATA_DIR / "products.csv"
RATINGS_CSV = DATA_DIR / "ratings.csv"

CATEGORIES: list[str] = [
    "Electronics",
    "Fashion",
    "Books",
    "Sports",
    "Home Appliances",
    "Accessories",
    "Beauty",
    "Furniture",
]

ANON_ID_PATTERN = re.compile(r"^USER_\d{4,}$")


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def get_connection(db_path: Path | str = DB_PATH) -> sqlite3.Connection:
    conn = sqlite3.connect(str(db_path), timeout=15.0)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    conn.execute("PRAGMA journal_mode = WAL;")
    return conn


def init_db(db_path: Path | str = DB_PATH) -> None:
    """Create tables if they do not exist and seed from CSV datasets when empty."""
    Path(db_path).parent.mkdir(parents=True, exist_ok=True)
    with get_connection(db_path) as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                product_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                description TEXT NOT NULL,
                features TEXT NOT NULL,
                price REAL NOT NULL,
                image_url TEXT NOT NULL,
                avg_rating REAL NOT NULL DEFAULT 0.0,
                rating_count INTEGER NOT NULL DEFAULT 0,
                like_count INTEGER NOT NULL DEFAULT 0,
                is_new INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS users (
                user_id TEXT PRIMARY KEY,
                interests TEXT NOT NULL DEFAULT '[]',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS interactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id TEXT NOT NULL,
                product_id TEXT NOT NULL,
                rating INTEGER CHECK(rating IS NULL OR (rating >= 1 AND rating <= 5)),
                liked INTEGER NOT NULL DEFAULT 0 CHECK(liked IN (0, 1)),
                updated_at TEXT NOT NULL,
                UNIQUE(user_id, product_id),
                FOREIGN KEY(user_id) REFERENCES users(user_id) ON DELETE CASCADE,
                FOREIGN KEY(product_id) REFERENCES products(product_id) ON DELETE CASCADE
            );

            CREATE INDEX IF NOT EXISTS idx_interactions_user ON interactions(user_id);
            CREATE INDEX IF NOT EXISTS idx_interactions_product ON interactions(product_id);
            CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
            """
        )

        product_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        if product_count == 0 and PRODUCTS_CSV.exists():
            seed_from_csv(conn)


def seed_from_csv(conn: sqlite3.Connection) -> None:
    """Populate products, anonymous users, and interactions from reproducible CSV files."""
    products_df = pd.read_csv(PRODUCTS_CSV)
    product_rows = [
        (
            str(row["product_id"]).strip(),
            str(row["name"]).strip(),
            str(row["category"]).strip(),
            str(row["description"]).strip(),
            str(row["features"]).strip(),
            float(row["price"]),
            str(row["image_url"]).strip(),
            float(row["avg_rating"]),
            int(row["rating_count"]),
            int(row["like_count"]),
            int(row["is_new"]),
        )
        for _, row in products_df.iterrows()
    ]
    conn.executemany(
        """
        INSERT OR IGNORE INTO products (
            product_id, name, category, description, features,
            price, image_url, avg_rating, rating_count, like_count, is_new
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        product_rows,
    )

    if RATINGS_CSV.exists():
        ratings_df = pd.read_csv(RATINGS_CSV)
        now = utc_now_iso()

        seen_users: dict[str, list[str]] = {}
        interaction_rows: list[tuple[Any, ...]] = []
        for _, row in ratings_df.iterrows():
            uid = str(row["user_id"]).strip()
            pid = str(row["product_id"]).strip()
            if uid not in seen_users:
                raw_interests = str(row.get("interests", "") or "")
                parsed = [c.strip() for c in raw_interests.split("|") if c.strip() in CATEGORIES]
                seen_users[uid] = parsed[:3]

            rating_val: Optional[int] = None
            if pd.notna(row.get("rating")):
                r_int = int(row["rating"])
                if 1 <= r_int <= 5:
                    rating_val = r_int

            liked_val = 1 if int(row.get("liked", 0)) == 1 else 0
            interaction_rows.append((uid, pid, rating_val, liked_val, now))

        user_rows = [(uid, json.dumps(interests), now) for uid, interests in seen_users.items()]
        conn.executemany(
            "INSERT OR IGNORE INTO users (user_id, interests, created_at) VALUES (?, ?, ?)",
            user_rows,
        )
        conn.executemany(
            """
            INSERT OR IGNORE INTO interactions (user_id, product_id, rating, liked, updated_at)
            VALUES (?, ?, ?, ?, ?)
            """,
            interaction_rows,
        )
        recalculate_all_product_stats(conn)


def recalculate_product_stats(conn: sqlite3.Connection, product_id: str) -> None:
    """Recompute avg_rating, rating_count, and like_count from actual interactions."""
    row = conn.execute(
        """
        SELECT
            COALESCE(AVG(CASE WHEN rating IS NOT NULL THEN rating END), 0.0) AS avg_rating,
            COALESCE(COUNT(CASE WHEN rating IS NOT NULL THEN 1 END), 0) AS rating_count,
            COALESCE(SUM(CASE WHEN liked = 1 THEN 1 ELSE 0 END), 0) AS like_count
        FROM interactions
        WHERE product_id = ?
        """,
        (product_id,),
    ).fetchone()
    conn.execute(
        """
        UPDATE products
        SET avg_rating = ?, rating_count = ?, like_count = ?
        WHERE product_id = ?
        """,
        (
            round(float(row["avg_rating"]), 2),
            int(row["rating_count"]),
            int(row["like_count"]),
            product_id,
        ),
    )


def recalculate_all_product_stats(conn: sqlite3.Connection) -> None:
    rows = conn.execute("SELECT product_id FROM products").fetchall()
    for r in rows:
        recalculate_product_stats(conn, r["product_id"])


def generate_anonymous_user_id(db_path: Path | str = DB_PATH) -> dict[str, Any]:
    """Generate a unique sequential anonymous user ID (USER_1001, USER_1002, ...)."""
    now = utc_now_iso()
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT user_id FROM users").fetchall()
        max_num = 1000
        for row in rows:
            uid = str(row["user_id"])
            if uid.startswith("USER_"):
                suffix = uid[5:]
                if suffix.isdigit():
                    max_num = max(max_num, int(suffix))
        new_id = f"USER_{max_num + 1}"
        conn.execute(
            "INSERT INTO users (user_id, interests, created_at) VALUES (?, ?, ?)",
            (new_id, "[]", now),
        )
        return {
            "user_id": new_id,
            "interests": [],
            "created_at": now,
            "interaction_count": 0,
            "liked_count": 0,
            "rated_count": 0,
        }


def get_user(user_id: str, db_path: Path | str = DB_PATH) -> Optional[dict[str, Any]]:
    with get_connection(db_path) as conn:
        row = conn.execute(
            "SELECT user_id, interests, created_at FROM users WHERE user_id = ?",
            (user_id,),
        ).fetchone()
        if row is None:
            return None

        stats = conn.execute(
            """
            SELECT
                COUNT(*) AS interaction_count,
                COALESCE(SUM(CASE WHEN liked = 1 THEN 1 ELSE 0 END), 0) AS liked_count,
                COALESCE(COUNT(CASE WHEN rating IS NOT NULL THEN 1 END), 0) AS rated_count
            FROM interactions
            WHERE user_id = ? AND (liked = 1 OR rating IS NOT NULL)
            """,
            (user_id,),
        ).fetchone()

        return {
            "user_id": row["user_id"],
            "interests": json.loads(row["interests"] or "[]"),
            "created_at": row["created_at"],
            "interaction_count": int(stats["interaction_count"]),
            "liked_count": int(stats["liked_count"]),
            "rated_count": int(stats["rated_count"]),
        }


def list_anonymous_users(db_path: Path | str = DB_PATH) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT
                u.user_id,
                u.interests,
                u.created_at,
                COALESCE(SUM(CASE WHEN i.liked = 1 THEN 1 ELSE 0 END), 0) AS liked_count,
                COALESCE(COUNT(CASE WHEN i.rating IS NOT NULL THEN 1 END), 0) AS rated_count
            FROM users u
            LEFT JOIN interactions i ON u.user_id = i.user_id
            GROUP BY u.user_id
            ORDER BY u.user_id ASC
            """
        ).fetchall()
        return [
            {
                "user_id": r["user_id"],
                "interests": json.loads(r["interests"] or "[]"),
                "created_at": r["created_at"],
                "liked_count": int(r["liked_count"]),
                "rated_count": int(r["rated_count"]),
            }
            for r in rows
        ]


def save_user_interests(user_id: str, interests: list[str], db_path: Path | str = DB_PATH) -> dict[str, Any]:
    with get_connection(db_path) as conn:
        exists = conn.execute("SELECT 1 FROM users WHERE user_id = ?", (user_id,)).fetchone()
        if exists is None:
            raise ValueError(f"Anonymous user '{user_id}' not found.")
        conn.execute(
            "UPDATE users SET interests = ? WHERE user_id = ?",
            (json.dumps(interests), user_id),
        )
    user = get_user(user_id, db_path)
    assert user is not None
    return user


def set_product_like(
    user_id: str,
    product_id: str,
    liked: bool,
    db_path: Path | str = DB_PATH,
) -> dict[str, Any]:
    now = utc_now_iso()
    liked_int = 1 if liked else 0
    with get_connection(db_path) as conn:
        if conn.execute("SELECT 1 FROM users WHERE user_id = ?", (user_id,)).fetchone() is None:
            raise ValueError(f"Anonymous user '{user_id}' not found.")
        if conn.execute("SELECT 1 FROM products WHERE product_id = ?", (product_id,)).fetchone() is None:
            raise ValueError(f"Product '{product_id}' not found.")

        existing = conn.execute(
            "SELECT rating FROM interactions WHERE user_id = ? AND product_id = ?",
            (user_id, product_id),
        ).fetchone()

        if existing is None:
            if liked_int == 1:
                conn.execute(
                    """
                    INSERT INTO interactions (user_id, product_id, rating, liked, updated_at)
                    VALUES (?, ?, NULL, ?, ?)
                    """,
                    (user_id, product_id, liked_int, now),
                )
        else:
            if liked_int == 0 and existing["rating"] is None:
                conn.execute(
                    "DELETE FROM interactions WHERE user_id = ? AND product_id = ?",
                    (user_id, product_id),
                )
            else:
                conn.execute(
                    """
                    UPDATE interactions
                    SET liked = ?, updated_at = ?
                    WHERE user_id = ? AND product_id = ?
                    """,
                    (liked_int, now, user_id, product_id),
                )

        recalculate_product_stats(conn, product_id)
        product_row = conn.execute(
            "SELECT product_id, avg_rating, rating_count, like_count FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()
        inter_row = conn.execute(
            "SELECT rating, liked FROM interactions WHERE user_id = ? AND product_id = ?",
            (user_id, product_id),
        ).fetchone()

    return {
        "user_id": user_id,
        "product_id": product_id,
        "liked": bool(inter_row["liked"]) if inter_row else False,
        "rating": int(inter_row["rating"]) if (inter_row and inter_row["rating"] is not None) else None,
        "avg_rating": float(product_row["avg_rating"]),
        "rating_count": int(product_row["rating_count"]),
        "like_count": int(product_row["like_count"]),
    }


def upsert_product_rating(
    user_id: str,
    product_id: str,
    rating: int,
    db_path: Path | str = DB_PATH,
) -> dict[str, Any]:
    """Insert or update a user's 1-5 rating for a product without creating duplicates."""
    now = utc_now_iso()
    with get_connection(db_path) as conn:
        if conn.execute("SELECT 1 FROM users WHERE user_id = ?", (user_id,)).fetchone() is None:
            raise ValueError(f"Anonymous user '{user_id}' not found.")
        if conn.execute("SELECT 1 FROM products WHERE product_id = ?", (product_id,)).fetchone() is None:
            raise ValueError(f"Product '{product_id}' not found.")

        existing = conn.execute(
            "SELECT id, liked FROM interactions WHERE user_id = ? AND product_id = ?",
            (user_id, product_id),
        ).fetchone()

        if existing is None:
            conn.execute(
                """
                INSERT INTO interactions (user_id, product_id, rating, liked, updated_at)
                VALUES (?, ?, ?, 0, ?)
                """,
                (user_id, product_id, rating, now),
            )
        else:
            conn.execute(
                """
                UPDATE interactions
                SET rating = ?, updated_at = ?
                WHERE user_id = ? AND product_id = ?
                """,
                (rating, now, user_id, product_id),
            )

        recalculate_product_stats(conn, product_id)
        product_row = conn.execute(
            "SELECT product_id, avg_rating, rating_count, like_count FROM products WHERE product_id = ?",
            (product_id,),
        ).fetchone()
        inter_row = conn.execute(
            "SELECT rating, liked FROM interactions WHERE user_id = ? AND product_id = ?",
            (user_id, product_id),
        ).fetchone()

    return {
        "user_id": user_id,
        "product_id": product_id,
        "liked": bool(inter_row["liked"]),
        "rating": int(inter_row["rating"]),
        "avg_rating": float(product_row["avg_rating"]),
        "rating_count": int(product_row["rating_count"]),
        "like_count": int(product_row["like_count"]),
    }


def load_products_df(db_path: Path | str = DB_PATH) -> pd.DataFrame:
    with get_connection(db_path) as conn:
        df = pd.read_sql_query("SELECT * FROM products ORDER BY product_id ASC", conn)
    return df


def load_interactions_df(db_path: Path | str = DB_PATH) -> pd.DataFrame:
    with get_connection(db_path) as conn:
        df = pd.read_sql_query(
            "SELECT user_id, product_id, rating, liked, updated_at FROM interactions",
            conn,
        )
    return df


def get_user_interaction_map(user_id: str, db_path: Path | str = DB_PATH) -> dict[str, dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            "SELECT product_id, rating, liked, updated_at FROM interactions WHERE user_id = ?",
            (user_id,),
        ).fetchall()
    return {
        r["product_id"]: {
            "rating": int(r["rating"]) if r["rating"] is not None else None,
            "liked": bool(r["liked"]),
            "updated_at": r["updated_at"],
        }
        for r in rows
    }


def get_user_history(user_id: str, db_path: Path | str = DB_PATH) -> list[dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute(
            """
            SELECT
                p.product_id, p.name, p.category, p.price, p.image_url,
                p.avg_rating, p.rating_count, p.like_count, p.is_new,
                i.rating AS user_rating, i.liked, i.updated_at
            FROM interactions i
            JOIN products p ON p.product_id = i.product_id
            WHERE i.user_id = ? AND (i.liked = 1 OR i.rating IS NOT NULL)
            ORDER BY i.updated_at DESC
            """,
            (user_id,),
        ).fetchall()
    return [
        {
            "product_id": r["product_id"],
            "name": r["name"],
            "category": r["category"],
            "price": float(r["price"]),
            "image_url": r["image_url"],
            "avg_rating": float(r["avg_rating"]),
            "rating_count": int(r["rating_count"]),
            "like_count": int(r["like_count"]),
            "is_new": bool(r["is_new"]),
            "user_rating": int(r["user_rating"]) if r["user_rating"] is not None else None,
            "liked": bool(r["liked"]),
            "updated_at": r["updated_at"],
        }
        for r in rows
    ]


def get_dashboard_totals(db_path: Path | str = DB_PATH) -> dict[str, Any]:
    with get_connection(db_path) as conn:
        total_products = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
        total_users = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        total_interactions = conn.execute(
            "SELECT COUNT(*) FROM interactions WHERE liked = 1 OR rating IS NOT NULL"
        ).fetchone()[0]
        total_ratings = conn.execute(
            "SELECT COUNT(*) FROM interactions WHERE rating IS NOT NULL"
        ).fetchone()[0]
        total_likes = conn.execute(
            "SELECT COUNT(*) FROM interactions WHERE liked = 1"
        ).fetchone()[0]
        cat_rows = conn.execute(
            """
            SELECT
                p.category,
                COUNT(DISTINCT p.product_id) AS product_count,
                COALESCE(SUM(p.like_count), 0) AS total_likes,
                COALESCE(SUM(p.rating_count), 0) AS total_ratings,
                COALESCE(ROUND(AVG(CASE WHEN p.rating_count > 0 THEN p.avg_rating END), 2), 0.0) AS avg_rating
            FROM products p
            GROUP BY p.category
            ORDER BY (COALESCE(SUM(p.like_count), 0) + COALESCE(SUM(p.rating_count), 0)) DESC
            """
        ).fetchall()

    categories = [
        {
            "category": r["category"],
            "product_count": int(r["product_count"]),
            "total_likes": int(r["total_likes"]),
            "total_ratings": int(r["total_ratings"]),
            "interaction_volume": int(r["total_likes"]) + int(r["total_ratings"]),
            "avg_rating": float(r["avg_rating"]),
        }
        for r in cat_rows
    ]
    most_popular_category = categories[0]["category"] if categories else "N/A"
    return {
        "total_products": int(total_products),
        "total_users": int(total_users),
        "total_interactions": int(total_interactions),
        "total_ratings": int(total_ratings),
        "total_likes": int(total_likes),
        "most_popular_category": most_popular_category,
        "categories": categories,
    }
