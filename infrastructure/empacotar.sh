#!/bin/bash
# Gera naesquina.tar.gz (backend + site compilado + SQL) para enviar ao S3.
# Rode a partir da pasta NaEsquina:  bash infrastructure/empacotar.sh
set -e
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
cd "$RAIZ"

echo "1/4 Compilando o front-end..."
(cd frontend && npm install && npm run build)

echo "2/4 Copiando o site para backend/public..."
rm -rf backend/public
mkdir -p backend/public
cp -r frontend/dist/frontend/browser/. backend/public/

echo "3/4 Instalando dependencias de producao do backend..."
(cd backend && npm install --omit=dev)

echo "4/4 Criando o pacote..."
tar -czf naesquina.tar.gz backend/src backend/package.json backend/node_modules backend/public database
ls -lh naesquina.tar.gz
echo "Pronto. Envie naesquina.tar.gz para o bucket S3 (nao inclui o .env nem segredos)."
