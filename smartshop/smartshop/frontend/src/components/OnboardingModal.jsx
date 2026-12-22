import React, { useState, useEffect } from 'react';
import {
  Laptop,
  Shirt,
  BookOpen,
  Dumbbell,
  Coffee,
  Watch,
  Sparkles,
  Armchair,
  Check,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ALL_CATEGORIES, CATEGORY_META } from '../utils/productVisuals';

const ICONS = {
  Electronics: Laptop,
  Fashion: Shirt,
  Books: BookOpen,
  Sports: Dumbbell,
  'Home Appliances': Coffee,
  Accessories: Watch,
  Beauty: Sparkles,
  Furniture: Armchair,
};

export default function OnboardingModal({
  open,
  userId,
  initialInterests = [],
  allowClose = false,
  onClose,
  onSave,
  saving = false,
}) {
  const [selected, setSelected] = useState(initialInterests.slice(0, 3));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setSelected(initialInterests.slice(0, 3));
      setError('');
    }
  }, [open, initialInterests]);

  if (!open) return null;

  const toggleCategory = (cat) => {
    setError('');
    setSelected((prev) => {
      if (prev.includes(cat)) {
        return prev.filter((item) => item !== cat);
      }
      if (prev.length >= 3) {
        setError('You can select exactly 3 favourite categories. Unselect one to swap.');
        return prev;
      }
      return [...prev, cat];
    });
  };

  const handleConfirm = () => {
    if (selected.length !== 3) {
      setError('Please select exactly 3 favourite product categories to continue.');
      return;
    }
    onSave(selected);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden">
        {/* Top gradient bar */}
        <div className="brand-gradient px-6 py-6 sm:px-8 text-white relative">
          {allowClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close onboarding"
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-xs font-semibold mb-3">
            <ShieldCheck className="w-3.5 h-3.5" />
            Anonymous ID: <span className="font-bold tracking-wide">{userId}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome to SmartShop!
          </h2>
          <p className="text-blue-50 text-sm sm:text-base mt-1.5 max-w-xl">
            Choose your three favourite product categories to get personalized recommendations.
          </p>
        </div>

        {/* Category Grid */}
        <div className="p-6 sm:p-8">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-semibold text-slate-700">
              Select exactly 3 categories
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                selected.length === 3
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  : 'bg-blue-50 text-blue-700 border border-blue-200'
              }`}
            >
              {selected.length} / 3 selected
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {ALL_CATEGORIES.map((category) => {
              const Icon = ICONS[category] || Sparkles;
              const isSelected = selected.includes(category);
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => toggleCategory(category)}
                  className={`relative p-3.5 rounded-2xl border-2 text-left transition cursor-pointer flex flex-col gap-2 ${
                    isSelected
                      ? 'border-blue-600 bg-gradient-to-br from-blue-50 to-purple-50 shadow-md shadow-blue-500/10'
                      : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute top-2.5 right-2.5 w-5 h-5 rounded-full brand-gradient text-white flex items-center justify-center">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                      isSelected
                        ? 'brand-gradient text-white'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 leading-tight">
                      {category}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">
                      {CATEGORY_META[category]?.description}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {error && (
            <p className="mt-4 text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-slate-100">
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              Your shopping preferences are stored using an anonymous ID.
            </p>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={selected.length !== 3 || saving}
              className={`px-6 py-2.5 rounded-xl text-sm font-bold text-white transition ${
                selected.length === 3 && !saving
                  ? 'brand-gradient shadow-md shadow-blue-500/25 hover:opacity-95 cursor-pointer'
                  : 'bg-slate-300 cursor-not-allowed'
              }`}
            >
              {saving ? 'Saving Preferences...' : 'Get My Recommendations'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
