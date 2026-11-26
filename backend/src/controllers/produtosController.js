const pool = require('../config/db');

const COLUNAS = 'id, vendedor_id, nome, descricao, preco::float8 AS preco, disponivel';

// POST /api/vendedores/:id/produtos  (admin)
async function criar(req, res, next) {
  try {
    const p = req.produto;
    const { rows } = await pool.query(
      `INSERT INTO produtos (vendedor_id, nome, descricao, preco, disponivel)
       VALUES ($1,$2,$3,$4,$5) RETURNING ${COLUNAS}`,
      [req.params.id, p.nome, p.descricao, p.preco, p.disponivel]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23503') {
      err.status = 404;
      err.message = 'Vendedor não encontrado';
    }
    next(err);
  }
}

// PUT /api/produtos/:id  (admin)
async function atualizar(req, res, next) {
  try {
    const p = req.produto;
    const { rows } = await pool.query(
      `UPDATE produtos SET nome=$1, descricao=$2, preco=$3, disponivel=$4
        WHERE id=$5 RETURNING ${COLUNAS}`,
      [p.nome, p.descricao, p.preco, p.disponivel, req.params.id]
    );
    if (rows.length === 0) {
      const e = new Error('Produto não encontrado');
      e.status = 404;
      throw e;
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/produtos/:id  (admin)
async function remover(req, res, next) {
  try {
    const { rowCount } = await pool.query('DELETE FROM produtos WHERE id = $1', [req.params.id]);
    if (rowCount === 0) {
      const e = new Error('Produto não encontrado');
      e.status = 404;
      throw e;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { criar, atualizar, remover };
