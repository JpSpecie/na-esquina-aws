-- NaEsquina - Esquema do banco de dados (PostgreSQL)
-- Uso: psql -U postgres -d naesquina -f database/schema.sql

DROP TABLE IF EXISTS pedido_itens CASCADE;
DROP TABLE IF EXISTS pedidos CASCADE;
DROP TABLE IF EXISTS usuarios CASCADE;
DROP TABLE IF EXISTS avaliacoes CASCADE;
DROP TABLE IF EXISTS produtos CASCADE;
DROP TABLE IF EXISTS vendedores CASCADE;
DROP TABLE IF EXISTS categorias CASCADE;

CREATE TABLE categorias (
    id         SERIAL PRIMARY KEY,
    nome       VARCHAR(60) NOT NULL UNIQUE,
    icone      VARCHAR(10)
);

CREATE TABLE vendedores (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(120) NOT NULL,
    descricao     TEXT,
    endereco      VARCHAR(200),
    categoria_id  INTEGER NOT NULL REFERENCES categorias(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    latitude      NUMERIC(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude     NUMERIC(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    horario       VARCHAR(80),
    telefone      VARCHAR(20),
    foto_url      VARCHAR(500),
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE produtos (
    id            SERIAL PRIMARY KEY,
    vendedor_id   INTEGER NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
    nome          VARCHAR(120) NOT NULL,
    descricao     TEXT,
    preco         NUMERIC(8,2) NOT NULL CHECK (preco >= 0),
    disponivel    BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE avaliacoes (
    id            SERIAL PRIMARY KEY,
    vendedor_id   INTEGER NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
    autor         VARCHAR(80) NOT NULL,
    nota          SMALLINT NOT NULL CHECK (nota BETWEEN 1 AND 5),
    comentario    TEXT,
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Contas de acesso ao site. papel 'vendedor' fica ligado a um negócio (vendedores).
CREATE TABLE usuarios (
    id            SERIAL PRIMARY KEY,
    nome          VARCHAR(80)  NOT NULL,
    email         VARCHAR(120) NOT NULL UNIQUE,
    senha_hash    VARCHAR(100) NOT NULL,
    papel         VARCHAR(10)  NOT NULL DEFAULT 'cliente' CHECK (papel IN ('cliente','vendedor')),
    vendedor_id   INTEGER REFERENCES vendedores(id) ON DELETE SET NULL,
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Um pedido é de um cliente para um vendedor (carrinho com vários vendedores gera vários pedidos).
CREATE TABLE pedidos (
    id            SERIAL PRIMARY KEY,
    usuario_id    INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    vendedor_id   INTEGER NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
    total         NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status        VARCHAR(12) NOT NULL DEFAULT 'recebido'
                  CHECK (status IN ('recebido','preparando','pronto','entregue','cancelado')),
    observacao    VARCHAR(200),
    criado_em     TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Nome e preço são copiados para o item: o histórico não muda se o vendedor editar ou excluir o produto.
CREATE TABLE pedido_itens (
    id            SERIAL PRIMARY KEY,
    pedido_id     INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    produto_id    INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
    nome          VARCHAR(120) NOT NULL,
    preco_unit    NUMERIC(8,2) NOT NULL CHECK (preco_unit >= 0),
    quantidade    SMALLINT NOT NULL CHECK (quantidade BETWEEN 1 AND 20)
);

CREATE INDEX idx_pedidos_usuario      ON pedidos(usuario_id);
CREATE INDEX idx_pedidos_vendedor     ON pedidos(vendedor_id);
CREATE INDEX idx_pedido_itens_pedido  ON pedido_itens(pedido_id);
CREATE INDEX idx_vendedores_categoria ON vendedores(categoria_id);
CREATE INDEX idx_vendedores_nome      ON vendedores(LOWER(nome));
CREATE INDEX idx_produtos_vendedor    ON produtos(vendedor_id);
CREATE INDEX idx_avaliacoes_vendedor  ON avaliacoes(vendedor_id);
