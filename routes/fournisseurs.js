const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const authMiddleware = require('../middleware/auth');
const { mapSnapshot } = require('../utils/common');
const { serverError } = require('../utils/http');

// GET /api/fournisseurs - Liste des fournisseurs
router.get('/', authMiddleware, async (req, res) => {
  try {
    const fournisseursSnapshot = await db.collection('fournisseurs')
      .where('actif', '==', true)
      .get();

    const fournisseurs = mapSnapshot(fournisseursSnapshot);
    const produitsSnapshot = await db.collection('produits').where('actif', '==', true).get();

    // Comptage simple par fournisseur pour éviter les requêtes en boucle.
    const productCountByFournisseur = new Map();
    produitsSnapshot.forEach((doc) => {
      const fournisseurId = doc.data()?.fournisseurId;
      if (!fournisseurId) return;
      productCountByFournisseur.set(
        fournisseurId,
        (productCountByFournisseur.get(fournisseurId) || 0) + 1
      );
    });

    const enriched = fournisseurs.map((fournisseur) => ({
      ...fournisseur,
      nombreProduits: productCountByFournisseur.get(fournisseur.id) || 0,
    }));

    res.json({ success: true, fournisseurs: enriched });
  } catch (error) {
    return serverError(res, error, 'GET /api/fournisseurs');
  }
});

module.exports = router;
