import React from 'react';
import {
  Sparkles,
  Users,
  TrendingUp,
  Layers,
  Shuffle,
  ShieldCheck,
  Heart,
  Star,
  SlidersHorizontal,
  RefreshCw,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { formatPrice, getCategoryBadgeClass, getCategoryImage } from '../utils/productVisuals';

const ALGORITHMS = [
  {
    id: 'hybrid',
    label: 'Hybrid (50/40/10)',
    icon: Sparkles,
    desc: 'Adaptive blend of Content, Collaborative & Popularity',
  },
  {
    id: 'content',
    label: 'Content-Based',
    icon: Layers,
    desc: 'TF-IDF Vectorization + Cosine Similarity',
  },
  {
    id: 'collaborative',
    label: 'Collaborative',
    icon: Users,
    desc: 'User-User Cosine Similarity (NaN-safe)',
  },
  {
    id: 'popularity',
    label: 'Popularity-Based',
    icon: TrendingUp,
    desc: 'Likes + Bayesian Rating + Volume',
  },
];

export default function RecommendationsPage({
  currentUser,
  recommendations,
  algorithm,
  onAlgorithmChange,
  maxPerCategory,
  onMaxPerCategoryChange,
  userHistory = [],
  onToggleLike,
  onViewDetails,
  onOpenOnboarding,
  onRefresh,
  loading = false,
}) {
  const weights = recommendations?.weights || { content: 0.5, collaborative: 0.4, popularity: 0.1 };
  const collabMeta = recommendations?.collaborative_meta || {};
  const catDist = recommendations?.category_distribution || {};
  const items = recommendations?.recommendations || [];
  const totalDist = Object.values(catDist).reduce((acc, val) => acc + val, 0);

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-purple-700 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              Anonymous Profile: {currentUser?.user_id}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Personalized Recommendations
            </h1>
            <p className="text-sm text-slate-500 max-w-2xl">
              Switch between recommendation engines live to see how SmartShop combines TF-IDF
              content similarity, user-based collaborative filtering, popularity scoring, and
              category diversity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Edit 3 Interests
            </button>
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl brand-gradient text-white text-xs font-bold shadow-sm hover:opacity-95 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Recalculate
            </button>
          </div>
        </div>

        {/* Algorithm Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {ALGORITHMS.map(({ id, label, icon: Icon, desc }) => {
            const active = algorithm === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onAlgorithmChange(id)}
                className={`p-3.5 rounded-2xl border-2 text-left transition cursor-pointer ${
                  active
                    ? 'border-blue-600 bg-gradient-to-br from-blue-50 to-purple-50 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-blue-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                      active ? 'brand-gradient text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-900">{label}</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">{desc}</p>
              </button>
            );
          })}
        </div>

        {/* Adaptive Weights & Diversity Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          {/* Weight Breakdown */}
          <div className="lg:col-span-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-slate-800">
                Active Mode: {recommendations?.mode || 'Loading...'}
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {collabMeta.user_interaction_count || 0} user interactions
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Content (TF-IDF)', value: weights.content, bar: 'bg-blue-600' },
                { label: 'Collaborative', value: weights.collaborative, bar: 'bg-purple-600' },
                { label: 'Popularity', value: weights.popularity, bar: 'bg-amber-500' },
              ].map((w) => (
                <div key={w.label}>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mb-1">
                    <span className="truncate">{w.label}</span>
                    <span>{Math.round((w.value || 0) * 100)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${w.bar} transition-all duration-500`}
                      style={{ width: `${Math.round((w.value || 0) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Diversity Cap */}
          <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50/70 to-purple-50/70 border border-blue-200/60 flex flex-col justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-slate-800">
              <Shuffle className="w-4 h-4 text-purple-600" />
              Category Diversity Cap
            </div>
            <div className="flex items-center gap-2">
              {[1, 2, 3].map((cap) => (
                <button
                  key={cap}
                  type="button"
                  onClick={() => onMaxPerCategoryChange(cap)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                    maxPerCategory === cap
                      ? 'brand-gradient text-white border-transparent'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  Max {cap}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-600 leading-tight">
              Prevents repeated items from the same category while preserving relevance.
            </p>
          </div>
        </div>

        {/* Category Distribution + Anonymous Neighbors */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
            <h3 className="text-xs font-extrabold text-slate-800 mb-2.5">
              Category Distribution ({Object.keys(catDist).length} categories across {totalDist}{' '}
              recommendations)
            </h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(catDist).map(([cat, count]) => (
                <span
                  key={cat}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${getCategoryBadgeClass(
                    cat
                  )}`}
                >
                  {cat}: {count}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200/80">
            <h3 className="text-xs font-extrabold text-slate-800 mb-2.5">
              Similar Anonymous Shoppers (Collaborative Neighbors)
            </h3>
            {collabMeta.top_neighbors && collabMeta.top_neighbors.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {collabMeta.top_neighbors.map((n) => (
                  <span
                    key={n.user_id}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-[11px] font-bold"
                  >
                    <Users className="w-3 h-3" />
                    {n.user_id} · {(n.similarity * 100).toFixed(0)}% match ({n.shared_items} shared)
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Not enough overlapping ratings yet. Like or rate 2–3 products to activate
                user-based collaborative filtering!
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Recommendations Grid */}
      <section className="space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          Ranked Results ({items.length})
        </h2>
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 h-96 animate-pulse p-4">
                <div className="h-44 rounded-xl bg-slate-200/70 mb-4" />
                <div className="h-4 w-full bg-slate-200/70 rounded mb-2" />
                <div className="h-10 w-full bg-slate-200/70 rounded" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {items.map((product) => (
              <ProductCard
                key={product.product_id}
                product={product}
                onToggleLike={onToggleLike}
                onViewDetails={onViewDetails}
                showReason
                showScores
              />
            ))}
          </div>
        )}
      </section>

      {/* User Interaction History */}
      <section className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Your Interaction History ({userHistory.length})
            </h2>
            <p className="text-xs text-slate-500">
              Stored strictly under anonymous ID {currentUser?.user_id}. Already-interacted items
              are excluded from new recommendations.
            </p>
          </div>
        </div>

        {userHistory.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 border border-dashed border-slate-300 p-8 text-center">
            <Heart className="w-7 h-7 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-600">
              No likes or ratings recorded yet for {currentUser?.user_id}.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Click the heart icon or rate a product to see live recommendation updates!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {userHistory.map((item) => (
              <button
                key={item.product_id}
                type="button"
                onClick={() => onViewDetails(item.product_id)}
                className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 hover:bg-blue-50/70 border border-slate-200/80 text-left transition cursor-pointer"
              >
                <img
                  src={getCategoryImage(item.category)}
                  alt={item.name}
                  className="w-14 h-14 rounded-xl object-cover shrink-0 bg-white"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 truncate">{item.name}</div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                    <span>{item.category}</span>
                    <span className="font-bold text-slate-700">{formatPrice(item.price)}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {item.liked && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                        <Heart className="w-2.5 h-2.5 fill-current" /> Liked
                      </span>
                    )}
                    {item.user_rating && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                        <Star className="w-2.5 h-2.5 fill-current" /> {item.user_rating}/5
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
