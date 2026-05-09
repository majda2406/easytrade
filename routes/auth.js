const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { db } = require('../config/firebase');
const { serverError } = require('../utils/http');
const { normalizeEmail, nowISO } = require('../utils/common');

const router = express.Router();

const generateUserId = () => {
  const tail = `${Date.now()}`.slice(-6);
  const rand = Math.floor(Math.random() * 90 + 10);
  return `EPIC${tail}${rand}`;
};

const signToken = (docId) =>
  jwt.sign({ userId: docId }, process.env.JWT_SECRET || 'easytrade-secret-key', {
    expiresIn: '7d',
  });

const toUserPayload = (docId, data) => ({
  id: docId,
  userId: data.userId,
  nom: data.nom,
  prenom: data.prenom,
  telephone: data.telephone,
  adresse: data.adresse,
  email: data.email,
  points: data.points || 0,
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return res.status(400).json({
        success: false,
        message: 'email et password sont obligatoires'
      });
    }

    const snapshot = await db.collection('epiciers').where('email', '==', normalizedEmail).limit(1).get();

    if (snapshot.empty) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects' });
    }

    const doc = snapshot.docs[0];
    const data = doc.data();
    const isValid = await bcrypt.compare(password, data.password);

    if (!isValid) {
      return res.status(401).json({ success: false, message: 'Identifiants incorrects' });
    }

    const token = signToken(doc.id);
    const user = toUserPayload(doc.id, data);

    return res.json({ success: true, token, user });
  } catch (error) {
    return serverError(res, error, 'POST /api/auth/login');
  }
});

router.post('/register', async (req, res) => {
  try {
    const { password, nom, prenom, telephone, adresse, email } = req.body;
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password || !nom || !prenom) {
      return res.status(400).json({
        success: false,
        message: 'email, password, nom et prenom sont obligatoires'
      });
    }

    const existing = await db.collection('epiciers').where('email', '==', normalizedEmail).limit(1).get();
    if (!existing.empty) {
      return res.status(409).json({ success: false, message: 'Cet email existe deja' });
    }

    let userId = generateUserId();
    let tries = 0;
    while (tries < 5) {
      const userIdExists = await db.collection('epiciers').where('userId', '==', userId).limit(1).get();
      if (userIdExists.empty) break;
      userId = generateUserId();
      tries += 1;
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      userId,
      password: hashedPassword,
      nom,
      prenom,
      telephone: telephone || '',
      adresse: adresse || '',
      email: normalizedEmail,
      points: 0,
      dateCreation: nowISO(),
    };

    const ref = await db.collection('epiciers').add(newUser);

    const token = signToken(ref.id);

    return res.status(201).json({
      success: true,
      token,
      user: toUserPayload(ref.id, newUser),
    });
  } catch (error) {
    return serverError(res, error, 'POST /api/auth/register');
  }
});

module.exports = router;
