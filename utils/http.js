const serverError = (res, error, context = 'Erreur serveur') => {
  console.error(`[${context}]`, error);
  return res.status(500).json({
    success: false,
    message: 'Erreur serveur',
  });
};

module.exports = {
  serverError,
};
