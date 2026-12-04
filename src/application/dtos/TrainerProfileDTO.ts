import type { TrainerRole } from '@domain/entities/TrainerAccount';

// Saída pública do treinador: nunca contém o hash da senha.
export interface TrainerProfileDTO {
  id: string;
  name: string;
  email: string;
  city: string;
  role: TrainerRole;
  createdAt: Date;
}
