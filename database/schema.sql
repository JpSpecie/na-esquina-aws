-- NaEsquina - Esquema do banco de dados (PostgreSQL)
-- Uso: psql -U postgres -d naesquina -f database/schema.sql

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

CREATE INDEX idx_vendedores_categoria ON vendedores(categoria_id);
CREATE INDEX idx_vendedores_nome      ON vendedores(LOWER(nome));
CREATE INDEX idx_produtos_vendedor    ON produtos(vendedor_id);
CREATE INDEX idx_avaliacoes_vendedor  ON avaliacoes(vendedor_id);
