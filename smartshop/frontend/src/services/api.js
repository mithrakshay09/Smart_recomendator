const API_BASE = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err.detail === 'string') {
        message = err.detail;
      } else if (Array.isArray(err.detail) && err.detail[0]?.msg) {
        message = err.detail[0].msg;
      }
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
  getCategories: () => request('/categories'),
  createAnonymousUser: () => request('/users/anonymous', { method: 'POST' }),
  listUsers: () => request('/users'),
  getUser: (userId) => request(`/users/${encodeURIComponent(userId)}`),
  saveInterests: (userId, interests) =>
    request(`/users/${encodeURIComponent(userId)}/interests`, {
      method: 'PUT',
      body: JSON.stringify({ interests }),
    }),
  getProducts: ({ search = '', category = '', sort = 'popular', userId = '' } = {}) => {
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category && category !== 'All') params.set('category', category);
    if (sort) params.set('sort', sort);
    if (userId) params.set('user_id', userId);
    return request(`/products?${params.toString()}`);
  },
  getProductDetail: (productId, userId = '') => {
    const params = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return request(`/products/${encodeURIComponent(productId)}${params}`);
  },
  setLike: (userId, productId, liked) =>
    request('/interactions/like', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, product_id: productId, liked }),
    }),
  setRating: (userId, productId, rating) =>
    request('/interactions/rate', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, product_id: productId, rating }),
    }),
  getUserHistory: (userId) => request(`/interactions/${encodeURIComponent(userId)}`),
  getTrending: (limit = 8, userId = '') => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (userId) params.set('user_id', userId);
    return request(`/recommendations/trending?${params.toString()}`);
  },
  getRecommendations: (userId, { limit = 12, maxPerCategory = 2, algorithm = 'hybrid' } = {}) => {
    const params = new URLSearchParams({
      limit: String(limit),
      max_per_category: String(maxPerCategory),
      algorithm,
    });
    return request(`/recommendations/${encodeURIComponent(userId)}?${params.toString()}`);
  },
  getDashboard: (userId = '') => {
    const params = userId ? `?user_id=${encodeURIComponent(userId)}` : '';
    return request(`/dashboard${params}`);
  },
};
