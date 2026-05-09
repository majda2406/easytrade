const tokenize = (text) =>
  `${text || ''}`
    .toLowerCase()
    .replace(/[^a-z0-9\s]/gi, ' ')
    .split(/\s+/)
    .filter(Boolean);

const toFloat = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const similarity = (a, b) => {
  const x = `${a || ''}`.toLowerCase();
  const y = `${b || ''}`.toLowerCase();
  if (!x || !y) return 0;
  if (x === y) return 1;

  const dp = Array.from({ length: x.length + 1 }, () => Array(y.length + 1).fill(0));
  for (let i = 0; i <= x.length; i += 1) dp[i][0] = i;
  for (let j = 0; j <= y.length; j += 1) dp[0][j] = j;

  for (let i = 1; i <= x.length; i += 1) {
    for (let j = 1; j <= y.length; j += 1) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  const dist = dp[x.length][y.length];
  const maxLen = Math.max(x.length, y.length);
  return maxLen ? 1 - dist / maxLen : 0;
};

const correctTypos = (query, vocabulary) => {
  const words = tokenize(query);
  const corrected = words.map((word) => {
    let best = word;
    let bestScore = 0;

    vocabulary.forEach((token) => {
      const score = similarity(word, token);
      if (score > bestScore && score >= 0.72) {
        bestScore = score;
        best = token;
      }
    });

    return best;
  });

  return corrected.join(' ');
};

const applyProductFilters = (products, filters = {}) => {
  const category = `${filters.category || ''}`.trim().toLowerCase();
  const minPrice = filters.minPrice !== undefined ? toFloat(filters.minPrice, null) : null;
  const maxPrice = filters.maxPrice !== undefined ? toFloat(filters.maxPrice, null) : null;

  return products.filter((p) => {
    if (category && category !== 'tous') {
      const pCat = `${p.categorie || ''}`.trim().toLowerCase();
      if (pCat !== category) return false;
    }

    const price = toFloat(p.prix, 0);
    if (minPrice !== null && price < minPrice) return false;
    if (maxPrice !== null && maxPrice > 0 && price > maxPrice) return false;

    return true;
  });
};

const sortProducts = (products, sortBy = 'relevance') => {
  const out = [...products];
  if (sortBy === 'prix') {
    out.sort((a, b) => toFloat(a.prix) - toFloat(b.prix));
  } else if (sortBy === 'popularite') {
    out.sort((a, b) => toFloat(b.nombreCommandes) - toFloat(a.nombreCommandes));
  } else if (sortBy === 'nom') {
    out.sort((a, b) => `${a.nom || ''}`.localeCompare(`${b.nom || ''}`));
  } else {
    out.sort((a, b) => toFloat(b._relevanceScore) - toFloat(a._relevanceScore));
  }
  return out;
};

// Recherche intelligente simple: mots-clés + correction d'erreurs + pertinence.
const searchProducts = ({ query, products = [], filters = {}, sortBy = 'relevance' }) => {
  const normalizedQuery = `${query || ''}`.trim();
  if (!normalizedQuery) {
    const filtered = applyProductFilters(products, filters);
    return { filteredProducts: sortProducts(filtered, sortBy), correctedQuery: '' };
  }

  const vocabulary = new Set();
  products.forEach((p) => {
    tokenize(p.nom).forEach((t) => vocabulary.add(t));
    tokenize(p.description).forEach((t) => vocabulary.add(t));
    tokenize(p.categorie).forEach((t) => vocabulary.add(t));
  });

  const correctedQuery = correctTypos(normalizedQuery, vocabulary);
  const terms = tokenize(correctedQuery);

  const scored = products
    .map((product) => {
      const text = `${product.nom || ''} ${product.description || ''} ${product.categorie || ''}`.toLowerCase();
      const nom = `${product.nom || ''}`.toLowerCase();
      const cat = `${product.categorie || ''}`.toLowerCase();

      let score = 0;
      terms.forEach((term) => {
        if (nom.includes(term)) score += 3;
        else if (cat.includes(term)) score += 2.5;
        else if (text.includes(term)) score += 2;
        else {
          tokenize(text).forEach((word) => {
            const sim = similarity(term, word);
            if (sim > 0.72) score += sim;
          });
        }
      });

      score += toFloat(product.nombreCommandes) * 0.02;
      return score > 0 ? { ...product, _relevanceScore: Number(score.toFixed(4)) } : null;
    })
    .filter(Boolean);

  const filtered = applyProductFilters(scored, filters);
  return {
    filteredProducts: sortProducts(filtered, sortBy),
    correctedQuery,
  };
};

const pairKey = (a, b) => (a < b ? `${a}::${b}` : `${b}::${a}`);

const recommendProducts = ({ history = [], products = [], limit = 5 }) => {
  if (!history.length) {
    return [...products]
      .sort((a, b) => toFloat(b.nombreCommandes) - toFloat(a.nombreCommandes))
      .slice(0, limit);
  }

  const orderedIds = new Set(history.map((h) => h.id).filter(Boolean));
  const categoryCount = new Map();
  history.forEach((h) => {
    if (!h.categorie) return;
    categoryCount.set(h.categorie, (categoryCount.get(h.categorie) || 0) + 1);
  });

  const topCategories = [...categoryCount.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([c]) => c);

  const byOrder = new Map();
  history.forEach((h) => {
    if (!h.commandeId || !h.id) return;
    if (!byOrder.has(h.commandeId)) byOrder.set(h.commandeId, new Set());
    byOrder.get(h.commandeId).add(h.id);
  });

  const pairCounts = new Map();
  byOrder.forEach((set) => {
    const ids = [...set];
    for (let i = 0; i < ids.length; i += 1) {
      for (let j = i + 1; j < ids.length; j += 1) {
        const key = pairKey(ids[i], ids[j]);
        pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
      }
    }
  });

  const complementaryBoost = new Map();
  pairCounts.forEach((count, key) => {
    const [a, b] = key.split('::');
    if (orderedIds.has(a) && !orderedIds.has(b)) {
      complementaryBoost.set(b, (complementaryBoost.get(b) || 0) + count);
    }
    if (orderedIds.has(b) && !orderedIds.has(a)) {
      complementaryBoost.set(a, (complementaryBoost.get(a) || 0) + count);
    }
  });

  return products
    .filter((p) => !orderedIds.has(p.id))
    .map((p) => {
      let score = 0;
      if (topCategories.includes(p.categorie)) score += 3;
      score += toFloat(p.nombreCommandes) * 0.08;
      score += (complementaryBoost.get(p.id) || 0) * 1.5;
      return { product: p, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.product);
};

const recommendFormations = ({ activity = {}, formations = [], limit = 3 }) => {
  const commandes = toFloat(activity.nombreCommandes, 0);
  const completed = new Set(activity.formationsTerminees || []);
  const focusCategories = new Set(activity.focusCategories || []);

  return formations
    .filter((f) => !completed.has(f.id))
    .map((f) => {
      let score = 0;
      if (commandes < 5 && f.categorie === 'Gestion du client') score += 3;
      if (commandes >= 5 && f.categorie === 'Techniques de vente') score += 3;
      if (focusCategories.has(f.categorie)) score += 2;
      score += toFloat(f.points) * 0.01;
      return { formation: f, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.formation);
};

module.exports = {
  searchProducts,
  recommendProducts,
  recommendFormations,
};
