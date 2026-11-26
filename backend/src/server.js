require('dotenv').config();
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');

const healthRoutes = require('./routes/healthRoutes');
const vendedoresRoutes = require('./routes/vendedoresRoutes');
const categoriasRoutes = require('./routes/categoriasRoutes');
const avaliacoesRoutes = require('./routes/avaliacoesRoutes');
const produtosRoutes = require('./routes/produtosRoutes');
const adminRoutes = require('./routes/adminRoutes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1); // atrás do ALB

// Cabeçalhos básicos de segurança (também reduzem alertas do OWASP ZAP).
app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '100kb' }));

// /health fica na raiz (usado pelo ALB)
app.use('/', healthRoutes);
app.use('/api/vendedores', vendedoresRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/avaliacoes', avaliacoesRoutes);
app.use('/api/produtos', produtosRoutes);
app.use('/api/admin', adminRoutes);

// API desconhecida devolve JSON 404 (não cai no front-end)
app.use('/api', notFound);

// Em produção o Express também serve o site Angular (mesma origem da API).
// Procura o build em FRONTEND_DIR, em backend/public ou em frontend/dist.
const candidatos = [
  process.env.FRONTEND_DIR,
  path.join(__dirname, '..', 'public'),
  path.join(__dirname, '..', '..', 'frontend', 'dist', 'frontend', 'browser'),
].filter(Boolean);
const pastaSite = candidatos.find((p) => fs.existsSync(path.join(p, 'index.html')));
if (pastaSite) {
  app.use(express.static(pastaSite, { maxAge: '1h', index: false }));
  app.get('*', (req, res) => res.sendFile(path.join(pastaSite, 'index.html')));
  console.log(`Servindo o site a partir de ${pastaSite}`);
}

app.use(notFound);
app.use(errorHandler);

app.listen(PORT, '0.0.0.0', () => {
  console.log(`NaEsquina API rodando na porta ${PORT}`);
});
