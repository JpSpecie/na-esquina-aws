const express = require('express');
const { listar, criar, remover } = require('../controllers/avaliacoesController');
const { adminAuth } = require('../middlewares/adminAuth');
const { validarId, validarAvaliacao } = require('../middlewares/validate');

const router = express.Router();

router.get('/', listar);
router.post('/', validarAvaliacao, criar);
router.delete('/:id', adminAuth, validarId, remover);

module.exports = router;
