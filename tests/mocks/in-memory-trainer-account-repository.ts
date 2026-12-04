import type { TrainerAccount, TrainerRole } from '@domain/entities/TrainerAccount';
import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';

export class InMemoryTrainerAccountRepository implements ITrainerAccountRepository {
  public accounts: TrainerAccount[] = [];

  async findByEmail(email: string): Promise<TrainerAccount | null> {
    return this.accounts.find((account) => account.email === email) ?? null;
  }

  async findById(id: string): Promise<TrainerAccount | null> {
    return this.accounts.find((account) => account.id === id) ?? null;
  }

  async create(account: TrainerAccount): Promise<TrainerAccount> {
    this.accounts.push(account);
    return account;
  }

  async updateRole(id: string, role: TrainerRole): Promise<void> {
    const account = this.accounts.find((stored) => stored.id === id);
    account?.changeRole(role);
  }
}
