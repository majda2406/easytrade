const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const authMiddleware = require('../middleware/auth');
const { mapSnapshot, nowISO, sortByDateDesc } = require('../utils/common');
const { serverError } = require('../utils/http');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const epicierDoc = await db.collection('epiciers').doc(userId).get();
    const totalPoints = epicierDoc.data()?.points || 0;

    const historiqueSnapshot = await db.collection('historiquePoints')
      .where('epicierId', '==', userId)
      .get();

    const historique = sortByDateDesc(mapSnapshot(historiqueSnapshot)).slice(0, 20);

    const recompensesSnapshot = await db.collection('recompenses')
      .where('actif', '==', true)
      .get();

    const recompenses = mapSnapshot(recompensesSnapshot).sort(
      (a, b) => (a.points || 0) - (b.points || 0)
    );

    res.json({ success: true, total: totalPoints, historique, recompenses });
  } catch (error) {
    return serverError(res, error, 'GET /api/points');
  }
});

router.post('/redeem', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { recompenseId } = req.body;

    if (!recompenseId) {
      return res.status(400).json({ success: false, message: 'Champs requis manquants' });
    }

    const epicierDoc = await db.collection('epiciers').doc(userId).get();
    if (!epicierDoc.exists) {
      return res.status(404).json({ success: false, message: 'Épicier non trouvé' });
    }

    const pointsActuels = epicierDoc.data()?.points || 0;

    const recompenseDoc = await db.collection('recompenses').doc(recompenseId).get();
    if (!recompenseDoc.exists) {
      return res.status(404).json({ success: false, message: 'Récompense non trouvée' });
    }

    const recompense = recompenseDoc.data();

    if (pointsActuels < recompense.points) {
      return res.status(400).json({ success: false, message: 'Points insuffisants' });
    }

    // Déduire les points
    await db.collection('epiciers').doc(userId).update({
      points: admin.firestore.FieldValue.increment(-recompense.points),
    });

    // Historique
    await db.collection('historiquePoints').add({
      epicierId: userId,
      points: -recompense.points,
      titre: `Récompense: ${recompense.nom}`,
      date: nowISO(),
    });

    // Générer un code promo lisible (aléatoire, pas basé sur userId)
    const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    const codePromo = `RED-${suffix}`;

    // Sauvegarder le bon de réduction
    await db.collection('bonsReduction').add({
      epicierId: userId,
      code: codePromo,
      recompenseNom: recompense.nom,
      recompenseDescription: recompense.description,
      pointsUtilises: recompense.points,
      utilise: false,
      dateCreation: nowISO(),
    });

    res.json({
      success: true,
      message: 'Récompense obtenue',
      code: codePromo,
      recompense: recompense.nom,
    });
  } catch (error) {
    return serverError(res, error, 'POST /api/points/redeem');
  }
});

// POST /api/points/verify-code  ← vérifie un code sans le consommer
router.post('/verify-code', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ success: false, message: 'Code manquant' });
    }

    const bonSnapshot = await db.collection('bonsReduction')
      .where('epicierId', '==', userId)
      .where('code', '==', code.trim().toUpperCase())
      .where('utilise', '==', false)
      .get();

    if (bonSnapshot.empty) {
      return res.status(400).json({ success: false, message: 'Code invalide ou déjà utilisé' });
    }

    const bon = bonSnapshot.docs[0].data();
    const nomRecompense = bon.recompenseNom || '';

    // Estimer la réduction (sans montant on met une valeur indicative)
    let reductionEstimee = 0;
    if (nomRecompense.includes('5%'))              reductionEstimee = 0;   // calculé sur montant réel
    if (nomRecompense.includes('10%'))             reductionEstimee = 0;
    if (nomRecompense.includes('Produit gratuit')) reductionEstimee = 50;
    if (nomRecompense.includes('Livraison'))       reductionEstimee = 0;

    res.json({
      success: true,
      recompenseNom: nomRecompense,
      recompenseDescription: bon.recompenseDescription,
      reductionEstimee,
    });
  } catch (error) {
    return serverError(res, error, 'POST /api/points/verify-code');
  }
});

module.exports = router;