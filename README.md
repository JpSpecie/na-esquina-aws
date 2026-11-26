# NaEsquina

Aplicação Web que ajuda usuários a encontrar vendedores de comida de rua próximos.
Projeto da disciplina Projeto de Infraestrutura e Arquiteturas para Suporte às Aplicações (UNISUAM).

Arquitetura: Angular (front-end) + Node.js/Express (API REST) + PostgreSQL, hospedada na AWS.

## Estrutura

```
NaEsquina/
├── frontend/         Angular 22 (standalone) + MapLibre GL JS
├── backend/          API Node.js + Express
├── database/         schema.sql e seed.sql
├── infrastructure/   Templates CloudFormation (Dia 4)
└── README.md
```

## Rodar localmente

1. Banco (uma vez só). No Windows, defina a codificação antes do seed:
   ```cmd
   set PGCLIENTENCODING=UTF8
   psql -U postgres -c "CREATE DATABASE naesquina;"
   psql -U postgres -d naesquina -f database/schema.sql
   psql -U postgres -d naesquina -f database/seed.sql
   ```
2. API (terminal 1):
   ```cmd
   cd backend
   copy .env.example .env
   npm install
   npm start
   ```
3. Front-end (terminal 2):
   ```cmd
   cd frontend
   npm install
   npm start
   ```
   Abra http://localhost:4200

## Endpoints da API

| Método | Rota                              | Descrição                                          |
|--------|-----------------------------------|----------------------------------------------------|
| GET    | /health                           | Health check do ALB                                |
| GET    | /health/db                        | Testa a conexão com o PostgreSQL                   |
| GET    | /api/categorias                   | Lista categorias                                   |
| GET    | /api/vendedores?q=texto&categoria=ID | Lista vendedores (busca por nome e filtro)      |
| GET    | /api/vendedores/:id               | Vendedor com cardápio e avaliações                 |
| GET    | /api/vendedores/:id/avaliacoes    | Avaliações do vendedor                             |
| POST   | /api/vendedores/:id/avaliacoes    | Envia avaliação `{autor, nota 1-5, comentario}`    |
| GET    | /api/avaliacoes?vendedor_id=ID    | Consulta avaliações                                |
| POST   | /api/avaliacoes                   | Envia avaliação (inclui `vendedor_id` no corpo)    |

Rotas administrativas (exigem o cabeçalho `x-admin-key` com o valor de `ADMIN_KEY` do `.env`):

| Método | Rota                              | Descrição                                          |
|--------|-----------------------------------|----------------------------------------------------|
| GET    | /api/admin/verificar              | Confere a chave                                    |
| POST   | /api/vendedores                   | Cadastra vendedor                                  |
| PUT    | /api/vendedores/:id               | Edita vendedor                                     |
| DELETE | /api/vendedores/:id               | Exclui vendedor (e produtos/avaliações dele)       |
| POST   | /api/vendedores/:id/produtos      | Cadastra produto no cardápio                       |
| PUT    | /api/produtos/:id                 | Edita produto                                      |
| DELETE | /api/produtos/:id                 | Exclui produto                                     |
| DELETE | /api/avaliacoes/:id               | Exclui avaliação (moderação)                       |

## Área administrativa

Acesse http://localhost:4200/admin e digite a `ADMIN_KEY` do `backend/.env`.
Sem chave configurada no servidor, as rotas administrativas respondem 503. Em produção use uma chave longa e aleatória.

## Testes da API

Com a API rodando e o banco populado:
```bash
bash backend/tests/test_api.sh http://localhost:3000 SUA_ADMIN_KEY
```
O script cria, edita e apaga seus próprios registros (não altera os dados do seed) e mostra OK/FALHOU por teste.

## Site e API juntos (produção)

Depois de `npm run build` no front-end, o Express serve automaticamente `frontend/dist/frontend/browser`
(ou a pasta `backend/public`, ou o caminho em `FRONTEND_DIR`). Assim a EC2 publica site e API na mesma porta.

## Decisões

- Fontes (Fraunces e Hanken Grotesk) vêm do pacote npm, sem chamada ao Google Fonts.
- O mapa usa tiles do OpenStreetMap por enquanto. Na etapa da AWS, troca-se `MAP_STYLE` em
  `frontend/src/app/config.ts` pelo estilo do Amazon Location Service.
- O worker do MapLibre é copiado para o site pelo `angular.json` (seção `assets`).
