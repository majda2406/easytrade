const nowISO = () => new Date().toISOString();

const mapSnapshot = (snapshot) =>
  snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));

const sortByDateDesc = (items, key = 'date') =>
  [...items].sort((a, b) => new Date(b[key] || 0) - new Date(a[key] || 0));

const normalizeEmail = (value) => `${value || ''}`.trim().toLowerCase();

module.exports = {
  nowISO,
  mapSnapshot,
  sortByDateDesc,
  normalizeEmail,
};