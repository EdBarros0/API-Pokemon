// src/infrastructure/database/prisma/client.ts
import { PrismaClient } from '../../../generated/prisma/client';

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
  // Entrega 3: o hash da senha nunca sai do banco por padrão. Só o
  // PrismaTrainerAccountRepository pede o campo de volta, para validar o login.
  omit: { trainer: { password: true } },
});
