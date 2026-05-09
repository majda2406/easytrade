const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
const routeTable = [
  ['/api/auth', require('./routes/auth')],
  ['/api/epicier', require('./routes/epicier')],
  ['/api/fournisseurs', require('./routes/fournisseurs')],
  ['/api/produits', require('./routes/produits')],
  ['/api/commandes', require('./routes/commandes')],
  ['/api/formations', require('./routes/formations')],
  ['/api/points', require('./routes/points')],
];

// Montage centralise des routes pour limiter la duplication.
routeTable.forEach(([prefix, handler]) => app.use(prefix, handler));

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'EasyTrade API is running' });
});

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    success: false, 
    message: 'Erreur serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur EasyTrade démarré sur le port ${PORT}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
});

module.exports = app;
