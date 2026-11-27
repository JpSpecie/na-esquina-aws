const pool = require('../config/db');

function erro(status, mensagem) {
  const e = new Error(mensagem);
  e.status = status;
  return e;
}

// Pedido com itens, vendedor e (para o vendedor) nome do cliente.
const SELECT_PEDIDOS = `
  SELECT p.id, p.vendedor_id, v.nome AS vendedor, u.nome AS cliente,
         p.total::float8 AS total, p.status, p.observacao, p.criado_em,
         COALESCE(json_agg(json_build_object(
           'nome', i.nome, 'preco_unit', i.preco_unit::float8, 'quantidade', i.quantidade
         ) ORDER BY i.id) FILTER (WHERE i.id IS NOT NULL), '[]') AS itens
    FROM pedidos p
    JOIN vendedores v ON v.id = p.vendedor_id
    JOIN usuarios u ON u.id = p.usuario_id
    LEFT JOIN pedido_itens i ON i.pedido_id = p.id`;

// POST /api/pedidos
// Os preços vêm SEMPRE do banco (o navegador só diz qual produto e quantos).
async function criar(req, res, next) {
  const { itens, observacao } = req.pedido;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: produtos } = await client.query(
      'SELECT id, vendedor_id, nome, preco, disponivel FROM produtos WHERE id = ANY($1::int[])',
      [itens.map((i) => i.produtoId)]
    );
    const porId = new Map(produtos.map((p) => [p.id, p]));
    const grupos = new Map(); // vendedor_id -> linhas
    for (const it of itens) {
      const p = porId.get(it.produtoId);
      if (!p) throw erro(400, 'Um dos produtos não existe mais. Atualize o carrinho');
      if (!p.disponivel) throw erro(400, `"${p.nome}" está indisponível no momento`);
      if (p.vendedor_id === req.usuario.vendedor_id) throw erro(400, 'Você não pode comprar do seu próprio negócio');
      if (!grupos.has(p.vendedor_id)) grupos.set(p.vendedor_id, []);
      grupos.get(p.vendedor_id).push({ ...p, quantidade: it.quantidade, centavos: Math.round(Number(p.preco) * 100) });
    }

    const ids = [];
    for (const [vendedorId, linhas] of grupos) {
      const totalCent = linhas.reduce((s, l) => s + l.centavos * l.quantidade, 0);
      const { rows } = await client.query(
        `INSERT INTO pedidos (usuario_id, vendedor_id, total, observacao)
         VALUES ($1,$2,$3,$4) RETURNING id`,
        [req.usuario.id, vendedorId, totalCent / 100, observacao]
      );
      for (const l of linhas) {
        await client.query(
          `INSERT INTO pedido_itens (pedido_id, produto_id, nome, preco_unit, quantidade)
           VALUES ($1,$2,$3,$4,$5)`,
          [rows[0].id, l.id, l.nome, l.centavos / 100, l.quantidade]
        );
      }
      ids.push(rows[0].id);
    }
    await client.query('COMMIT');

    const { rows: criados } = await pool.query(
      `${SELECT_PEDIDOS} WHERE p.id = ANY($1::int[]) GROUP BY p.id, v.nome, u.nome ORDER BY p.id`,
      [ids]
    );
    res.status(201).json(criados);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
}

// GET /api/pedidos  (compras da pessoa logada)
async function meus(req, res, next) {
  try {
    const { rows } = await pool.query(
      `${SELECT_PEDIDOS} WHERE p.usuario_id = $1 GROUP BY p.id, v.nome, u.nome ORDER BY p.criado_em DESC, p.id DESC LIMIT 100`,
      [req.usuario.id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/pedidos/:id/cancelar  (só enquanto o vendedor não começou a preparar)
async function cancelar(req, res, next) {
  try {
    const { rows } = await pool.query(
      `UPDATE pedidos SET status = 'cancelado'
        WHERE id = $1 AND usuario_id = $2 AND status = 'recebido' RETURNING id`,
      [req.params.id, req.usuario.id]
    );
    if (rows.length === 0) throw erro(409, 'Este pedido não pode mais ser cancelado');
    const { rows: p } = await pool.query(`${SELECT_PEDIDOS} WHERE p.id = $1 GROUP BY p.id, v.nome, u.nome`, [req.params.id]);
    res.json(p[0]);
  } catch (err) {
    next(err);
  }
}

// GET /api/meu-negocio/pedidos  (pedidos recebidos pelo vendedor)
async function recebidos(req, res, next) {
  try {
    const { rows } = await pool.query(
      `${SELECT_PEDIDOS} WHERE p.vendedor_id = $1 GROUP BY p.id, v.nome, u.nome ORDER BY p.criado_em DESC, p.id DESC LIMIT 100`,
      [req.usuario.vendedor_id]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
}

// PATCH /api/meu-negocio/pedidos/:id  { status }
async function mudarStatus(req, res, next) {
  try {
    const { rows } = await pool.query(
      `UPDATE pedidos SET status = $1 WHERE id = $2 AND vendedor_id = $3 RETURNING id`,
      [req.status, req.params.id, req.usuario.vendedor_id]
    );
    if (rows.length === 0) throw erro(404, 'Pedido não encontrado');
    const { rows: p } = await pool.query(`${SELECT_PEDIDOS} WHERE p.id = $1 GROUP BY p.id, v.nome, u.nome`, [req.params.id]);
    res.json(p[0]);
  } catch (err) {
    next(err);
  }
}

module.exports = { criar, meus, cancelar, recebidos, mudarStatus };
