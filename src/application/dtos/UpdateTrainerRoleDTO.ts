import type { TrainerRole } from '@domain/entities/TrainerAccount';

export interface UpdateTrainerRoleDTO {
  targetTrainerId: string;
  newRole: TrainerRole;
  currentTrainerRole: TrainerRole;
}
