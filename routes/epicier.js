const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { db } = require('../config/firebase');
const { nowISO } = require('../utils/common');
const { serverError } = require('../utils/http');

// ─── GET /api/epicier/stats ──────────────────────────────────────
// Clés alignées avec HomeScreen : ordersInProgress, trainingsDone, totalOrdered
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const totalCommandes = await db.collection('commandes')
      .where('epicierId', '==', userId).get();

    const commandesEnCoursCount = totalCommandes.docs.filter(doc => {
      return doc.data()?.statut !== 'Livrée';
    }).length;

    // Total dépensé (toutes commandes)
    let totalOrdered = 0;
    totalCommandes.forEach(doc => {
      totalOrdered += doc.data().montantTotal || 0;
    });

    const formationsSnap = await db.collection('progressionsFormations')
      .where('epicierId', '==', userId)
      .where('completed', '==', true)
      .get();

    res.json({
      success: true,
      // ✅ Noms alignés avec HomeScreen.js
      ordersInProgress: commandesEnCoursCount,
      trainingsDone:    formationsSnap.size,
      totalOrdered:     totalOrdered,
    });
  } catch (error) {
    return serverError(res, error, 'GET /api/epicier/stats');
  }
});

// ─── GET /api/epicier/profile-stats ─────────────────────────────
router.get('/profile-stats', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const commandesSnapshot = await db.collection('commandes')
      .where('epicierId', '==', userId).get();

    let totalDepense = 0;
    commandesSnapshot.forEach(doc => { totalDepense += doc.data().montantTotal || 0; });

    const formationsSnapshot = await db.collection('progressionsFormations')
      .where('epicierId', '==', userId)
      .where('completed', '==', true)
      .get();

    res.json({
      success: true,
      stats: {
        commandesTotales: commandesSnapshot.size,
        totalDepense,
        formationsTerminees: formationsSnapshot.size,
      },
    });
  } catch (error) {
    return serverError(res, error, 'GET /api/epicier/profile-stats');
  }
});

// ─── PUT /api/epicier/profile ────────────────────────────────────
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { nom, prenom, telephone, adresse } = req.body;
    await db.collection('epiciers').doc(userId).update({
      nom, prenom, telephone, adresse, updatedAt: nowISO(),
    });
    res.json({ success: true, message: 'Profil mis à jour' });
  } catch (error) {
    return serverError(res, error, 'PUT /api/epicier/profile');
  }
});

// ─── GET /api/epicier/activites ──────────────────────────────────
// Timeline chronologique : commandes + points + formations
router.get('/activites', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const activites = [];

    // 1. Commandes
    const commandesSnap = await db.collection('commandes')
      .where('epicierId', '==', userId).get();

    // Récupérer les noms des fournisseurs
    const fournisseurIds = [...new Set(
      commandesSnap.docs.map(d => d.data().fournisseurId).filter(Boolean)
    )];
    const fournisseurDocs = await Promise.all(
      fournisseurIds.map(id => db.collection('fournisseurs').doc(id).get())
    );
    const fournisseurMap = new Map(
      fournisseurDocs.map(doc => [doc.id, doc.exists ? doc.data()?.nom : 'Inconnu'])
    );

    commandesSnap.forEach(doc => {
      const d = doc.data();
      const fournisseurNom = fournisseurMap.get(d.fournisseurId) || d.fournisseurNom || 'Fournisseur';
      activites.push({
        id:          `commande_${doc.id}`,
        type:        'commande',
        icon:        'shopping-cart',
        titre:       `Commande #${doc.id.slice(-5).toUpperCase()}`,
        description: `${fournisseurNom} — ${d.montantTotal || 0} DH`,
        statut:      d.statut || 'En attente',
        date:        d.date || d.createdAt || nowISO(),
        meta: {
          commandeId:     doc.id,
          montantTotal:   d.montantTotal || 0,
          nombreProduits: d.nombreProduits || 0,
          fournisseurNom,
        },
      });
    });

    // 2. Points (collection historiquePoints ✅)
    const pointsSnap = await db.collection('historiquePoints')
      .where('epicierId', '==', userId).get();

    pointsSnap.forEach(doc => {
      const d = doc.data();
      const gained = (d.points || 0) > 0;
      activites.push({
        id:          `points_${doc.id}`,
        type:        'points',
        rawPoints: d.points,
        icon:        gained ? 'star' : 'redeem',
        titre:       gained
          ? `+${d.points} points gagnés`
          : `${Math.abs(d.points)} points utilisés`,
        description: d.titre || 'Points de fidélité',
        statut:      gained ? 'Gagné' : 'Utilisé',
        date:        d.date || nowISO(),
        meta:        { points: d.points || 0 },
      });
    });

    // 3. Formations
    const formationsSnap = await db.collection('progressionsFormations')
      .where('epicierId', '==', userId).get();

    formationsSnap.forEach(doc => {
      const d = doc.data();
      activites.push({
        id:          `formation_${doc.id}`,
        type:        'formation',
        icon:        'school',
        titre:       d.formationTitre || 'Formation',
        description: d.completed
          ? 'Formation terminée ✓'
          : `Progression : ${d.progression || 0}%`,
        statut:      d.completed ? 'Terminée' : 'En cours',
        date:        d.completedAt || d.updatedAt || d.startedAt || nowISO(),
        meta: {
          formationId: d.formationId || doc.id,
          progression: d.progression || 0,
          completed:   d.completed || false,
        },
      });
    });

    // Tri par date décroissante
    activites.sort((a, b) => new Date(b.date) - new Date(a.date));

    res.json({ success: true, total: activites.length, activites });

  } catch (error) {
    return serverError(res, error, 'GET /api/epicier/activites');
  }
});

module.exports = router;