const express = require('express');
const { atualizar, remover } = require('../controllers/produtosController');
const { adminAuth } = require('../middlewares/adminAuth');
const { validarId, validarProduto } = require('../middlewares/validate');

const router = express.Router();

router.put('/:id', adminAuth, validarId, validarProduto, atualizar);
router.delete('/:id', adminAuth, validarId, remover);

module.exports = router;
