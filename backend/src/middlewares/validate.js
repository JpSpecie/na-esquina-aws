// Validação de entradas (segurança: nunca confiar no que vem do navegador).

function erro400(mensagem) {
  const e = new Error(mensagem);
  e.status = 400;
  return e;
}

// Garante que o parâmetro :id é um inteiro positivo.
function validarId(req, res, next) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return next(erro400('ID inválido'));
  }
  req.params.id = id;
  next();
}

// Valida o corpo de uma nova avaliação.
function validarAvaliacao(req, res, next) {
  const body = req.body || {};
  const vendedorId = Number(req.params.id ?? body.vendedor_id);
  const nota = Number(body.nota);
  // Com login, o autor é o nome da conta (não dá para avaliar "como outra pessoa").
  const autor = req.usuario ? req.usuario.nome : typeof body.autor === 'string' ? body.autor.trim() : '';
  const comentario = typeof body.comentario === 'string' ? body.comentario.trim() : '';

  if (!Number.isInteger(vendedorId) || vendedorId <= 0) return next(erro400('Vendedor inválido'));
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return next(erro400('A nota deve ser um número inteiro de 1 a 5'));
  if (autor.length < 2 || autor.length > 80) return next(erro400('O nome deve ter entre 2 e 80 caracteres'));
  if (comentario.length > 500) return next(erro400('O comentário deve ter no máximo 500 caracteres'));

  req.avaliacao = { vendedorId, nota, autor, comentario: comentario || null };
  next();
}

// Texto opcional: devolve null se vazio; lança erro se passar do limite.
function textoOpcional(valor, max, nome) {
  if (valor === undefined || valor === null) return null;
  if (typeof valor !== 'string') throw erro400(`${nome} inválido`);
  const t = valor.trim();
  if (t.length > max) throw erro400(`${nome} deve ter no máximo ${max} caracteres`);
  return t || null;
}

function textoObrigatorio(valor, min, max, nome) {
  if (typeof valor !== 'string') throw erro400(`${nome} é obrigatório`);
  const t = valor.trim();
  if (t.length < min || t.length > max) throw erro400(`${nome} deve ter entre ${min} e ${max} caracteres`);
  return t;
}

// Foto: opcional; aceita só https://... ou um arquivo do próprio site (/img/...).
function fotoOpcional(valor) {
  const t = textoOpcional(valor, 500, 'URL da foto');
  if (t === null) return null;
  if (!/^(https:\/\/[^\s]+|\/img\/[^\s]+)$/.test(t)) throw erro400('A URL da foto deve começar com https:// ou /img/');
  return t;
}

// Lê e valida os dados de um negócio. Com padraoCoord, latitude/longitude
// ausentes viram o centro do Rio (cadastro de vendedor sem precisar de GPS).
function lerVendedor(b, padraoCoord = false) {
  const categoriaId = Number(b.categoria_id);
  const ausente = (v) => v === '' || v === undefined || v === null;
  const latitude = padraoCoord && ausente(b.latitude) ? -22.9035 : Number(b.latitude);
  const longitude = padraoCoord && ausente(b.longitude) ? -43.1768 : Number(b.longitude);
  if (!Number.isInteger(categoriaId) || categoriaId <= 0) throw erro400('Categoria inválida');
  if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) throw erro400('Latitude deve estar entre -90 e 90');
  if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) throw erro400('Longitude deve estar entre -180 e 180');
  return {
    nome: textoObrigatorio(b.nome, 2, 120, 'Nome do negócio'),
    descricao: textoOpcional(b.descricao, 1000, 'Descrição'),
    endereco: textoOpcional(b.endereco, 200, 'Endereço'),
    categoriaId,
    latitude,
    longitude,
    horario: textoOpcional(b.horario, 80, 'Horário'),
    telefone: textoOpcional(b.telefone, 20, 'Telefone'),
    fotoUrl: fotoOpcional(b.foto_url),
  };
}

