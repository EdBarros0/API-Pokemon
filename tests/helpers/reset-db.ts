import { prisma } from '@infrastructure/database/prisma/client';

// Limpa as tabelas respeitando as chaves estrangeiras, garantindo testes independentes.
export async function resetDatabase(): Promise<void> {
  await prisma.$transaction([
    prisma.refreshToken.deleteMany(),
    prisma.capture.deleteMany(),
    prisma.pokemon.deleteMany(),
    prisma.trainer.deleteMany(),
  ]);
}

export { prisma };
