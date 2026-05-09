const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const authMiddleware = require('../middleware/auth');
const { mapSnapshot } = require('../utils/common');
const { serverError } = require('../utils/http');
const { searchProducts, recommendProducts } = require('../utils/ai');

// GET /api/produits/fournisseur/:fournisseurId - Produits d'un fournisseur
router.get('/fournisseur/:fournisseurId', authMiddleware, async (req, res) => {
  try {
    const { fournisseurId } = req.params;

    const produitsSnapshot = await db.collection('produits')
      .where('fournisseurId', '==', fournisseurId)
      .where('actif', '==', true)
      .get();

    const produits = mapSnapshot(produitsSnapshot);

    res.json({ success: true, produits });
  } catch (error) {
    return serverError(res, error, 'GET /api/produits/fournisseur/:fournisseurId');
  }
});

// POST /api/produits/search - Recherche IA de produits
router.post('/search', authMiddleware, async (req, res) => {
  try {
    const { query, products, filters, sortBy } = req.body;

    const result = searchProducts({ query, products, filters, sortBy });
    return res.json({ success: true, ...result });
  } catch (error) {
    return serverError(res, error, 'POST /api/produits/search');
  }
});

// GET /api/produits/recommendations - Recommandations pour l'epicier connecte
router.get('/recommendations', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const [commandesSnapshot, produitsSnapshot] = await Promise.all([
      db.collection('commandes').where('epicierId', '==', userId).get(),
      db.collection('produits').where('actif', '==', true).get(),
    ]);

    const allProducts = mapSnapshot(produitsSnapshot);

    const history = [];
    commandesSnapshot.forEach((doc) => {
      const data = doc.data() || {};
      const items = data.produits || [];
      items.forEach((item) => {
        history.push({
          id: item.id || null,
          nom: item.nom,
          categorie: item.categorie,
          commandeId: doc.id,
        });
      });
    });

    const recommendations = recommendProducts({
      history,
      products: allProducts,
      limit: 5,
    });

    return res.json({
      success: true,
      recommendations,
    });
  } catch (error) {
    return serverError(res, error, 'GET /api/produits/recommendations');
  }
});

// GET /api/produits - Tous les produits
router.get('/', authMiddleware, async (req, res) => {
  try {
    const snapshot = await db.collection('produits').get();
    const produits = mapSnapshot(snapshot);

    res.json({ success: true, produits });
  } catch (error) {
    return serverError(res, error, 'GET /api/produits');
  }
});

module.exports = router;
