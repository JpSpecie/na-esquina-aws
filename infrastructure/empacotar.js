// Gera naesquina.tar.gz sem precisar do programa "tar" do Windows.
// Uso (dentro da pasta NaEsquina, depois de compilar o site e instalar o backend):
//   cd infrastructure && npm install tar && cd ..
//   node infrastructure/empacotar.js
const fs = require('fs');
const path = require('path');
const tar = require('tar');

const raiz = path.resolve(__dirname, '..');
const itens = ['backend/src', 'backend/package.json', 'backend/node_modules', 'backend/public', 'database'];

const faltando = itens.filter((i) => !fs.existsSync(path.join(raiz, i)));
if (faltando.length) {
  console.error('Faltam estas pastas/arquivos (rode antes os passos de compilar o site e instalar o backend):');
  faltando.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}

const saida = path.join(raiz, 'naesquina.tar.gz');
tar.c({ gzip: true, file: saida, cwd: raiz, portable: true }, itens).then(() => {
  const mb = (fs.statSync(saida).size / 1024 / 1024).toFixed(1);
  console.log(`Pronto: ${saida} (${mb} MB)`);
});
