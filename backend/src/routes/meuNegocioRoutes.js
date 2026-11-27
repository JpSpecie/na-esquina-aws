// Painel do vendedor: tudo aqui só mexe no PRÓPRIO negócio (vem do token, nunca do navegador).
const express = require('express');
const pool = require('../config/db');
const { exigirVendedor } = require('../middlewares/auth');
const { validarId, validarVendedor, validarProduto, validarStatus } = require('../middlewares/validate');
const { SELECT_VENDEDOR, atualizar: atualizarVendedor } = require('../controllers/vendedoresController');
const { criar: criarProduto, atualizar: atualizarProduto, remover: removerProduto } = require('../controllers/produtosController');
const { recebidos, mudarStatus } = require('../controllers/pedidosController');

const router = express.Router();
router.use(exigirVendedor);

// Garante que o produto da URL pertence ao vendedor logado (senão responde 404).
async function donoDoProduto(req, res, next) {
  try {
    const { rows } = await pool.query('SELECT 1 FROM produtos WHERE id = $1 AND vendedor_id = $2', [
      req.params.id,
      req.usuario.vendedor_id,
    ]);
    if (rows.length === 0) {
      const e = new Error('Produto não encontrado');
      e.status = 404;
      throw e;
    }
    next();
  } catch (err) {
    next(err);
  }
}

// Reaproveita os controllers existentes, trocando o :id pelo negócio da pessoa logada.
const comMeuId = (req, res, next) => {
  req.params.id = req.usuario.vendedor_id;
  next();
};

router.get('/', async (req, res, next) => {
  try {
    const id = req.usuario.vendedor_id;
    const { rows } = await pool.query(`${SELECT_VENDEDOR} WHERE v.id = $1 GROUP BY v.id, c.id`, [id]);
    const produtos = await pool.query(
      `SELECT id, nome, descricao, preco::float8 AS preco, disponivel FROM produtos WHERE vendedor_id = $1 ORDER BY nome`,
      [id]
    );
    res.json({ ...rows[0], produtos: produtos.rows });
  } catch (err) {
    next(err);
  }
});
router.put('/', validarVendedor, comMeuId, atualizarVendedor);

router.post('/produtos', validarProduto, comMeuId, criarProduto);
router.put('/produtos/:id', validarId, donoDoProduto, validarProduto, atualizarProduto);
router.delete('/produtos/:id', validarId, donoDoProduto, removerProduto);

router.get('/pedidos', recebidos);
router.patch('/pedidos/:id', validarId, validarStatus, mudarStatus);

module.exports = router;
