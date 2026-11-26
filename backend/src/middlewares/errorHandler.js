// Tratamento central de erros: não vaza detalhes internos para o cliente.
function notFound(req, res) {
  res.status(404).json({ erro: 'Rota não encontrada' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('[ERRO]', err.message);
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ erro: 'Requisição muito grande' });
  }
  res.status(err.status || 500).json({ erro: err.status ? err.message : 'Erro interno do servidor' });
}

module.exports = { notFound, errorHandler };
