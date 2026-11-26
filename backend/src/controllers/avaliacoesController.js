const pool = require('../config/db');

// GET /api/avaliacoes?vendedor_id=ID  (sem filtro, lista as mais recentes)
async function listar(req, res, next) {
  try {
    const valores = [];
    let where = '';
    if (req.query.vendedor_id !== undefined && req.query.vendedor_id !== '') {
      const id = Number(req.query.vendedor_id);
      if (!Number.isInteger(id) || id <= 0) {
        const e = new Error('Vendedor inválido');
        e.status = 400;
        throw e;
      }
      valores.push(id);
      where = 'WHERE a.vendedor_id = $1';
    }
    const { rows } = await pool.query(
      `SELECT a.id, a.vendedor_id, v.nome AS vendedor, a.autor, a.nota, a.comentario, a.criado_em
         FROM avaliacoes a
         JOIN vendedores v ON v.id = a.vendedor_id
         ${where}
        ORDER BY a.criado_em DESC, a.id DESC
        LIMIT 200`,
      valores
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// POST /api/avaliacoes  ou  POST /api/vendedores/:id/avaliacoes
// Corpo: { vendedor_id (só na primeira rota), autor, nota, comentario }
async function criar(req, res, next) {
  try {
    const { vendedorId, nota, autor, comentario } = req.avaliacao;
    const { rows } = await pool.query(
      `INSERT INTO avaliacoes (vendedor_id, autor, nota, comentario)
       VALUES ($1, $2, $3, $4)
       RETURNING id, vendedor_id, autor, nota, comentario, criado_em`,
      [vendedorId, autor, nota, comentario]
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

// DELETE /api/avaliacoes/:id  (admin) - moderação
async function remover(req, res, next) {
  try {
    const { rowCount } = await pool.query('DELETE FROM avaliacoes WHERE id = $1', [req.params.id]);
    if (rowCount === 0) {
      const e = new Error('Avaliação não encontrada');
      e.status = 404;
      throw e;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { listar, criar, remover };
