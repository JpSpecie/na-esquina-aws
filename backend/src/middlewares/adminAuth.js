// Proteção simples da área administrativa (sem login complexo).
// O cliente envia a chave no cabeçalho "x-admin-key"; ela fica só no .env do servidor.
const crypto = require('crypto');

function adminAuth(req, res, next) {
  const chaveServidor = process.env.ADMIN_KEY;
  if (!chaveServidor) {
    return res.status(503).json({ erro: 'Área administrativa desativada (ADMIN_KEY não configurada)' });
  }
  const enviada = req.get('x-admin-key') || '';
  // Comparação em tempo constante (evita ataque por medição de tempo).
  const a = crypto.createHash('sha256').update(enviada).digest();
  const b = crypto.createHash('sha256').update(chaveServidor).digest();
  if (!crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ erro: 'Chave de administrador inválida' });
  }
  next();
}

module.exports = { adminAuth };
