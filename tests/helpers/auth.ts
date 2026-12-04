import request from 'supertest';
import { hash } from 'bcryptjs';
import type { Express } from 'express';
import type { TrainerRole } from '@domain/entities/TrainerAccount';
import { prisma } from '@infrastructure/database/prisma/client';

export interface LoggedTrainer {
  id: string;
  accessToken: string;
  refreshToken: string;
  cookie: string;
}

export async function registerAndLogin(
  app: Express,
  data: { name: string; email: string; city?: string; password?: string },
): Promise<LoggedTrainer> {
  const password = data.password ?? 'senhaSegura123';
  await request(app)
    .post('/api/v1/auth/register')
    .send({ name: data.name, email: data.email, city: data.city ?? 'Pallet', password })
    .expect(201);

  return login(app, data.email, password);
}

export async function login(app: Express, email: string, password: string): Promise<LoggedTrainer> {
  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200);

  const setCookie = response.headers['set-cookie'] as unknown as string[];
  return {
    id: response.body.data.trainer.id,
    accessToken: response.body.data.accessToken,
    refreshToken: response.body.data.refreshToken,
    cookie: setCookie[0]?.split(';')[0] ?? '',
  };
}

// Cria um treinador com papel privilegiado direto no banco (equivalente ao seed).
export async function createPrivilegedAndLogin(
  app: Express,
  role: TrainerRole,
  email = `${role.toLowerCase()}@pokemanager.com`,
): Promise<LoggedTrainer> {
  const password = 'senhaSegura123';
  await prisma.trainer.create({
    data: {
      name: `Treinador ${role}`,
      email,
      city: 'Indigo',
      role,
      password: await hash(password, 4),
    },
  });
  return login(app, email, password);
}
