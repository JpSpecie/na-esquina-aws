const express = require('express');
const { criar, meus, cancelar } = require('../controllers/pedidosController');
const { validarId, validarPedido } = require('../middlewares/validate');

const router = express.Router(); // já protegido por login no server.js

router.get('/', meus);
router.post('/', validarPedido, criar);
router.patch('/:id/cancelar', validarId, cancelar);

module.exports = router;
