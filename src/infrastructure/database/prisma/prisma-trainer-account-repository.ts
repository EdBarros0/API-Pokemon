import {
  TrainerAccount,
  type TrainerRole,
} from '@domain/entities/TrainerAccount';
import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import { prisma } from './client';

// O client omite "password" globalmente; aqui ele é pedido de volta de forma explícita,
// porque este é o único repositório que precisa do hash (login).
const withPassword = { password: false } as const;

type TrainerAccountRow = {
  id: string;
  name: string;
  email: string;
  city: string;
  password: string | null;
  role: TrainerRole;
  createdAt: Date;
};

function toDomain(row: TrainerAccountRow): TrainerAccount {
  return TrainerAccount.restore({
    id: row.id,
    name: row.name,
    email: row.email,
    city: row.city,
    password: row.password,
    role: row.role,
    createdAt: row.createdAt,
  });
}

export class PrismaTrainerAccountRepository implements ITrainerAccountRepository {
  async findByEmail(email: string): Promise<TrainerAccount | null> {
    const row = await prisma.trainer.findUnique({ where: { email }, omit: withPassword });
    return row ? toDomain(row) : null;
  }

  async findById(id: string): Promise<TrainerAccount | null> {
    const row = await prisma.trainer.findUnique({ where: { id }, omit: withPassword });
    return row ? toDomain(row) : null;
  }

  async create(account: TrainerAccount): Promise<TrainerAccount> {
    const row = await prisma.trainer.create({
      data: {
        id: account.id,
        name: account.name,
        email: account.email,
        city: account.city,
        password: account.password,
        role: account.role,
        createdAt: account.createdAt,
      },
      omit: withPassword,
    });
    return toDomain(row);
  }

  async updateRole(id: string, role: TrainerRole): Promise<void> {
    await prisma.trainer.update({ where: { id }, data: { role } });
  }
}
