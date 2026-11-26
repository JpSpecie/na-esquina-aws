const pool = require('../config/db');

// Usado pelo Health Check do ALB: só confirma que o processo está de pé.
function health(req, res) {
  res.status(200).json({ status: 'ok' });
}

// Confirma também a conexão com o banco (teste de integração EC2 -> RDS).
async function healthDb(req, res) {
  try {
    const { rows } = await pool.query('SELECT NOW() AS agora');
    res.status(200).json({ status: 'ok', banco: 'conectado', agora: rows[0].agora });
  } catch (err) {
    console.error('[health/db]', err.message);
    res.status(503).json({ status: 'erro', banco: 'indisponivel' });
  }
}

module.exports = { health, healthDb };
