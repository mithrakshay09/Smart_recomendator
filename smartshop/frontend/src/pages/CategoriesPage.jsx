import React from 'react';
import { Search, ArrowUpDown, LayoutGrid, X, Sparkles } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { ALL_CATEGORIES, CATEGORY_META, getCategoryImage } from '../utils/productVisuals';

export default function CategoriesPage({
  categories = [],
  products = [],
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  currentUser,
  onToggleLike,
  onViewDetails,
  loadingProducts = false,
}) {
  const catCounts = Object.fromEntries(categories.map((c) => [c.name, c.count]));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold mb-2">
              <LayoutGrid className="w-3.5 h-3.5" />
              Complete Product Catalog
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Browse Categories
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Explore all 8 categories, filter by keyword, and sort by price, rating, or newest
              cold-start arrivals.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3.5 py-2 rounded-2xl bg-slate-100 text-slate-700 text-xs font-bold">
              {products.length} {products.length === 1 ? 'Product' : 'Products'} Shown
            </span>
          </div>
        </div>

        {/* Visual Category Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          {ALL_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            const isFav = currentUser?.interests?.includes(cat);
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(isSelected ? 'All' : cat)}
                className={`relative rounded-2xl overflow-hidden text-left border-2 transition cursor-pointer group ${
                  isSelected
                    ? 'border-blue-600 shadow-lg shadow-blue-500/15'
                    : 'border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="relative h-24 sm:h-28">
                  <img
                    src={getCategoryImage(cat)}
                    alt={cat}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${
                      isSelected
                        ? 'from-blue-950/90 via-blue-900/50 to-transparent'
                        : 'from-slate-950/80 via-slate-900/30 to-transparent'
                    }`}
                  />
                  {isFav && (
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-purple-600/95 text-white text-[9px] font-bold inline-flex items-center gap-1">
                      <Sparkles className="w-2.5 h-2.5" /> Favourite
                    </span>
                  )}
                  <div className="absolute bottom-2.5 left-3 right-3 text-white">
                    <div className="text-xs sm:text-sm font-extrabold leading-tight">{cat}</div>
                    <div className="text-[10px] text-slate-200 font-medium truncate">
                      {catCounts[cat] || 0} items · {CATEGORY_META[cat]?.description}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter by product name, feature, or description..."
            className="w-full pl-10 pr-9 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear filter"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(selectedCategory !== 'All' || searchQuery) && (
            <button
              type="button"
              onClick={() => {
                onSelectCategory('All');
                onSearchChange('');
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold hover:bg-rose-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
          <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <label htmlFor="cat-sort" className="sr-only">
              Sort products
            </label>
            <select
              id="cat-sort"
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

      {/* Product Grid */}
      {loadingProducts ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-slate-200 h-80 animate-pulse p-4">
              <div className="h-44 bg-slate-200/70 rounded-xl mb-4" />
              <div className="h-3 w-20 bg-slate-200/70 rounded mb-2" />
              <div className="h-4 w-full bg-slate-200/70 rounded" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Search className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-800">No matching products</h3>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing the search query or selecting a different category.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {products.map((product) => (
            <ProductCard
              key={product.product_id}
              product={product}
              onToggleLike={onToggleLike}
              onViewDetails={onViewDetails}
            />
          ))}
        </div>
      )}
    </div>
  );
}
