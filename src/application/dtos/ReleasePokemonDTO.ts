import type { TrainerRole } from '@domain/entities/TrainerAccount';

export interface ReleasePokemonDTO {
  captureId: string;
  currentTrainerId: string;
  currentTrainerRole: TrainerRole;
}
