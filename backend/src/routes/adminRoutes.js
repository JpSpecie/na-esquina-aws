const express = require('express');
const { adminAuth } = require('../middlewares/adminAuth');

const router = express.Router();

// Usado pela tela de administração para conferir se a chave digitada é válida.
router.get('/verificar', adminAuth, (req, res) => res.json({ ok: true }));

module.exports = router;
