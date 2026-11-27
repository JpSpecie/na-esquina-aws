-- Para quem JA criou o banco antes: adiciona a coluna de foto do vendedor.
-- Uso: psql -U postgres -d naesquina -f database/migracao_foto_url.sql
-- (pode rodar mais de uma vez sem problema)
ALTER TABLE vendedores ADD COLUMN IF NOT EXISTS foto_url VARCHAR(500);
