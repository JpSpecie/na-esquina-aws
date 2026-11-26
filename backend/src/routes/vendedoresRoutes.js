const express = require('express');
const { listar, obter, criar, atualizar, remover } = require('../controllers/vendedoresController');
const { listar: listarAvaliacoes, criar: criarAvaliacao } = require('../controllers/avaliacoesController');
const { criar: criarProduto } = require('../controllers/produtosController');
const { adminAuth } = require('../middlewares/adminAuth');
const { validarId, validarAvaliacao, validarVendedor, validarProduto } = require('../middlewares/validate');

const router = express.Router();

// Públicas
router.get('/', listar);
router.get('/:id', validarId, obter);
router.get('/:id/avaliacoes', validarId, (req, res, next) => {
  req.query.vendedor_id = String(req.params.id);
  listarAvaliacoes(req, res, next);
});
router.post('/:id/avaliacoes', validarId, validarAvaliacao, criarAvaliacao);

// Administrativas (exigem x-admin-key)
router.post('/', adminAuth, validarVendedor, criar);
router.put('/:id', adminAuth, validarId, validarVendedor, atualizar);
router.delete('/:id', adminAuth, validarId, remover);
router.post('/:id/produtos', adminAuth, validarId, validarProduto, criarProduto);

module.exports = router;
