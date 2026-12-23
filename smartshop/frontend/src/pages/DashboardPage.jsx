import React from 'react';
import {
  Package,
  Users,
  Activity,
  Award,
  ShieldCheck,
  Cpu,
  TrendingUp,
  Sparkles,
  UserPlus,
  Layers,
  Shuffle,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { getCategoryBadgeClass } from '../utils/productVisuals';

export default function DashboardPage({
  dashboard,
  currentUser,
  onToggleLike,
  onViewDetails,
  onCreateNewUser,
  onSwitchUser,
  onNavigate,
  loading = false,
}) {
  if (loading && !dashboard) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
        <div className="h-64 rounded-3xl bg-white border border-slate-200 animate-pulse" />
      </div>
    );
  }

  const stats = [
    {
      label: 'Total Products',
      value: dashboard?.total_products ?? 0,
      sub: 'Across 8 categories (8 new cold-start)',
      icon: Package,
      color: 'from-blue-600 to-indigo-600',
    },
    {
      label: 'Anonymous Users',
      value: dashboard?.total_users ?? 0,
      sub: 'Zero personal information stored',
      icon: Users,
      color: 'from-purple-600 to-violet-600',
    },
    {
      label: 'Total Interactions',
      value: dashboard?.total_interactions ?? 0,
      sub: `${dashboard?.total_ratings ?? 0} ratings · ${dashboard?.total_likes ?? 0} likes`,
      icon: Activity,
      color: 'from-indigo-600 to-blue-500',
    },
    {
      label: 'Most Popular Category',
      value: dashboard?.most_popular_category ?? '—',
      sub: 'Highest combined likes & ratings',
      icon: Award,
      color: 'from-fuchsia-600 to-purple-600',
    },
  ];

  const categoryRows = dashboard?.categories || [];
  const maxVolume = Math.max(1, ...categoryRows.map((c) => c.interaction_volume || 0));
  const algorithms = dashboard?.algorithms || [];
  const trending = dashboard?.trending_products || [];
  const personalized = dashboard?.personalized?.recommendations || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold mb-2">
            <Cpu className="w-3.5 h-3.5" />
            Live AI Analytics &amp; Transparency
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Recommendation Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time metrics, algorithm weights, explainability reasons, and hackathon demo tools.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          Your shopping preferences are stored using an anonymous ID.
        </div>
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, sub, icon: Icon, color }) => (
          <div
            key={label}
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-xs font-semibold text-slate-500">{label}</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-1 tracking-tight">
                {value}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{sub}</div>
            </div>
            <div
              className={`w-11 h-11 rounded-xl bg-gradient-to-br ${color} text-white flex items-center justify-center shrink-0 shadow-sm`}
            >
              <Icon className="w-5 h-5" />
            </div>
          </div>
        ))}
      </section>

      {/* Hackathon Live Demo Scenarios */}
      <section className="bg-gradient-to-br from-slate-900 via-blue-950 to-purple-950 rounded-3xl p-6 sm:p-8 text-white shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-purple-300">
              Live Demo Shortcuts
            </span>
            <h2 className="text-xl font-extrabold mt-0.5">
              Demonstrate All 4 Problem-Statement Solutions
            </h2>
          </div>
          <span className="text-xs text-blue-200 font-medium">
            Active ID: <strong className="text-white">{currentUser?.user_id}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <UserPlus className="w-4 h-4 text-sky-300" />
                1. Cold-Start User
              </div>
              <p className="text-xs text-blue-100/90 mt-1">
                Create a brand-new anonymous ID to launch the 3-category onboarding flow.
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateNewUser}
              className="w-full py-2 rounded-xl bg-white text-slate-900 text-xs font-bold hover:bg-blue-50 transition cursor-pointer"
            >
              Launch New User
            </button>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <Layers className="w-4 h-4 text-purple-300" />
                2. Limited Ratings
              </div>
              <p className="text-xs text-blue-100/90 mt-1">
                Compare adaptive Content/Popularity weights vs. full Hybrid on USER_1001.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onSwitchUser('USER_1001');
                onNavigate('recommendations');
              }}
              className="w-full py-2 rounded-xl bg-purple-500/80 hover:bg-purple-500 text-white text-xs font-bold transition cursor-pointer"
            >
              Inspect USER_1001
            </button>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <Shuffle className="w-4 h-4 text-emerald-300" />
                3. Product Diversity
              </div>
              <p className="text-xs text-blue-100/90 mt-1">
                See the max-2-per-category cap and live category distribution chips.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="w-full py-2 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold transition cursor-pointer"
            >
              View Diversity Cap
            </button>
          </div>

          <div className="rounded-2xl bg-white/10 border border-white/15 p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-bold">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                4. Privacy First
              </div>
              <p className="text-xs text-blue-100/90 mt-1">
                All ratings and likes use parameterized SQLite queries keyed by anonymous ID.
              </p>
            </div>
            <div className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-xs font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" /> No PII Collected
            </div>
          </div>
        </div>
      </section>

      {/* Category Interaction Volume + Algorithm Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Category Popularity Breakdown</h2>
            <p className="text-xs text-slate-500">
              Combined likes and ratings across all products in each category.
            </p>
          </div>
          <div className="space-y-3">
            {categoryRows.map((row) => {
              const pct = Math.max(4, Math.round((row.interaction_volume / maxVolume) * 100));
              return (
                <div key={row.category} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadgeClass(
                          row.category
                        )}`}
                      >
                        {row.category}
                      </span>
                      <span className="text-slate-400 text-[11px]">
                        {row.product_count} items · ★ {row.avg_rating.toFixed(2)}
                      </span>
                    </div>
                    <span className="font-bold text-slate-800">
                      {row.interaction_volume}{' '}
                      <span className="text-slate-400 font-normal">
                        ({row.total_likes}L / {row.total_ratings}R)
                      </span>
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full brand-gradient transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Algorithm Information */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Recommendation Algorithm Architecture
            </h2>
            <p className="text-xs text-slate-500">
              Initial hybrid formula: <strong>0.50 × Content + 0.40 × Collaborative + 0.10 × Popularity</strong>
            </p>
          </div>
          <div className="space-y-3">
            {algorithms.map((alg) => (
              <div
                key={alg.name}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900">{alg.name}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-[10px] font-bold">
                    {alg.weight}
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-purple-700">{alg.technique}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{alg.summary}</p>
                <div className="text-[10px] font-semibold text-slate-400">
                  Module: <code className="text-slate-600">{alg.module}</code> · Solves: {alg.solves}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Why Products Were Recommended (Personalized Preview) */}
      {personalized.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-purple-700 text-xs font-bold mb-1">
                <Sparkles className="w-3.5 h-3.5" /> Explainable Recommendations
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                Recommended For {currentUser?.user_id} (With Reasons)
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('recommendations')}
              className="text-xs font-bold text-blue-700 hover:text-purple-700 inline-flex items-center gap-1 cursor-pointer"
            >
              Full View <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {personalized.slice(0, 6).map((product) => (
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
        </section>
      )}

      {/* Trending Products */}
      <section className="space-y-4">
        <div className="inline-flex items-center gap-1.5 text-amber-700 text-xs font-bold">
          <TrendingUp className="w-3.5 h-3.5" /> Top Ranked by Popularity Algorithm
        </div>
        <h2 className="text-xl font-extrabold text-slate-900 -mt-3">Trending Products</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {trending.slice(0, 6).map((product) => (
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
    </div>
  );
}
