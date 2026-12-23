import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Sparkles,
  ShieldCheck,
  UserPlus,
  ChevronDown,
  Menu,
  X,
  SlidersHorizontal,
  BarChart3,
  Home,
  LayoutGrid,
  Heart,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'categories', label: 'Categories', icon: LayoutGrid },
  { id: 'recommendations', label: 'My Recommendations', icon: Heart },
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
];

export default function Navbar({
  activePage,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  currentUser,
  onOpenOnboarding,
  onCreateNewUser,
  onSwitchUser,
  availableUsers = [],
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSearchSubmit();
  };

  return (
    <header className="sticky top-0 z-40 glass-nav border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Logo */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex items-center gap-2.5 shrink-0 cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl brand-gradient flex items-center justify-center shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="flex flex-col text-left leading-none">
              <span className="text-lg font-extrabold tracking-tight brand-gradient-text">
                SmartShop
              </span>
              <span className="text-[10px] font-medium text-slate-500 tracking-wide">
                AI Recommendations
              </span>
            </div>
          </button>

          {/* Search Bar (Desktop) */}
          <form onSubmit={handleSubmit} className="hidden md:flex flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search laptops, shoes, books, skincare..."
                className="w-full pl-10 pr-9 py-2 text-sm rounded-full bg-slate-100/90 border border-slate-200/80 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchChange('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </form>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map(({ id, label }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onNavigate(id)}
                  className={`px-3.5 py-2 rounded-full text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Anonymous User Switcher */}
          <div className="flex items-center gap-2">
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-2.5 pr-2 py-1.5 rounded-full bg-white border border-slate-200 hover:border-purple-300 shadow-xs transition cursor-pointer"
                title="Anonymous session (no personal information stored)"
              >
                <span className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 text-purple-700 flex items-center justify-center">
                  <ShieldCheck className="w-3.5 h-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-800 tracking-tight hidden sm:inline">
                  {currentUser?.user_id || 'Loading...'}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-900/10 p-3 z-50">
                  <div className="px-2 pb-2.5 border-b border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Anonymous Session</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                        Private
                      </span>
                    </div>
                    <p className="text-sm font-extrabold text-slate-900 mt-0.5">
                      {currentUser?.user_id}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      {currentUser?.interaction_count || 0} interactions ·{' '}
                      {currentUser?.interests?.length || 0} interests selected
                    </p>
                  </div>

                  <div className="py-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenOnboarding();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition cursor-pointer"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      Edit 3 Favourite Categories
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        onCreateNewUser();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-purple-700 hover:bg-purple-50 transition cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      Start New Anonymous User (Cold-Start Demo)
                    </button>
                  </div>

                  {availableUsers.length > 0 && (
                    <div className="pt-2 border-t border-slate-100">
                      <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Switch Demo Profile
                      </p>
                      <div className="max-h-36 overflow-y-auto space-y-0.5">
                        {availableUsers.slice(0, 6).map((u) => (
                          <button
                            key={u.user_id}
                            type="button"
                            onClick={() => {
                              setUserMenuOpen(false);
                              onSwitchUser(u.user_id);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition cursor-pointer ${
                              currentUser?.user_id === u.user_id
                                ? 'bg-blue-50 text-blue-700 font-bold'
                                : 'text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            <span>{u.user_id}</span>
                            <span className="text-[11px] text-slate-400">
                              {u.rated_count}R · {u.liked_count}L
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile Hamburger */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Search + Menu */}
        <div className="md:hidden pb-3">
          <form onSubmit={handleSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search products..."
              className="w-full pl-10 pr-4 py-2 text-sm rounded-full bg-slate-100 border border-slate-200 focus:outline-none focus:bg-white focus:border-blue-500"
            />
          </form>
        </div>

        {menuOpen && (
          <nav className="lg:hidden pb-3 pt-1 border-t border-slate-100 grid grid-cols-2 gap-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onNavigate(id);
                    setMenuOpen(false);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-200'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
