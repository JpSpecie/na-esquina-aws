-- NaEsquina - Migração: login/cadastro, painel do vendedor e carrinho de compras.
-- Para quem JÁ tem o banco criado e NÃO quer perder os dados.
-- Pode rodar mais de uma vez (não apaga nada).
-- Uso: psql -U postgres -d naesquina -f database/migracao_login_carrinho.sql

-- (garante a coluna da foto, caso ainda não exista)
ALTER TABLE vendedores ADD COLUMN IF NOT EXISTS foto_url VARCHAR(500);

CREATE TABLE IF NOT EXISTS usuarios (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(80)  NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    senha_hash    VARCHAR(100) NOT NULL,
    papel         VARCHAR(10)  NOT NULL DEFAULT 'cliente' CHECK (papel IN ('cliente','vendedor')),
    vendedor_id   INTEGER REFERENCES vendedores(id) ON DELETE SET NULL,
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedidos (
    id            SERIAL PRIMARY KEY,
    usuario_id    INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    vendedor_id   INTEGER NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
    total         NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status        VARCHAR(12) NOT NULL DEFAULT 'recebido'
                  CHECK (status IN ('recebido','preparando','pronto','entregue','cancelado')),
    observacao    VARCHAR(200),
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pedido_itens (
    id            SERIAL PRIMARY KEY,
    pedido_id     INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    produto_id    INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
    nome          VARCHAR(120) NOT NULL,
    preco_unit    NUMERIC(8,2) NOT NULL CHECK (preco_unit >= 0),
    quantidade    SMALLINT NOT NULL CHECK (quantidade BETWEEN 1 AND 20)
);

CREATE INDEX IF NOT EXISTS idx_pedidos_usuario     ON pedidos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_vendedor    ON pedidos(vendedor_id);
CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido ON pedido_itens(pedido_id);
