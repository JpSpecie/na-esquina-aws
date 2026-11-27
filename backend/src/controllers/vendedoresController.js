const pool = require('../config/db');

// Colunas comuns, com coordenadas como número e média das avaliações.
const SELECT_VENDEDOR = `
  SELECT v.id, v.nome, v.descricao, v.endereco,
         v.latitude::float8 AS latitude, v.longitude::float8 AS longitude,
         v.horario, v.telefone, v.foto_url,
         c.id AS categoria_id, c.nome AS categoria, c.icone AS categoria_icone,
         COALESCE(ROUND(AVG(a.nota)::numeric, 1), 0)::float8 AS media,
         COUNT(a.id)::int AS total_avaliacoes
    FROM vendedores v
    JOIN categorias c ON c.id = v.categoria_id
    LEFT JOIN avaliacoes a ON a.vendedor_id = v.id`;

// GET /api/vendedores?q=texto&categoria=ID
async function listar(req, res, next) {
  try {
    const condicoes = [];
    const valores = [];

    if (typeof req.query.q === 'string' && req.query.q.trim()) {
      // Escapa % e _ para a busca tratar como texto comum.
      const termo = req.query.q.trim().slice(0, 80).replace(/[\\%_]/g, '\\$&');
      valores.push(`%${termo}%`);
      condicoes.push(`v.nome ILIKE $${valores.length}`);
    }

    if (req.query.categoria !== undefined && req.query.categoria !== '') {
      const cat = Number(req.query.categoria);
      if (!Number.isInteger(cat) || cat <= 0) {
        const e = new Error('Categoria inválida');
        e.status = 400;
        throw e;
      }
      valores.push(cat);
      condicoes.push(`v.categoria_id = $${valores.length}`);
    }

    const where = condicoes.length ? `WHERE ${condicoes.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `${SELECT_VENDEDOR} ${where} GROUP BY v.id, c.id ORDER BY v.nome`,
      valores
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// GET /api/vendedores/:id  (inclui cardápio e avaliações)
async function obter(req, res, next) {
  try {
    const id = req.params.id;
    const { rows } = await pool.query(`${SELECT_VENDEDOR} WHERE v.id = $1 GROUP BY v.id, c.id`, [id]);
    if (rows.length === 0) {
      const e = new Error('Vendedor não encontrado');
      e.status = 404;
      throw e;
    }

    const [produtos, avaliacoes] = await Promise.all([
      pool.query(
        `SELECT id, nome, descricao, preco::float8 AS preco, disponivel
           FROM produtos WHERE vendedor_id = $1 ORDER BY nome`,
        [id]
      ),
      pool.query(
        `SELECT id, autor, nota, comentario, criado_em
           FROM avaliacoes WHERE vendedor_id = $1 ORDER BY criado_em DESC, id DESC`,
        [id]
      ),
    ]);

    res.json({ ...rows[0], produtos: produtos.rows, avaliacoes: avaliacoes.rows });
  } catch (err) {
    next(err);
  }
}

// Traduz erros do PostgreSQL em respostas HTTP claras.
function traduzirErro(err) {
  if (err.code === '23503') {
    err.status = 400;
    err.message = 'Categoria inexistente';
  }
  return err;
}

// POST /api/vendedores  (admin)
async function criar(req, res, next) {
  try {
    const v = req.vendedor;
    const { rows } = await pool.query(
      `INSERT INTO vendedores (nome, descricao, endereco, categoria_id, latitude, longitude, horario, telefone, foto_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [v.nome, v.descricao, v.endereco, v.categoriaId, v.latitude, v.longitude, v.horario, v.telefone, v.fotoUrl]
    );
    const { rows: novo } = await pool.query(`${SELECT_VENDEDOR} WHERE v.id = $1 GROUP BY v.id, c.id`, [rows[0].id]);
    res.status(201).json(novo[0]);
  } catch (err) {
    next(traduzirErro(err));
  }
}

// PUT /api/vendedores/:id  (admin)
async function atualizar(req, res, next) {
  try {
    const v = req.vendedor;
    const { rowCount } = await pool.query(
      `UPDATE vendedores
          SET nome=$1, descricao=$2, endereco=$3, categoria_id=$4, latitude=$5, longitude=$6, horario=$7, telefone=$8, foto_url=$9
        WHERE id=$10`,
      [v.nome, v.descricao, v.endereco, v.categoriaId, v.latitude, v.longitude, v.horario, v.telefone, v.fotoUrl, req.params.id]
    );
    if (rowCount === 0) {
      const e = new Error('Vendedor não encontrado');
      e.status = 404;
      throw e;
    }
    const { rows } = await pool.query(`${SELECT_VENDEDOR} WHERE v.id = $1 GROUP BY v.id, c.id`, [req.params.id]);
    res.json(rows[0]);
  } catch (err) {
    next(traduzirErro(err));
  }
}

// DELETE /api/vendedores/:id  (admin) - produtos e avaliações saem junto (ON DELETE CASCADE)
async function remover(req, res, next) {
  try {
    const { rowCount } = await pool.query('DELETE FROM vendedores WHERE id = $1', [req.params.id]);
    if (rowCount === 0) {
      const e = new Error('Vendedor não encontrado');
      e.status = 404;
      throw e;
    }
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { listar, obter, criar, atualizar, remover, SELECT_VENDEDOR };
