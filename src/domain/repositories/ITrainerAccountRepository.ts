import type { TrainerAccount, TrainerRole } from '@domain/entities/TrainerAccount';

export interface ITrainerAccountRepository {
  findByEmail(email: string): Promise<TrainerAccount | null>;
  findById(id: string): Promise<TrainerAccount | null>;
  create(account: TrainerAccount): Promise<TrainerAccount>;
  updateRole(id: string, role: TrainerRole): Promise<void>;
}
