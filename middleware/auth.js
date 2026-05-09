const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token manquant' 
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'easytrade-secret-key');
    
    // Verifie que le document utilisateur existe encore.
    const userDoc = await db.collection('epiciers').doc(decoded.userId).get();
    
    if (!userDoc.exists) {
      return res.status(401).json({ 
        success: false, 
        message: 'Utilisateur non trouvé' 
      });
    }

    const userData = userDoc.data() || {};

    req.user = {
      ...userData,
      // ID technique Firestore utilise pour toutes les operations DB.
      userId: decoded.userId,
      // ID metier expose si l'UI en a besoin.
      publicUserId: userData.userId || null,
    };
    
    next();
  } catch (error) {
    return res.status(401).json({ 
      success: false, 
      message: 'Token invalide ou expiré' 
    });
  }
};

module.exports = authMiddleware;