// Valida o corpo de criação/edição de vendedor.
function validarVendedor(req, res, next) {
  try {
    req.vendedor = lerVendedor(req.body || {});
    next();
  } catch (e) {
    next(e);
  }
}

// Valida o corpo de criação/edição de produto.
function validarProduto(req, res, next) {
  try {
    const b = req.body || {};
    const preco = Number(b.preco);
    if (b.preco === '' || b.preco == null || !Number.isFinite(preco) || preco < 0 || preco > 99999.99)
      throw erro400('Preço deve estar entre 0 e 99999,99');
    if (b.disponivel !== undefined && typeof b.disponivel !== 'boolean') throw erro400('Disponibilidade inválida');
    req.produto = {
      nome: textoObrigatorio(b.nome, 2, 120, 'Nome'),
      descricao: textoOpcional(b.descricao, 300, 'Descrição'),
      preco: Math.round(preco * 100) / 100,
      disponivel: b.disponivel === undefined ? true : b.disponivel,
    };
    next();
  } catch (e) {
    next(e);
  }
}

// Cadastro de conta. Se papel = vendedor, exige também os dados do negócio em "negocio".
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validarRegistro(req, res, next) {
  try {
    const b = req.body || {};
    const papel = b.papel === 'vendedor' ? 'vendedor' : 'cliente';
    const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
    if (email.length > 120 || !EMAIL_RE.test(email)) throw erro400('Informe um e-mail válido');
    const senha = typeof b.senha === 'string' ? b.senha : '';
    if (senha.length < 8) throw erro400('A senha deve ter pelo menos 8 caracteres');
    if (Buffer.byteLength(senha) > 72) throw erro400('A senha deve ter no máximo 72 caracteres');
    req.registro = {
      nome: textoObrigatorio(b.nome, 2, 80, 'Nome'),
      email,
      senha,
      papel,
      negocio: papel === 'vendedor' ? lerVendedor(b.negocio || {}, true) : null,
    };
    next();
  } catch (e) {
    next(e);
  }
}

function validarLogin(req, res, next) {
  const b = req.body || {};
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  const senha = typeof b.senha === 'string' ? b.senha : '';
  if (!email || !senha || email.length > 120 || senha.length > 200) return next(erro400('Informe e-mail e senha'));
  req.login = { email, senha };
  next();
}

// Pedido: lista de { produto_id, quantidade }. Itens repetidos são somados.
function validarPedido(req, res, next) {
  try {
    const b = req.body || {};
    if (!Array.isArray(b.itens) || b.itens.length === 0) throw erro400('O carrinho está vazio');
    if (b.itens.length > 40) throw erro400('Itens demais em um único pedido');
    const mapa = new Map();
    for (const it of b.itens) {
      const produtoId = Number(it?.produto_id);
      const quantidade = Number(it?.quantidade);
      if (!Number.isInteger(produtoId) || produtoId <= 0) throw erro400('Produto inválido');
      if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 20) throw erro400('Quantidade deve ser de 1 a 20');
      mapa.set(produtoId, (mapa.get(produtoId) ?? 0) + quantidade);
    }
    for (const q of mapa.values()) if (q > 20) throw erro400('Quantidade deve ser de 1 a 20');
    req.pedido = {
      itens: [...mapa].map(([produtoId, quantidade]) => ({ produtoId, quantidade })),
      observacao: textoOpcional(b.observacao, 200, 'Observação'),
    };
    next();
  } catch (e) {
    next(e);
  }
}

const STATUS_PEDIDO = ['recebido', 'preparando', 'pronto', 'entregue', 'cancelado'];
function validarStatus(req, res, next) {
  const status = req.body && req.body.status;
  if (!STATUS_PEDIDO.includes(status)) return next(erro400('Status inválido'));
  req.status = status;
  next();
}

module.exports = {
  validarId, validarAvaliacao, validarVendedor, validarProduto,
  validarRegistro, validarLogin, validarPedido, validarStatus,
};
