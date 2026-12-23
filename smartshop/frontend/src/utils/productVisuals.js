export const ALL_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Books',
  'Sports',
  'Home Appliances',
  'Accessories',
  'Beauty',
  'Furniture',
];

export const CATEGORY_META = {
  Electronics: {
    image: '/images/cat-electronics.jpg',
    badge: 'bg-blue-50 text-blue-700 border-blue-200/80',
    accent: 'from-blue-600 to-indigo-600',
    softBg: 'from-blue-50/90 to-indigo-50/70',
    description: 'Laptops, audio, wearables & smart gear',
  },
  Fashion: {
    image: '/images/cat-fashion.svg',
    badge: 'bg-purple-50 text-purple-700 border-purple-200/80',
    accent: 'from-purple-600 to-pink-500',
    softBg: 'from-purple-50/90 to-pink-50/70',
    description: 'Everyday style, footwear & outerwear',
  },
  Books: {
    image: '/images/cat-books.jpg',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    accent: 'from-indigo-600 to-blue-500',
    softBg: 'from-indigo-50/90 to-sky-50/70',
    description: 'Tech guides, fiction & productivity',
  },
  Sports: {
    image: '/images/cat-sports.jpg',
    badge: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
    accent: 'from-cyan-600 to-blue-600',
    softBg: 'from-cyan-50/90 to-blue-50/70',
    description: 'Fitness, training & outdoor essentials',
  },
  'Home Appliances': {
    image: '/images/cat-home-appliances.svg',
    badge: 'bg-sky-50 text-sky-700 border-sky-200/80',
    accent: 'from-sky-600 to-indigo-600',
    softBg: 'from-sky-50/90 to-indigo-50/70',
    description: 'Smart kitchen & everyday home helpers',
  },
  Accessories: {
    image: '/images/cat-accessories.jpg',
    badge: 'bg-violet-50 text-violet-700 border-violet-200/80',
    accent: 'from-violet-600 to-purple-600',
    softBg: 'from-violet-50/90 to-purple-50/70',
    description: 'Bags, watches, tech pouches & travel',
  },
  Beauty: {
    image: '/images/cat-beauty.jpg',
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/80',
    accent: 'from-fuchsia-600 to-purple-600',
    softBg: 'from-fuchsia-50/90 to-pink-50/70',
    description: 'Skincare, haircare & personal glow',
  },
  Furniture: {
    image: '/images/cat-furniture.jpg',
    badge: 'bg-slate-100 text-slate-700 border-slate-200/80',
    accent: 'from-slate-700 to-blue-700',
    softBg: 'from-slate-100/90 to-blue-50/70',
    description: 'Study desks, chairs, lighting & storage',
  },
};

export function getCategoryImage(category) {
  return CATEGORY_META[category]?.image || '/images/cat-electronics.jpg';
}

export function getCategoryBadgeClass(category) {
  return CATEGORY_META[category]?.badge || 'bg-slate-100 text-slate-700 border-slate-200';
}

export function getCategorySoftBg(category) {
  return CATEGORY_META[category]?.softBg || 'from-slate-50 to-blue-50';
}

// Gentle deterministic focal crop per product ID so items in the same category look subtly distinct
export function getImagePosition(productId = 'P001') {
  const num = parseInt(String(productId).replace(/\D/g, ''), 10) || 1;
  const positions = [
    '50% 50%',
    '42% 46%',
    '58% 48%',
    '48% 40%',
    '52% 58%',
    '44% 55%',
    '56% 42%',
  ];
  return positions[num % positions.length];
}

export function formatPrice(price) {
  return `$${Number(price || 0).toFixed(2)}`;
}
