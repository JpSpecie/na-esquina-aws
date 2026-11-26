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
  const autor = typeof body.autor === 'string' ? body.autor.trim() : '';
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

// Valida o corpo de criação/edição de vendedor.
function validarVendedor(req, res, next) {
  try {
    const b = req.body || {};
    const categoriaId = Number(b.categoria_id);
    const latitude = Number(b.latitude);
    const longitude = Number(b.longitude);
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) throw erro400('Categoria inválida');
    if (b.latitude === '' || b.latitude == null || !Number.isFinite(latitude) || latitude < -90 || latitude > 90)
      throw erro400('Latitude deve estar entre -90 e 90');
    if (b.longitude === '' || b.longitude == null || !Number.isFinite(longitude) || longitude < -180 || longitude > 180)
      throw erro400('Longitude deve estar entre -180 e 180');
    req.vendedor = {
      nome: textoObrigatorio(b.nome, 2, 120, 'Nome'),
      descricao: textoOpcional(b.descricao, 1000, 'Descrição'),
      endereco: textoOpcional(b.endereco, 200, 'Endereço'),
      categoriaId,
      latitude,
      longitude,
      horario: textoOpcional(b.horario, 80, 'Horário'),
      telefone: textoOpcional(b.telefone, 20, 'Telefone'),
    };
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

module.exports = { validarId, validarAvaliacao, validarVendedor, validarProduto };
