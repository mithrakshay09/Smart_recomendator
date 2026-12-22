import React, { useState, useEffect } from 'react';
import { X, Heart, Star, Sparkles, CheckCircle2, Tag, Layers } from 'lucide-react';
import {
  formatPrice,
  getCategoryBadgeClass,
  getCategoryImage,
  getCategorySoftBg,
  getImagePosition,
} from '../utils/productVisuals';

export default function ProductDetailModal({
  detail,
  loading,
  onClose,
  onToggleLike,
  onRateProduct,
  onOpenSimilar,
}) {
  const [hoverRating, setHoverRating] = useState(0);
  const [ratingSavedMsg, setRatingSavedMsg] = useState('');

  useEffect(() => {
    setHoverRating(0);
    setRatingSavedMsg('');
  }, [detail?.product?.product_id]);

  if (!detail && !loading) return null;

  const product = detail?.product;
  const similar = detail?.similar_products || [];

  const handleStarClick = async (value) => {
    if (!product) return;
    await onRateProduct(product.product_id, value);
    setRatingSavedMsg(`Saved your ${value}-star rating! Recommendations refreshed.`);
  };

  const featureTags = product?.features
    ? product.features.split(' ').filter((w) => w.length > 2).slice(0, 8)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl max-h-[92vh] bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-white/90 hover:bg-slate-100 text-slate-700 flex items-center justify-center shadow-sm border border-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {loading || !product ? (
          <div className="p-12 text-center">
            <div className="w-10 h-10 mx-auto rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm font-medium text-slate-500 mt-3">
              Loading product details and TF-IDF similar items...
            </p>
          </div>
        ) : (
          <div className="overflow-y-auto">
            {/* Main details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 sm:p-8">
              <div
                className={`relative rounded-2xl overflow-hidden aspect-square bg-gradient-to-br ${getCategorySoftBg(
                  product.category
                )}`}
              >
                <img
                  src={getCategoryImage(product.category)}
                  alt={product.name}
                  style={{ objectPosition: getImagePosition(product.product_id) }}
                  className="w-full h-full object-cover"
                />
                {product.is_new && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-purple-600 text-white text-xs font-bold shadow-sm">
                    New Arrival (Cold-Start Ready)
                  </span>
                )}
              </div>

              <div className="flex flex-col">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${getCategoryBadgeClass(
                      product.category
                    )}`}
                  >
                    {product.category}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    ID: {product.product_id}
                  </span>
                </div>

                <h2 className="text-2xl font-extrabold text-slate-900 mt-3 leading-tight">
                  {product.name}
                </h2>

                <div className="flex items-center gap-4 mt-3">
                  <span className="text-2xl font-extrabold brand-gradient-text">
                    {formatPrice(product.price)}
                  </span>
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/70">
                    <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                    <span>
                      {product.rating_count > 0 ? product.avg_rating.toFixed(2) : 'Unrated'}
                    </span>
                    <span className="text-xs font-normal text-slate-500">
                      ({product.rating_count} ratings)
                    </span>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed mt-4">
                  {product.description}
                </p>

                {/* Features */}
                {featureTags.length > 0 && (
                  <div className="mt-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      <Tag className="w-3.5 h-3.5" /> Key Feature Tokens (Used by TF-IDF)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {featureTags.map((tag, idx) => (
                        <span
                          key={`${tag}-${idx}`}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Rating & Like Controls */}
                <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      Rate this product (1–5 stars)
                    </span>
                    {product.user_rating && (
                      <span className="text-[11px] font-semibold text-blue-700">
                        Your rating: {product.user_rating}/5
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= (hoverRating || product.user_rating || 0);
                      return (
                        <button
                          key={star}
                          type="button"
                          onMouseEnter={() => setHoverRating(star)}
                          onMouseLeave={() => setHoverRating(0)}
                          onClick={() => handleStarClick(star)}
                          aria-label={`Rate ${star} stars`}
                          className="p-1 rounded-lg hover:scale-110 transition cursor-pointer"
                        >
                          <Star
                            className={`w-7 h-7 transition ${
                              active
                                ? 'text-amber-400 fill-amber-400'
                                : 'text-slate-300 hover:text-amber-300'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                  {ratingSavedMsg && (
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      {ratingSavedMsg}
                    </div>
                  )}

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleLike(product)}
                      className={`flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition cursor-pointer ${
                        product.liked
                          ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                          : 'bg-white border-2 border-slate-200 text-slate-800 hover:border-rose-300 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${product.liked ? 'fill-current' : ''}`} />
                      {product.liked ? 'Liked' : 'Like Product'} ({product.like_count})
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Similar Products (Content-Based Filtering) */}
            <div className="px-6 sm:px-8 pb-8 pt-4 bg-gradient-to-b from-white to-slate-50 border-t border-slate-100">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-100 to-purple-100 text-purple-700 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    Similar Products You May Like
                  </h3>
                  <p className="text-xs text-slate-500">
                    Calculated live with TF-IDF Vectorization &amp; Cosine Similarity (exact product excluded)
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {similar.map((item) => (
                  <button
                    key={item.product_id}
                    type="button"
                    onClick={() => onOpenSimilar(item.product_id)}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md text-left transition cursor-pointer"
                  >
                    <img
                      src={getCategoryImage(item.category)}
                      alt={item.name}
                      style={{ objectPosition: getImagePosition(item.product_id) }}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-slate-100"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-bold text-purple-700 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" />
                        {(item.content_score * 100).toFixed(0)}% TF-IDF match
                      </div>
                      <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                        {item.name}
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-0.5">
                        <span>{item.category}</span>
                        <span className="font-bold text-slate-800">{formatPrice(item.price)}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
