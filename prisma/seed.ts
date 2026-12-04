import { hash } from 'bcryptjs';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { PrismaClient } from '../src/generated/prisma/client';

if (existsSync('.env')) loadEnvFile();

// Cria (ou promove) o primeiro ADMIN. Sem ele ninguém consegue alterar papéis.
async function main(): Promise<void> {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password || password.length < 8) {
    throw new Error('Defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 8 caracteres) no .env');
  }

  const prisma = new PrismaClient();
  try {
    const hashedPassword = await hash(password, 10);
    const admin = await prisma.trainer.upsert({
      where: { email },
      update: { role: 'ADMIN', password: hashedPassword },
      create: {
        name: process.env.ADMIN_NAME ?? 'Administrador',
        email,
        city: process.env.ADMIN_CITY ?? 'Pallet',
        password: hashedPassword,
        role: 'ADMIN',
      },
    });
    console.warn(`✅ Administrador pronto: ${admin.email}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error('❌ Falha ao executar o seed:', error);
  process.exit(1);
});
