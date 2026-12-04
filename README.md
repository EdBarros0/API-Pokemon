# PokéManager API

![CI](https://img.shields.io/github/actions/workflow/status/EdBarros0/API-Pokemon/ci.yml?branch=main)

API REST para cadastrar treinadores e montar times de Pokémon (até 6 por treinador), usando os dados oficiais da [PokéAPI](https://pokeapi.co). O projeto foi feito em etapas ao longo da disciplina e segue Clean Architecture.

Produção: https://pokemanager-api-fofp.onrender.com (documentação em [/api/docs](https://pokemanager-api-fofp.onrender.com/api/docs)). Está no plano gratuito do Render, então a primeira requisição depois de um tempo parado pode levar uns 50 segundos.

## Stack

Node.js 22, TypeScript, Express 5, Prisma + PostgreSQL, Zod, JWT/bcrypt, Jest + Supertest, Pino, Docker e GitHub Actions.

## Rodando localmente

Precisa de Node 22+ e Docker.

```bash
cp .env.example .env        # preencher JWT_SECRET (openssl rand -hex 32) e ADMIN_PASSWORD
npm install
docker compose up -d postgres
npx prisma migrate dev
npm run db:seed             # cria o usuário admin definido no .env
npm run run-dev
```

A API sobe em `http://localhost:3333` e a documentação do Swagger fica em `/api/docs`.

Se a porta 5432 já estiver ocupada por outro Postgres, mude `POSTGRES_PORT` e a `DATABASE_URL` no `.env` (eu uso a 5433).

Para subir tudo pelo Docker, API e banco juntos:

```bash
docker compose up -d
```

## Testes

Os testes de integração usam um banco separado, o `manager_test`, que precisa ser criado uma vez:

```bash
docker exec -it manager_postgres createdb -U manager manager_test
```

Depois:

```bash
npm run test:unit         # só regras de negócio, sem banco
npm run test:integration  # rotas HTTP com banco de teste
npm run test:coverage     # tudo, com relatório de cobertura
```

Também tem `npm run lint`, `npm run typecheck` e `npm run build`. O CI roda tudo isso a cada push.

## Autenticação

O cadastro é feito em `POST /api/v1/auth/register` e o login em `POST /api/v1/auth/login`. O login devolve um access token (válido por 15 min) e um refresh token, que também vai num cookie HttpOnly. Nas rotas protegidas, envie o header `Authorization: Bearer <token>`.

Existem três papéis:

- `TRAINER`: padrão de quem se cadastra; mexe no próprio time e nos próprios dados.
- `GYM_LEADER`: também gerencia o catálogo de Pokémons e pode promover treinadores.
- `ADMIN`: acesso total, e é o único que pode dar ou tirar o papel de ADMIN.

## Rotas

| Método                   | Rota                                            | Acesso                                        |
| ------------------------ | ----------------------------------------------- | --------------------------------------------- |
| POST                     | `/api/v1/auth/register`                         | público                                       |
| POST                     | `/api/v1/auth/login`                            | público (limite de 5 tentativas a cada 5 min) |
| POST                     | `/api/v1/auth/refresh-token`                    | refresh token                                 |
| POST                     | `/api/v1/auth/logout`                           | logado                                        |
| GET                      | `/api/v1/auth/me`                               | logado                                        |
| GET                      | `/api/v1/me/team`                               | logado                                        |
| POST                     | `/api/v1/me/team/catch`                         | logado                                        |
| DELETE                   | `/api/v1/me/team/:captureId`                    | dono da captura ou ADMIN                      |
| GET                      | `/api/v1/pokemons`, `/search`, `/count`, `/:id` | público                                       |
| POST, PUT, PATCH, DELETE | `/api/v1/pokemons/...`                          | GYM_LEADER ou ADMIN                           |
| GET                      | `/api/v1/trainers`, `/search`, `/:id`           | público                                       |
| POST                     | `/api/v1/trainers`                              | GYM_LEADER ou ADMIN                           |
| PUT                      | `/api/v1/trainers/:id`                          | o próprio treinador ou ADMIN                  |
| PATCH                    | `/api/v1/trainers/:id/role`                     | GYM_LEADER ou ADMIN                           |
| POST                     | `/api/v1/trainers/:trainerId/captures`          | o próprio treinador ou ADMIN                  |
| GET                      | `/api/v1/trainers/:trainerId/team`              | público                                       |
| GET                      | `/api/v1/pokeapi/pokemons/:idOrName`            | público                                       |
| GET                      | `/health`                                       | público                                       |

## Produção

O `Dockerfile` usa build em três estágios e roda com o usuário `node`. Ao iniciar, o container aplica as migrations e, ao receber SIGTERM, encerra as conexões antes de sair. Para simular produção localmente:

```bash
docker compose -f docker-compose.prod.yml up --build -d
```

O deploy é feito no Render pelo `render.yaml`, que cria a API e o banco. No painel: New > Blueprint, escolher o repositório e confirmar. Cada push na `main` gera um novo deploy. O `JWT_SECRET` é gerado pelo próprio Render. O admin é criado rodando o seed uma vez, com a URL externa do banco:

```bash
DATABASE_URL="<External Database URL>" ADMIN_PASSWORD="<senha>" npm run db:seed
```
