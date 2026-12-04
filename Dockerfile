# ==============================================================================
# ESTÁGIO 1: Dependências de Produção (deps)
# ==============================================================================
FROM node:22-alpine AS deps
WORKDIR /app
# OpenSSL é exigido pelos motores nativos do Prisma no Alpine Linux
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# ==============================================================================
# ESTÁGIO 2: Compilação e Geração de Artefatos (builder)
# ==============================================================================
FROM node:22-alpine AS builder
WORKDIR /app
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY scripts ./scripts
COPY prisma ./prisma
COPY src ./src
# Gera o Prisma Client (motor musl para o Alpine) e compila TS -> JS em dist/
RUN npx prisma generate && npm run build

# ==============================================================================
# ESTÁGIO 3: Imagem Final de Execução (runner)
# ==============================================================================
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3333
RUN apk add --no-cache openssl

# Apenas o necessário, já pertencente ao usuário não-root "node"
COPY --chown=node:node --from=deps /app/node_modules ./node_modules
COPY --chown=node:node --from=builder /app/dist ./dist
COPY --chown=node:node --from=builder /app/prisma ./prisma
COPY --chown=node:node package.json ./

USER node

EXPOSE 3333

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- http://localhost:3333/health || exit 1

# Aplica as migrations pendentes e inicia o servidor compilado.
# "exec" faz o Node virar o PID 1 e receber o SIGTERM (graceful shutdown).
CMD ["sh", "-c", "npx prisma migrate deploy && exec node dist/main/server.js"]
