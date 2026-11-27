// Limitador simples de tentativas por IP (em memória). Protege login e cadastro
// contra tentativa-e-erro de senhas. Com várias instâncias cada uma conta separado,
// o que já reduz bastante o ataque; para algo maior, usar WAF/ALB.
//   apenasFalhas: true  -> só conta respostas de erro (ex.: senha errada); acertos não gastam o limite.
function limitar({ janelaMs, maximo, mensagem, apenasFalhas = false }) {
  const contagem = new Map();
  setInterval(() => {
    const agora = Date.now();
    for (const [chave, v] of contagem) if (v.expira <= agora) contagem.delete(chave);
  }, 60_000).unref();

  const registro = (ip) => {
    const agora = Date.now();
    let v = contagem.get(ip);
    if (!v || v.expira <= agora) {
      v = { total: 0, expira: agora + janelaMs };
      contagem.set(ip, v);
    }
    return v;
  };

  return (req, res, next) => {
    const v = registro(req.ip);
    if (apenasFalhas) {
      if (v.total >= maximo) return bloquear(res, v);
      res.on('finish', () => {
        if (res.statusCode >= 400 && res.statusCode !== 429) registro(req.ip).total += 1;
      });
      return next();
    }
    v.total += 1;
    if (v.total > maximo) return bloquear(res, v);
    next();
  };

  function bloquear(res, v) {
    res.set('Retry-After', String(Math.max(1, Math.ceil((v.expira - Date.now()) / 1000))));
    res.status(429).json({ erro: mensagem });
  }
}

module.exports = { limitar };
