import React from 'react';
import {
  Sparkles,
  TrendingUp,
  Flame,
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  Shuffle,
  Search,
  ArrowUpDown,
  X,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { ALL_CATEGORIES } from '../utils/productVisuals';

export default function HomePage({
  currentUser,
  categories = [],
  trending = [],
  recommendations = null,
  products = [],
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  onToggleLike,
  onViewDetails,
  onNavigate,
  onOpenOnboarding,
  loadingProducts = false,
}) {
  const recItems = recommendations?.recommendations || [];
  const catCounts = Object.fromEntries(categories.map((c) => [c.name, c.count]));
  const popularSlice = searchQuery || selectedCategory !== 'All' ? products : products.slice(0, 12);

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative rounded-3xl overflow-hidden shadow-xl shadow-blue-900/10 border border-slate-200/70">
        <img
          src="/images/hero-smartshop.jpg"
          alt="SmartShop curated products showcase"
          className="w-full h-[380px] sm:h-[430px] object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-blue-950/75 to-purple-900/45" />

        <div className="absolute inset-0 flex items-center">
          <div className="px-6 sm:px-10 lg:px-14 max-w-2xl space-y-5 text-white">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-purple-200" />
              <span>AI-Powered Hybrid Recommendations</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Discover Products You&apos;ll Love
            </h1>

            <p className="text-base sm:text-lg text-blue-100 font-medium max-w-xl">
              Smart recommendations. Better shopping. Personalized for you.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('recommendations')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl brand-gradient text-white text-sm font-bold shadow-lg shadow-blue-600/30 hover:opacity-95 active:scale-[0.98] transition cursor-pointer"
              >
                Explore My Recommendations
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 text-white text-sm font-bold transition cursor-pointer"
              >
                Browse Categories
              </button>
            </div>

            {/* Privacy & Anonymous User Strip */}
            <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px] text-blue-100/95">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/30 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                Your shopping preferences are stored using an anonymous ID.
              </span>
              {currentUser?.user_id && (
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 font-semibold transition cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  {currentUser.user_id} · Edit 3 Interests
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Active User Interest Pills + Quick Category Filter */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Shop by Category</h2>
            <p className="text-xs text-slate-500">
              {currentUser?.interests?.length === 3
                ? `Your selected favourites: ${currentUser.interests.join(', ')}`
                : 'Select a category to filter products instantly'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="text-xs font-bold text-blue-700 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Change my 3 interests
          </button>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => onSelectCategory('All')}
            className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
              selectedCategory === 'All'
                ? 'brand-gradient text-white border-transparent shadow-sm shadow-blue-500/20'
                : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
            }`}
          >
            All Categories
          </button>
          {ALL_CATEGORIES.map((cat) => {
            const isActive = selectedCategory === cat;
            const isFav = currentUser?.interests?.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'brand-gradient text-white border-transparent shadow-sm shadow-blue-500/20'
                    : isFav
                    ? 'bg-purple-50 text-purple-700 border-purple-200 hover:border-purple-400'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {isFav && !isActive && <Sparkles className="w-3 h-3" />}
                <span>{cat}</span>
                {catCounts[cat] ? (
                  <span
                    className={`text-[10px] ${
                      isActive ? 'text-blue-100' : 'text-slate-400'
                    }`}
                  >
                    ({catCounts[cat]})
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Recommended For You Section */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-50 border border-purple-200/80 text-purple-700 text-[11px] font-bold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              {recommendations?.mode || 'Personalized Hybrid Engine'}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Recommended For You
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Balanced across categories (max {recommendations?.diversity_max_per_category || 2} per
              category) for anonymous shopper{' '}
              <span className="font-semibold text-slate-700">{currentUser?.user_id}</span>.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold border border-blue-200/70">
              <Shuffle className="w-3.5 h-3.5" />
              Diversity Active
            </span>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-400 text-xs font-bold text-slate-800 transition cursor-pointer"
            >
              View Algorithm Details
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {recItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <Sparkles className="w-8 h-8 text-blue-500 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              Select your 3 favourite categories to unlock personalized recommendations.
            </p>
            <button
              type="button"
              onClick={onOpenOnboarding}
              className="mt-4 px-5 py-2.5 rounded-xl brand-gradient text-white text-xs font-bold cursor-pointer"
            >
              Choose 3 Interests
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {recItems.slice(0, 8).map((product) => (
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

      {/* Trending Products Section */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-700 text-[11px] font-bold mb-2">
              <TrendingUp className="w-3.5 h-3.5" />
              Popularity-Based Algorithm
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Trending Products
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Ranked using normalized likes, Bayesian-weighted ratings, and rating volume.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-xs font-bold text-blue-700 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer self-start sm:self-auto"
          >
            Open Analytics Dashboard
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {trending.slice(0, 4).map((product) => (
            <ProductCard
              key={product.product_id}
              product={product}
              onToggleLike={onToggleLike}
              onViewDetails={onViewDetails}
              showReason
            />
          ))}
        </div>
      </section>

      {/* Popular Products / Interactive Catalog Section */}
      <section id="catalog" className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200/80 text-blue-700 text-[11px] font-bold mb-2">
              <Flame className="w-3.5 h-3.5" />
              {selectedCategory === 'All' ? 'All 8 Categories' : selectedCategory}
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Popular Products
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              {searchQuery
                ? `Showing ${products.length} matches for "${searchQuery}"`
                : `Showing ${popularSlice.length} of ${products.length} products`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {(searchQuery || selectedCategory !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onSelectCategory('All');
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Clear Filters
              </button>
            )}
            <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 shadow-xs">
              <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
              <label htmlFor="home-sort" className="sr-only">
                Sort products
              </label>
              <select
                id="home-sort"
                value={sortBy}
                onChange={(e) => onSortChange(e.target.value)}
                className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="popular">Sort: Most Popular</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Highest Rated</option>
                <option value="newest">Newest Arrivals</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="bg-white rounded-2xl border border-slate-200 h-80 animate-pulse p-4">
                <div className="h-44 rounded-xl bg-slate-200/70 mb-4" />
                <div className="h-3 w-20 bg-slate-200/70 rounded mb-2" />
                <div className="h-4 w-full bg-slate-200/70 rounded mb-2" />
                <div className="h-4 w-2/3 bg-slate-200/70 rounded" />
              </div>
            ))}
          </div>
        ) : popularSlice.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">No products found</h3>
            <p className="text-xs text-slate-500 mt-1">
              Try a different keyword or switch back to All Categories.
            </p>
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                onSelectCategory('All');
              }}
              className="mt-4 px-5 py-2 rounded-xl brand-gradient text-white text-xs font-bold cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {popularSlice.map((product) => (
              <ProductCard
                key={product.product_id}
                product={product}
                onToggleLike={onToggleLike}
                onViewDetails={onViewDetails}
              />
            ))}
          </div>
        )}

        {!searchQuery && selectedCategory === 'All' && products.length > 12 && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border-2 border-blue-200 hover:border-blue-500 text-blue-700 text-sm font-bold shadow-xs transition cursor-pointer"
            >
              Browse All {products.length} Products
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
