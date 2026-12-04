import type { TrainerProfileDTO } from '@application/dtos/TrainerProfileDTO';

export interface AuthTokensDTO {
  accessToken: string;
  refreshToken: string;
  trainer: TrainerProfileDTO;
}
