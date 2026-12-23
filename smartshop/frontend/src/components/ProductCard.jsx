import React from 'react';
import { Heart, Star, Eye, Sparkles, TrendingUp, Users } from 'lucide-react';
import {
  formatPrice,
  getCategoryBadgeClass,
  getCategoryImage,
  getCategorySoftBg,
  getImagePosition,
} from '../utils/productVisuals';

export default function ProductCard({
  product,
  onToggleLike,
  onViewDetails,
  showReason = false,
  showScores = false,
}) {
  const imageSrc = getCategoryImage(product.category);
  const badgeClass = getCategoryBadgeClass(product.category);
  const softBg = getCategorySoftBg(product.category);
  const imgPos = getImagePosition(product.product_id);

  const sourceIcon =
    product.algorithm_source === 'collaborative'
      ? Users
      : product.algorithm_source === 'popularity'
      ? TrendingUp
      : Sparkles;
  const SourceIcon = sourceIcon;

  return (
    <article className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden card-hover flex flex-col h-full group">
      {/* Image */}
      <div className={`relative aspect-[4/3] bg-gradient-to-br ${softBg} overflow-hidden`}>
        <img
          src={imageSrc}
          alt={product.name}
          loading="lazy"
          style={{ objectPosition: imgPos }}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Subtle gradient scrim for top pills readability */}
        <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-900/15 to-transparent pointer-events-none" />

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {product.is_new && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-purple-600 text-white shadow-sm">
              New
            </span>
          )}
          {showScores && typeof product.final_score === 'number' && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/95 text-blue-700 shadow-sm backdrop-blur-sm">
              Match {(product.final_score * 100).toFixed(0)}%
            </span>
          )}
        </div>

        {/* Like button */}
        <button
          type="button"
          onClick={() => onToggleLike(product)}
          aria-label={product.liked ? `Unlike ${product.name}` : `Like ${product.name}`}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition cursor-pointer ${
            product.liked
              ? 'bg-rose-500 text-white scale-105 shadow-rose-500/30'
              : 'bg-white/95 text-slate-600 hover:text-rose-500 hover:scale-105'
          }`}
        >
          <Heart className={`w-4 h-4 ${product.liked ? 'fill-current' : ''}`} />
        </button>

        {/* Subtle Product Code Chip */}
        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-white/85 backdrop-blur-xs text-[10px] font-semibold text-slate-500">
          {product.product_id}
        </span>
      </div>

      {/* Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeClass}`}>
            {product.category}
          </span>
          <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
            <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span>{product.rating_count > 0 ? product.avg_rating.toFixed(1) : 'New'}</span>
            {product.rating_count > 0 && (
              <span className="text-slate-400 font-normal">({product.rating_count})</span>
            )}
          </div>
        </div>

        <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.5rem] group-hover:text-blue-700 transition-colors">
          {product.name}
        </h3>

        {showReason && product.reason && (
          <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-gradient-to-r from-blue-50/90 to-purple-50/90 border border-blue-100/80 px-2.5 py-2">
            <SourceIcon className="w-3.5 h-3.5 text-purple-600 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-snug text-slate-700 font-medium line-clamp-2">
              {product.reason}
            </p>
          </div>
        )}

        {showScores && (
          <div className="mt-2.5 grid grid-cols-3 gap-1 text-center">
            <div className="rounded-lg bg-blue-50 py-1 px-1">
              <div className="text-[9px] font-semibold text-blue-600 uppercase">Content</div>
              <div className="text-[11px] font-bold text-blue-900">
                {(product.content_score * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-lg bg-purple-50 py-1 px-1">
              <div className="text-[9px] font-semibold text-purple-600 uppercase">Collab</div>
              <div className="text-[11px] font-bold text-purple-900">
                {(product.collaborative_score * 100).toFixed(0)}%
              </div>
            </div>
            <div className="rounded-lg bg-slate-100 py-1 px-1">
              <div className="text-[9px] font-semibold text-slate-500 uppercase">Pop</div>
              <div className="text-[11px] font-bold text-slate-800">
                {(product.popularity_score * 100).toFixed(0)}%
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto pt-3.5 flex items-center justify-between gap-2 border-t border-slate-100">
          <div>
            <div className="text-base font-extrabold text-slate-900">
              {formatPrice(product.price)}
            </div>
            <div className="text-[11px] text-slate-400">
              {product.like_count} {product.like_count === 1 ? 'like' : 'likes'}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onViewDetails(product.product_id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white brand-gradient hover:opacity-95 shadow-sm shadow-blue-500/20 active:scale-[0.98] transition cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            View Details
          </button>
        </div>
      </div>
    </article>
  );
}
