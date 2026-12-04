import type { TrainerAccount } from '@domain/entities/TrainerAccount';
import type { TrainerProfileDTO } from '@application/dtos/TrainerProfileDTO';

export function toTrainerProfile(account: TrainerAccount): TrainerProfileDTO {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    city: account.city,
    role: account.role,
    createdAt: account.createdAt,
  };
}
