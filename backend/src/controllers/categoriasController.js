const pool = require('../config/db');

// GET /api/categorias
async function listar(req, res, next) {
  try {
    const { rows } = await pool.query('SELECT id, nome, icone FROM categorias ORDER BY nome');
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { listar };
