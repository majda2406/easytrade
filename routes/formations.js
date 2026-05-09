const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const authMiddleware = require('../middleware/auth');
const { mapSnapshot, nowISO } = require('../utils/common');
const { serverError } = require('../utils/http');
const { recommendFormations } = require('../utils/ai');

// GET /api/formations
router.get('/', authMiddleware, async (req, res) => {
  try {
    const formationsSnapshot = await db.collection('formations').get(); // ← supprimé le filtre actif
    const formations = mapSnapshot(formationsSnapshot);                  //   pour ne rien exclure
                                                                         //   si actif est absent en DB
    res.json({ success: true, formations });
  } catch (error) {
    return serverError(res, error, 'GET /api/formations');
  }
});

// GET /api/formations/progress
router.get('/progress', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const progressSnapshot = await db.collection('progressionsFormations')
      .where('epicierId', '==', userId)
      .get();

    const progress = {};
    progressSnapshot.forEach(doc => {
      const data = doc.data();
      if (data.formationId) {                  // ← garde-fou
        progress[data.formationId] = data;
      }
    });

    res.json({ success: true, progress });
  } catch (error) {
    return serverError(res, error, 'GET /api/formations/progress');
  }
});

// POST /api/formations/complete
router.post('/complete', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { formationId } = req.body;

    if (!formationId) {
      return res.status(400).json({ success: false, message: 'Champs requis manquants' });
    }

    const formationDoc = await db.collection('formations').doc(formationId).get();
    if (!formationDoc.exists) {
      return res.status(404).json({ success: false, message: 'Formation non trouvée' });
    }

    const formation = formationDoc.data();

    // Vérifier si déjà complétée pour éviter les doublons
    const dejaComplete = await db.collection('progressionsFormations')
      .where('epicierId', '==', userId)
      .where('formationId', '==', formationId)
      .where('completed', '==', true)
      .get();

    if (!dejaComplete.empty) {
      return res.status(400).json({
        success: false,
        message: 'Formation déjà complétée',
      });
    }

   const pointsGagnes = formation.pointsRecompense ?? 50; // ← sécurité si points absent

    // Mise à jour points épicier
    await db.collection('epiciers').doc(userId).update({
      points: admin.firestore.FieldValue.increment(pointsGagnes),
    });

    // Enregistrer la progression
    await db.collection('progressionsFormations').add({
      epicierId: userId,
      formationId,
      completed: true,
      completedAt: nowISO(),
    });

    // Historique des points
    await db.collection('historiquePoints').add({
      epicierId: userId,
      points: pointsGagnes,
      titre: `Formation: ${formation.titre ?? formationId}`,
      date: nowISO(),
    });

    res.json({ success: true, pointsGagnes });
  } catch (error) {
    return serverError(res, error, 'POST /api/formations/complete');
  }
});

// GET /api/formations/recommendations
router.get('/recommendations', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const [commandesSnapshot, completedSnapshot, formationsSnapshot] = await Promise.all([
      db.collection('commandes').where('epicierId', '==', userId).get(),
      db.collection('progressionsFormations')
        .where('epicierId', '==', userId)
        .where('completed', '==', true)
        .get(),
      db.collection('formations').get(), // ← cohérent avec GET /
    ]);

    const categoryCount = {};
    commandesSnapshot.forEach((doc) => {
      const produits = doc.data()?.produits ?? [];
      produits.forEach((p) => {
        const cat = p?.categorie;
        if (!cat) return;
        categoryCount[cat] = (categoryCount[cat] || 0) + 1;
      });
    });

    const focusCategories = Object.entries(categoryCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat]) => cat);

    const activity = {
      nombreCommandes: commandesSnapshot.size,
      formationsTerminees: completedSnapshot.docs
        .map((d) => d.data()?.formationId)
        .filter(Boolean),
      focusCategories,
    };

    const recommendations = recommendFormations({
      activity,
      formations: mapSnapshot(formationsSnapshot),
      limit: 3,
    });

    res.json({ success: true, recommendations });
  } catch (error) {
    return serverError(res, error, 'GET /api/formations/recommendations');
  }
});

module.exports = router;