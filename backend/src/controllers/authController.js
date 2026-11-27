const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { gerarToken } = require('../middlewares/auth');

// Hash "falso" usado para gastar o mesmo tempo quando o e-mail não existe
// (assim não dá para descobrir quais e-mails têm conta pelo tempo de resposta).
const HASH_FALSO = bcrypt.hashSync('senha-que-nunca-sera-usada', 10);

function publico(u) {
  return { id: u.id, nome: u.nome, email: u.email, papel: u.papel, vendedor_id: u.vendedor_id };
}

// POST /api/auth/registro
async function registrar(req, res, next) {
  const r = req.registro;
  const client = await pool.connect();
  try {
    const hash = await bcrypt.hash(r.senha, 10);
    await client.query('BEGIN');
    let vendedorId = null;
    if (r.negocio) {
      const n = r.negocio;
      const { rows } = await client.query(
        `INSERT INTO vendedores (nome, descricao, endereco, categoria_id, latitude, longitude, horario, telefone, foto_url)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
        [n.nome, n.descricao, n.endereco, n.categoriaId, n.latitude, n.longitude, n.horario, n.telefone, n.fotoUrl]
      );
      vendedorId = rows[0].id;
    }
    const { rows } = await client.query(
      `INSERT INTO usuarios (nome, email, senha_hash, papel, vendedor_id)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, nome, email, papel, vendedor_id`,
      [r.nome, r.email, hash, r.papel, vendedorId]
    );
    await client.query('COMMIT');
    res.status(201).json({ token: gerarToken(rows[0].id), usuario: publico(rows[0]) });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    if (err.code === '23505') {
      err.status = 409;
      err.message = 'Já existe uma conta com este e-mail';
    } else if (err.code === '23503') {
      err.status = 400;
      err.message = 'Categoria inexistente';
    }
    next(err);
  } finally {
    client.release();
  }
}

// POST /api/auth/login
async function entrar(req, res, next) {
  try {
    const { email, senha } = req.login;
    const { rows } = await pool.query(
      'SELECT id, nome, email, papel, vendedor_id, senha_hash FROM usuarios WHERE email = $1',
      [email]
    );
    const u = rows[0];
    const ok = await bcrypt.compare(senha, u ? u.senha_hash : HASH_FALSO);
    if (!u || !ok) {
      const e = new Error('E-mail ou senha incorretos');
      e.status = 401;
      throw e;
    }
    res.json({ token: gerarToken(u.id), usuario: publico(u) });
  } catch (err) {
    next(err);
  }
}

// GET /api/auth/eu  (devolve a conta do token atual)
function eu(req, res) {
  res.json({ usuario: publico(req.usuario) });
}

module.exports = { registrar, entrar, eu };
