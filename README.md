# 🎮 PokéManager API

![CI Workflow](https://img.shields.io/github/actions/workflow/status/EdBarros0/API-Pokemon/ci.yml?branch=main)
![Node.js](https://img.shields.io/badge/Node.js-22-green?logo=nodedotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![Coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)

API RESTful para gerenciamento de Treinadores e Pokémons, construída com Clean Architecture ao longo da disciplina de **Desenvolvimento de APIs Modernas**. Ela integra os dados oficiais da [PokéAPI](https://pokeapi.co) e permite que cada treinador monte um time de até 6 Pokémons.

🔗 **URL de Produção:** _(preencher após o deploy no Render)_
📖 **Documentação Swagger:** `<URL de produção>/api/docs`
🩺 **Healthcheck:** `<URL de produção>/health`

## 🛠️ Tecnologias Utilizadas

- Node.js 22 e TypeScript (strict)
- Express 5 com Clean Architecture (domain, application, infrastructure, main)
- Prisma ORM e PostgreSQL
- Zod (validação de payloads e do `.env`)
- JWT, bcrypt, Helmet, CORS e Rate Limiting
- Jest, Supertest e nock
- Pino (logs estruturados)
- Docker multi-stage e Docker Compose
- GitHub Actions (CI)

## 🚀 Como Executar o Projeto Localmente

### Pré-requisitos

- Docker e Docker Compose
- Node.js 22+ e npm (para desenvolvimento e testes)

### Opção 1: tudo via Docker

```bash
# 1. Clone o repositório
git clone https://github.com/EdBarros0/API-Pokemon.git
cd API-Pokemon

# 2. Configure as variáveis de ambiente e gere um JWT_SECRET
cp .env.example .env
#    edite o .env e preencha JWT_SECRET (openssl rand -hex 32) e ADMIN_PASSWORD

# 3. Suba a API e o banco de dados
docker compose up -d

# 4. Acesse a documentação
#    http://localhost:3333/api/docs
```

### Opção 2: API local + banco no Docker (desenvolvimento)

```bash
npm install
docker compose up -d postgres
npx prisma migrate dev     # aplica as migrations
npm run db:seed            # cria o primeiro ADMIN (ADMIN_EMAIL / ADMIN_PASSWORD do .env)
npm run run-dev            # http://localhost:3333
```

> Se a porta 5432 já estiver em uso por um Postgres local, defina `POSTGRES_PORT=5433` no `.env` e ajuste a `DATABASE_URL`.

## 🧪 Testes

```bash
npm run test:unit         # testes unitários (sem banco, em milissegundos)
npm run test:integration  # testes HTTP com Supertest no banco de teste (.env.test)
npm run test:coverage     # suíte completa com relatório em coverage/lcov-report/index.html
```

O banco de teste (`manager_test`) precisa existir no Postgres do Docker:

```bash
docker exec -it manager_postgres createdb -U manager manager_test
```

## ✅ Qualidade

```bash
npm run lint        # ESLint + Prettier (zero warnings)
npm run typecheck   # tsc --noEmit
npm run build       # compila para dist/
```

## 🔐 Autenticação e papéis

| Papel | Permissões |
| --- | --- |
| `TRAINER` | Papel padrão do autocadastro. Gerencia o próprio time e os próprios dados. |
| `GYM_LEADER` | Gerencia o catálogo de Pokémons e promove treinadores (exceto a ADMIN). |
| `ADMIN` | Acesso total: concede ou remove ADMIN e solta Pokémons de qualquer treinador. |

Fluxo: `POST /api/v1/auth/register` → `POST /api/v1/auth/login` (devolve o `accessToken`, com validade de 15 min, e o `refreshToken`, também gravado em cookie HttpOnly) → envie `Authorization: Bearer <accessToken>` nas rotas protegidas → `POST /api/v1/auth/refresh-token` para renovar → `POST /api/v1/auth/logout` para encerrar.

## 📚 Endpoints

| Método | Rota | Acesso |
| --- | --- | --- |
| `POST` | `/api/v1/auth/register` | Público |
| `POST` | `/api/v1/auth/login` | Público (5 tentativas a cada 5 min) |
| `POST` | `/api/v1/auth/refresh-token` | Cookie/refresh token |
| `POST` | `/api/v1/auth/logout` | Autenticado |
| `GET` | `/api/v1/auth/me` | Autenticado |
| `GET` | `/api/v1/me/team` | Autenticado |
| `POST` | `/api/v1/me/team/catch` | Autenticado |
| `DELETE` | `/api/v1/me/team/:captureId` | Dono da captura ou ADMIN |
| `GET` | `/api/v1/pokemons` (`?type=`, `?minLevel=`, `?maxLevel=`) | Público |
| `GET` | `/api/v1/pokemons/search?name=` / `/count` / `/:id` | Público |
| `POST` / `PUT` / `PATCH` / `DELETE` | `/api/v1/pokemons...` | GYM_LEADER ou ADMIN |
| `GET` | `/api/v1/trainers`, `/search`, `/:id` | Público |
| `POST` | `/api/v1/trainers` | GYM_LEADER ou ADMIN |
| `PUT` | `/api/v1/trainers/:id` | Próprio treinador ou ADMIN |
| `PATCH` | `/api/v1/trainers/:id/role` | GYM_LEADER ou ADMIN |
| `POST` | `/api/v1/trainers/:trainerId/captures` | Próprio treinador ou ADMIN |
| `GET` | `/api/v1/trainers/:trainerId/team` | Público |
| `GET` | `/api/v1/pokeapi/pokemons/:idOrName` | Público |
| `GET` | `/health` | Público |

## 🐳 Produção

```bash
docker build -t pokemanager-api:prod .                       # imagem multi-stage (~150 MB comprimida)
docker compose -f docker-compose.prod.yml up --build -d       # simulação local de produção
```

O container roda como usuário `node` (não-root), aplica as migrations (`prisma migrate deploy`) ao iniciar e encerra com segurança ao receber `SIGTERM` (graceful shutdown).
