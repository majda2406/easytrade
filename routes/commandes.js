const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const admin = require('firebase-admin');
const authMiddleware = require('../middleware/auth');
const { nowISO, sortByDateDesc } = require('../utils/common');
const { serverError } = require('../utils/http');

router.get('/', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;

    const commandesSnapshot = await db.collection('commandes')
      .where('epicierId', '==', userId)
      .get();

    const rawCommandes = commandesSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const fournisseurIds = [...new Set(rawCommandes.map((c) => c.fournisseurId).filter(Boolean))];
    const fournisseurDocs = await Promise.all(
      fournisseurIds.map((id) => db.collection('fournisseurs').doc(id).get())
    );
    const fournisseurMap = new Map(
      fournisseurDocs.map((doc) => [doc.id, doc.exists ? doc.data() : null])
    );

    const commandes = sortByDateDesc(
      rawCommandes.map((commande) => ({
        ...commande,
        fournisseurNom: fournisseurMap.get(commande.fournisseurId)?.nom || 'Inconnu',
      }))
    );

    res.json({ success: true, commandes });
  } catch (error) {
    return serverError(res, error, 'GET /api/commandes');
  }
});

router.post('/create', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { fournisseurId, produits, codePromo } = req.body;

    if (!fournisseurId || !produits) {
      return res.status(400).json({ success: false, message: 'Champs requis manquants' });
    }

    let montantTotal = 0;
    let nombreProduits = 0;

    for (const produit of produits) {
      montantTotal += produit.prix * produit.quantite;
      nombreProduits += produit.quantite;
    }

    let reductionAppliquee = 0;
    let bonUtilise = null;

    // Vérifier et appliquer le code promo si fourni
    if (codePromo && codePromo.trim() !== '') {
      const bonSnapshot = await db.collection('bonsReduction')
        .where('epicierId', '==', userId)
        .where('code', '==', codePromo.trim().toUpperCase())
        .where('utilise', '==', false)
        .get();

      if (bonSnapshot.empty) {
        return res.status(400).json({
          success: false,
          message: 'Code promo invalide ou déjà utilisé',
        });
      }

      const bonDoc = bonSnapshot.docs[0];
      const bon = bonDoc.data();
      bonUtilise = { id: bonDoc.id, ...bon };

      // Calculer la réduction selon le nom de la récompense
      const nomRecompense = bon.recompenseNom || '';
      if (nomRecompense.includes('5%')) {
        reductionAppliquee = Math.round(montantTotal * 0.05);
      } else if (nomRecompense.includes('10%')) {
        reductionAppliquee = Math.round(montantTotal * 0.10);
      } else if (nomRecompense.includes('Livraison gratuite')) {
        reductionAppliquee = 0; // livraison gérée séparément
      } else if (nomRecompense.includes('Produit gratuit')) {
        reductionAppliquee = 50; // max 50 DH comme défini dans la récompense
      } else if (nomRecompense.includes('Pack découverte')) {
        reductionAppliquee = 0; // pack physique, pas de réduction montant
      }

      montantTotal = Math.max(0, montantTotal - reductionAppliquee);

      // Marquer le bon comme utilisé
      await db.collection('bonsReduction').doc(bonDoc.id).update({
        utilise: true,
        dateUtilisation: nowISO(),
      });
    }

    const nouvelleCommande = {
      epicierId: userId,
      fournisseurId,
      produits,
      montantTotal,
      montantAvantReduction: reductionAppliquee > 0 ? montantTotal + reductionAppliquee : null,
      reductionAppliquee: reductionAppliquee > 0 ? reductionAppliquee : null,
      codePromoUtilise: bonUtilise ? bonUtilise.code : null,
      nombreProduits,
      statut: 'En attente',
      date: nowISO(),
      timestamps: {
        'En attente': nowISO(),
      },
    };

    const commandeRef = await db.collection('commandes').add(nouvelleCommande);

    // Ajouter 10 points pour la commande passée
    await db.collection('epiciers').doc(userId).update({
      points: admin.firestore.FieldValue.increment(10),
    });

    await db.collection('historiquePoints').add({
      epicierId: userId,
      points: 10,
      titre: 'Commande passée',
      date: nowISO(),
    });

    res.json({
      success: true,
      message: 'Commande créée avec succès',
      commandeId: commandeRef.id,
      reductionAppliquee,
      montantFinal: montantTotal,
    });
  } catch (error) {
    return serverError(res, error, 'POST /api/commandes/create');
  }
});

module.exports = router;