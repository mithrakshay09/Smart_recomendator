"""Pydantic request/response schemas and strict input validators for SmartShop."""

from __future__ import annotations

import re
from typing import Optional

from pydantic import BaseModel, Field, field_validator

from database import CATEGORIES

USER_ID_REGEX = re.compile(r"^USER_\d{4,}$")
PRODUCT_ID_REGEX = re.compile(r"^P\d{3,}$")


class InterestsUpdateRequest(BaseModel):
    interests: list[str] = Field(..., min_length=3, max_length=3)

    @field_validator("interests")
    @classmethod
    def validate_three_unique_categories(cls, value: list[str]) -> list[str]:
        cleaned = [item.strip() for item in value]
        if len(cleaned) != 3:
            raise ValueError("Please select exactly 3 favourite product categories.")
        if len(set(cleaned)) != 3:
            raise ValueError("Please select 3 different product categories.")
        invalid = [c for c in cleaned if c not in CATEGORIES]
        if invalid:
            raise ValueError(
                f"Invalid category selection: {', '.join(invalid)}. "
                f"Allowed categories: {', '.join(CATEGORIES)}."
            )
        return cleaned


class LikeRequest(BaseModel):
    user_id: str
    product_id: str
    liked: bool

    @field_validator("user_id")
    @classmethod
    def validate_user_id(cls, value: str) -> str:
        uid = value.strip().upper()
        if not USER_ID_REGEX.match(uid):
            raise ValueError("Invalid anonymous user ID format (expected e.g. USER_1001).")
        return uid

    @field_validator("product_id")
    @classmethod
    def validate_product_id(cls, value: str) -> str:
        pid = value.strip().upper()
        if not PRODUCT_ID_REGEX.match(pid):
            raise ValueError("Invalid product ID format (expected e.g. P001).")
        return pid


class RateRequest(BaseModel):
    user_id: str
    product_id: str
    rating: int = Field(..., ge=1, le=5)

    @field_validator("user_id")
    @classmethod
    def validate_user_id(cls, value: str) -> str:
        uid = value.strip().upper()
        if not USER_ID_REGEX.match(uid):
            raise ValueError("Invalid anonymous user ID format (expected e.g. USER_1001).")
        return uid

    @field_validator("product_id")
    @classmethod
    def validate_product_id(cls, value: str) -> str:
        pid = value.strip().upper()
        if not PRODUCT_ID_REGEX.match(pid):
            raise ValueError("Invalid product ID format (expected e.g. P001).")
        return pid


class ProductResponse(BaseModel):
    product_id: str
    name: str
    category: str
    description: str
    features: str
    price: float
    image_url: str
    avg_rating: float
    rating_count: int
    like_count: int
    is_new: bool = False
    liked: bool = False
    user_rating: Optional[int] = None


class RecommendationItem(ProductResponse):
    content_score: float = 0.0
    collaborative_score: float = 0.0
    popularity_score: float = 0.0
    final_score: float = 0.0
    reason: str = ""
    algorithm_source: str = "hybrid"
