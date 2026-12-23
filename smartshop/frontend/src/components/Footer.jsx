import React from 'react';
import { Sparkles, ShieldCheck, Cpu, Database, Lock, Layers } from 'lucide-react';

export default function Footer({ onNavigate, currentUser }) {
  return (
    <footer className="mt-16 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center shadow-sm">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="text-lg font-extrabold brand-gradient-text leading-none">
                  SmartShop
                </div>
                <div className="text-[11px] text-slate-500 font-medium">
                  AI-Based Product Recommendation System
                </div>
              </div>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed max-w-sm">
              Discover products tailored to your interests using Hybrid Filtering, TF-IDF Content
              Similarity, User-Based Collaborative Filtering, Popularity Ranking, and Diversity
              Re-Ranking.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              Your shopping preferences are stored using an anonymous ID.
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Explore SmartShop
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              {[
                { id: 'home', label: 'Home & Discover' },
                { id: 'categories', label: 'Browse All Categories' },
                { id: 'recommendations', label: 'My Personalized Recommendations' },
                { id: 'dashboard', label: 'AI Recommendation Dashboard' },
              ].map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.id)}
                    className="hover:text-blue-700 font-medium transition cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Tech Stack & Privacy */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Built With
            </h4>
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { icon: Layers, label: 'React + Tailwind' },
                { icon: Cpu, label: 'FastAPI + Scikit-learn' },
                { icon: Database, label: 'SQLite Database' },
                { icon: Lock, label: 'Anonymous IDs' },
              ].map(({ icon: Icon, label }) => (
                <span
                  key={label}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  <Icon className="w-3.5 h-3.5 text-blue-600" />
                  {label}
                </span>
              ))}
            </div>
            {currentUser?.user_id && (
              <p className="text-xs text-slate-500">
                Active anonymous session:{' '}
                <span className="font-bold text-slate-800">{currentUser.user_id}</span> (no name,
                email, or personal data collected).
              </p>
            )}
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <span>© 2026 SmartShop Hackathon Prototype · First-Year B.Tech AI Showcase</span>
          <span>112 Products · 8 Categories · 4 Recommendation Algorithms</span>
        </div>
      </div>
    </footer>
  );
}
