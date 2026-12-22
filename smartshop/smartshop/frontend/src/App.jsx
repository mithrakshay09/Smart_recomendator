import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { api } from './services/api';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import OnboardingModal from './components/OnboardingModal';
import ProductDetailModal from './components/ProductDetailModal';
import HomePage from './pages/HomePage';
import CategoriesPage from './pages/CategoriesPage';
import RecommendationsPage from './pages/RecommendationsPage';
import DashboardPage from './pages/DashboardPage';

const USER_STORAGE_KEY = 'smartshop_anon_user_id';

export default function App() {
  const [activePage, setActivePage] = useState('home');
  const [currentUser, setCurrentUser] = useState(null);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [categories, setCategories] = useState([]);

  const [products, setProducts] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recommendations, setRecommendations] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [userHistory, setUserHistory] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState('popular');
  const [algorithm, setAlgorithm] = useState('hybrid');
  const [maxPerCategory, setMaxPerCategory] = useState(2);

  const [showOnboarding, setShowOnboarding] = useState(false);
  const [savingInterests, setSavingInterests] = useState(false);
  const [detailData, setDetailData] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingDashboard, setLoadingDashboard] = useState(false);

  const [toast, setToast] = useState(null);
  const [errorBanner, setErrorBanner] = useState('');

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type });
    window.clearTimeout(window.__smartshopToastTimer);
    window.__smartshopToastTimer = window.setTimeout(() => setToast(null), 3200);
  }, []);

  const refreshUsersList = useCallback(async () => {
    try {
      const res = await api.listUsers();
      setAvailableUsers(res.users || []);
    } catch {
      // Non-blocking
    }
  }, []);

  const loadProducts = useCallback(async (uid, search, category, sort) => {
    setLoadingProducts(true);
    try {
      const res = await api.getProducts({ search, category, sort, userId: uid });
      setProducts(res.products || []);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const loadTrending = useCallback(async (uid) => {
    try {
      const res = await api.getTrending(8, uid);
      setTrending(res.products || []);
    } catch {
      // Keep prior trending items
    }
  }, []);

  const loadRecommendations = useCallback(async (uid, alg, cap) => {
    if (!uid) return;
    setLoadingRecs(true);
    try {
      const res = await api.getRecommendations(uid, {
        limit: 12,
        maxPerCategory: cap,
        algorithm: alg,
      });
      setRecommendations(res);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingRecs(false);
    }
  }, []);

  const loadUserHistory = useCallback(async (uid) => {
    if (!uid) return;
    try {
      const res = await api.getUserHistory(uid);
      setUserHistory(res.interactions || []);
    } catch {
      setUserHistory([]);
    }
  }, []);

  const loadDashboard = useCallback(async (uid) => {
    setLoadingDashboard(true);
    try {
      const res = await api.getDashboard(uid);
      setDashboard(res);
    } catch (err) {
      setErrorBanner(err.message);
    } finally {
      setLoadingDashboard(false);
    }
  }, []);

  // Initialize anonymous session on mount
  useEffect(() => {
    let cancelled = false;

    async function bootstrap() {
      setLoadingInit(true);
      setErrorBanner('');
      try {
        const catRes = await api.getCategories();
        if (!cancelled) setCategories(catRes.categories || []);

        const storedId = window.localStorage.getItem(USER_STORAGE_KEY);
        let userObj = null;

        if (storedId) {
          try {
            userObj = await api.getUser(storedId);
          } catch {
            userObj = null;
          }
        }

        if (!userObj) {
          userObj = await api.createAnonymousUser();
          window.localStorage.setItem(USER_STORAGE_KEY, userObj.user_id);
        }

        if (cancelled) return;
        setCurrentUser(userObj);
        if (!userObj.interests || userObj.interests.length !== 3) {
          setShowOnboarding(true);
        }

        await refreshUsersList();
      } catch (err) {
        if (!cancelled) {
          setErrorBanner(
            `Unable to connect to SmartShop backend API (${err.message}). Make sure the FastAPI server is running on port 8000.`
          );
        }
      } finally {
        if (!cancelled) setLoadingInit(false);
      }
    }

    bootstrap();
    return () => {
      cancelled = true;
    };
  }, [refreshUsersList]);

  // Reload products whenever search/category/sort/user changes
  useEffect(() => {
    if (!currentUser?.user_id) return;
    const timer = window.setTimeout(() => {
      loadProducts(currentUser.user_id, searchQuery, selectedCategory, sortBy);
    }, 150);
    return () => window.clearTimeout(timer);
  }, [currentUser?.user_id, searchQuery, selectedCategory, sortBy, loadProducts]);

  // Reload trending, history, dashboard when user switches
  useEffect(() => {
    if (!currentUser?.user_id) return;
    loadTrending(currentUser.user_id);
    loadUserHistory(currentUser.user_id);
    loadDashboard(currentUser.user_id);
  }, [currentUser?.user_id, loadTrending, loadUserHistory, loadDashboard]);

  // Reload recommendations when user, algorithm, or diversity cap changes
  useEffect(() => {
    if (!currentUser?.user_id) return;
    loadRecommendations(currentUser.user_id, algorithm, maxPerCategory);
  }, [currentUser?.user_id, algorithm, maxPerCategory, loadRecommendations]);

  const refreshAllUserSignals = useCallback(
    async (uid) => {
      const updatedUser = await api.getUser(uid);
      setCurrentUser(updatedUser);
      await Promise.all([
        loadProducts(uid, searchQuery, selectedCategory, sortBy),
        loadTrending(uid),
        loadRecommendations(uid, algorithm, maxPerCategory),
        loadUserHistory(uid),
        loadDashboard(uid),
        refreshUsersList(),
      ]);
    },
    [
      searchQuery,
      selectedCategory,
      sortBy,
      algorithm,
      maxPerCategory,
      loadProducts,
      loadTrending,
      loadRecommendations,
      loadUserHistory,
      loadDashboard,
      refreshUsersList,
    ]
  );

  const handleSaveInterests = async (interests) => {
    if (!currentUser?.user_id) return;
    setSavingInterests(true);
    try {
      const updated = await api.saveInterests(currentUser.user_id, interests);
      setCurrentUser(updated);
      setShowOnboarding(false);
      notify(`Saved your 3 interests (${interests.join(', ')})! Recommendations updated.`);
      await Promise.all([
        loadRecommendations(updated.user_id, algorithm, maxPerCategory),
        loadDashboard(updated.user_id),
        refreshUsersList(),
      ]);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setSavingInterests(false);
    }
  };

  const handleCreateNewUser = async () => {
    try {
      const newUser = await api.createAnonymousUser();
      window.localStorage.setItem(USER_STORAGE_KEY, newUser.user_id);
      setCurrentUser(newUser);
      setDetailData(null);
      setShowOnboarding(true);
      await refreshUsersList();
      notify(`Created new anonymous session: ${newUser.user_id}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleSwitchUser = async (uid) => {
    try {
      const userObj = await api.getUser(uid);
      window.localStorage.setItem(USER_STORAGE_KEY, userObj.user_id);
      setCurrentUser(userObj);
      setDetailData(null);
      setShowOnboarding(!userObj.interests || userObj.interests.length !== 3);
      notify(`Switched to anonymous profile ${userObj.user_id}`);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleToggleLike = async (product) => {
    if (!currentUser?.user_id) return;
    const nextLiked = !product.liked;
    try {
      const res = await api.setLike(currentUser.user_id, product.product_id, nextLiked);
      // Instant modal sync if open
      if (detailData?.product?.product_id === product.product_id) {
        setDetailData((prev) =>
          prev
            ? {
                ...prev,
                product: {
                  ...prev.product,
                  liked: res.liked,
                  like_count: res.like_count,
                },
              }
            : prev
        );
      }
      notify(
        nextLiked
          ? `Liked ${product.name}! Refreshing recommendations...`
          : `Removed like from ${product.name}.`
      );
      await refreshAllUserSignals(currentUser.user_id);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleRateProduct = async (productId, rating) => {
    if (!currentUser?.user_id) return;
    try {
      const res = await api.setRating(currentUser.user_id, productId, rating);
      if (detailData?.product?.product_id === productId) {
        setDetailData((prev) =>
          prev
            ? {
                ...prev,
                product: {
                  ...prev.product,
                  user_rating: res.rating,
                  avg_rating: res.avg_rating,
                  rating_count: res.rating_count,
                },
              }
            : prev
        );
      }
      notify(`Rated ${rating}/5 stars! Updating hybrid recommendations...`);
      await refreshAllUserSignals(currentUser.user_id);
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const handleViewDetails = async (productId) => {
    setLoadingDetail(true);
    setDetailData(null);
    try {
      const detail = await api.getProductDetail(productId, currentUser?.user_id || '');
      setDetailData(detail);
    } catch (err) {
      notify(err.message, 'error');
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleNavigate = (page) => {
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSubmit = () => {
    if (activePage !== 'home' && activePage !== 'categories') {
      setActivePage('categories');
    }
    const el = document.getElementById('catalog');
    if (activePage === 'home' && el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f8faff]">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        currentUser={currentUser}
        onOpenOnboarding={() => setShowOnboarding(true)}
        onCreateNewUser={handleCreateNewUser}
        onSwitchUser={handleSwitchUser}
        availableUsers={availableUsers}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {errorBanner && (
          <div className="mb-6 flex items-start gap-3 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
            <div className="flex-1 font-medium">{errorBanner}</div>
            <button
              type="button"
              onClick={() => setErrorBanner('')}
              className="text-rose-500 hover:text-rose-700 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {loadingInit ? (
          <div className="py-24 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full border-4 border-blue-200 border-t-blue-600 animate-spin" />
            <p className="text-sm font-semibold text-slate-600">
              Starting your private SmartShop anonymous session...
            </p>
          </div>
        ) : activePage === 'home' ? (
          <HomePage
            currentUser={currentUser}
            categories={categories}
            trending={trending}
            recommendations={recommendations}
            products={products}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            onToggleLike={handleToggleLike}
            onViewDetails={handleViewDetails}
            onNavigate={handleNavigate}
            onOpenOnboarding={() => setShowOnboarding(true)}
            loadingProducts={loadingProducts}
          />
        ) : activePage === 'categories' ? (
          <CategoriesPage
            categories={categories}
            products={products}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            currentUser={currentUser}
            onToggleLike={handleToggleLike}
            onViewDetails={handleViewDetails}
            loadingProducts={loadingProducts}
          />
        ) : activePage === 'recommendations' ? (
          <RecommendationsPage
            currentUser={currentUser}
            recommendations={recommendations}
            algorithm={algorithm}
            onAlgorithmChange={setAlgorithm}
            maxPerCategory={maxPerCategory}
            onMaxPerCategoryChange={setMaxPerCategory}
            userHistory={userHistory}
            onToggleLike={handleToggleLike}
            onViewDetails={handleViewDetails}
            onOpenOnboarding={() => setShowOnboarding(true)}
            onRefresh={() =>
              currentUser?.user_id &&
              loadRecommendations(currentUser.user_id, algorithm, maxPerCategory)
            }
            loading={loadingRecs}
          />
        ) : (
          <DashboardPage
            dashboard={dashboard}
            currentUser={currentUser}
            onToggleLike={handleToggleLike}
            onViewDetails={handleViewDetails}
            onCreateNewUser={handleCreateNewUser}
            onSwitchUser={handleSwitchUser}
            onNavigate={handleNavigate}
            loading={loadingDashboard}
          />
        )}
      </main>

      <Footer onNavigate={handleNavigate} currentUser={currentUser} />

      {/* Cold-Start Onboarding Modal */}
      <OnboardingModal
        open={showOnboarding && !!currentUser}
        userId={currentUser?.user_id || ''}
        initialInterests={currentUser?.interests || []}
        allowClose={currentUser?.interests?.length === 3}
        onClose={() => setShowOnboarding(false)}
        onSave={handleSaveInterests}
        saving={savingInterests}
      />

      {/* Product Detail + TF-IDF Similar Items Modal */}
      <ProductDetailModal
        detail={detailData}
        loading={loadingDetail}
        onClose={() => {
          setDetailData(null);
          setLoadingDetail(false);
        }}
        onToggleLike={handleToggleLike}
        onRateProduct={handleRateProduct}
        onOpenSimilar={handleViewDetails}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm">
          <div
            className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold ${
              toast.type === 'error'
                ? 'bg-rose-600 text-white border-rose-500'
                : 'bg-slate-900 text-white border-slate-700'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-200" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            )}
            <span>{toast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
}
