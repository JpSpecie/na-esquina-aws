// Autenticação por token (JWT) enviado no cabeçalho "Authorization: Bearer <token>".
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

function erro(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

function gerarToken(usuarioId) {
  if (!process.env.JWT_SECRET) throw erro(503, 'Login desativado (JWT_SECRET não configurada no servidor)');
  return jwt.sign({ sub: usuarioId }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '8h' });
}

// Exige uma pessoa logada. Coloca os dados dela em req.usuario.
async function autenticar(req, res, next) {
  try {
    if (!process.env.JWT_SECRET) throw erro(503, 'Login desativado (JWT_SECRET não configurada no servidor)');
    const cabecalho = req.get('authorization') || '';
    const token = cabecalho.startsWith('Bearer ') ? cabecalho.slice(7) : '';
    if (!token) throw erro(401, 'Faça login para continuar');

    let dados;
    try {
      dados = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    } catch {
      throw erro(401, 'Sessão expirada. Entre novamente');
    }
    // Confere no banco: conta apagada ou papel alterado vale na hora.
    const { rows } = await pool.query(
      'SELECT id, nome, email, papel, vendedor_id FROM usuarios WHERE id = $1',
      [Number(dados.sub)]
    );
    if (rows.length === 0) throw erro(401, 'Conta não encontrada. Entre novamente');
    req.usuario = rows[0];
    next();
  } catch (err) {
    next(err);
  }
}

// Só quem tem um negócio cadastrado.
function exigirVendedor(req, res, next) {
  if (req.usuario?.papel !== 'vendedor' || !req.usuario.vendedor_id) {
    return next(erro(403, 'Esta área é só para vendedores'));
  }
  next();
}

module.exports = { autenticar, exigirVendedor, gerarToken };
