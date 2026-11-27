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

## Login, vendedores e carrinho

- Para usar o site é preciso **criar conta** (`/cadastro`) e **entrar** (`/entrar`). Só `/health`, `/api/auth/*` e `/api/categorias` são abertas.
- Conta **cliente**: vê os vendedores, monta o carrinho, finaliza o pedido (pagamento direto ao vendedor, na retirada), acompanha e cancela pedidos (enquanto "Recebido") e avalia.
- Conta **vendedor**: ao se cadastrar já cria o seu negócio. No **Meu negócio** (`/painel`) cria, edita, marca como indisponível e **exclui itens** do cardápio, vê e atende os pedidos recebidos e edita os dados do ponto.
- Segurança: senha com bcrypt, login por token JWT (8 h), limite de tentativas por IP, cada vendedor só mexe no próprio negócio, e o **preço do pedido é sempre recalculado no servidor**.
- `JWT_SECRET` é obrigatório no `backend/.env` (texto longo e aleatório). Sem ele o login fica desativado.
- Banco já existente? Rode `database/migracao_login_carrinho.sql` (não apaga nada).

## Endpoints da API

Todas exigem `Authorization: Bearer <token>`, exceto `/health`, `/api/auth/*` e `/api/categorias`.

| Método | Rota                              | Descrição                                          |
|--------|-----------------------------------|----------------------------------------------------|
| POST   | /api/auth/registro                | Cria conta `{nome, email, senha, papel, negocio?}` |
| POST   | /api/auth/login                   | Entra `{email, senha}` e recebe o token            |
| GET    | /api/auth/eu                      | Conta do token atual                               |
| POST   | /api/pedidos                      | Finaliza o carrinho `{itens:[{produto_id,quantidade}], observacao}` |
| GET    | /api/pedidos                      | Minhas compras                                     |
| PATCH  | /api/pedidos/:id/cancelar         | Cancela (só se ainda "recebido")                   |
| GET/PUT| /api/meu-negocio                  | Vendedor: ver/editar o próprio negócio             |
| POST   | /api/meu-negocio/produtos         | Vendedor: cria item                                |
| PUT/DELETE | /api/meu-negocio/produtos/:id | Vendedor: edita/exclui item (só os dele)           |
| GET    | /api/meu-negocio/pedidos          | Vendedor: pedidos recebidos                        |
| PATCH  | /api/meu-negocio/pedidos/:id      | Vendedor: muda status `{status}`                   |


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
bash backend/tests/test_login_carrinho.sh http://localhost:3000
```
Os scripts criam contas e registros de teste próprios (não alteram os dados do seed; as contas de teste ficam no banco) e mostra OK/FALHOU por teste.

## Site e API juntos (produção)

Depois de `npm run build` no front-end, o Express serve automaticamente `frontend/dist/frontend/browser`
(ou a pasta `backend/public`, ou o caminho em `FRONTEND_DIR`). Assim a EC2 publica site e API na mesma porta.

## Decisões

- Fontes (Fraunces e Hanken Grotesk) vêm do pacote npm, sem chamada ao Google Fonts.
- O mapa usa tiles do OpenStreetMap por enquanto. Na etapa da AWS, troca-se `MAP_STYLE` em
  `frontend/src/app/config.ts` pelo estilo do Amazon Location Service.
- O worker do MapLibre é copiado para o site pelo `angular.json` (seção `assets`).

## Fotos dos cards

Cada vendedor pode ter uma foto (campo "URL da foto" em /admin: um endereço `https://...` ou um arquivo
do site como `/img/vendedores/zé.jpg`). Sem foto do vendedor, o card usa a da categoria
(`frontend/public/img/categorias/`, veja o LEIA-ME.txt de lá) e, por último, o emoji.

Banco já criado antes desta versão? Rode uma vez: `psql -U postgres -d naesquina -f database/migracao_foto_url.sql`
