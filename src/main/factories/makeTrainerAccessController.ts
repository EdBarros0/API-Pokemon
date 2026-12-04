import { UpdateTrainerRoleUseCase } from '@application/use-cases/UpdateTrainerRoleUseCase';
import { TrainerAccessController } from '@infrastructure/http/controllers/TrainerAccessController';
import { trainerAccountRepository } from '@main/factories/makeAuthProviders';

export function makeTrainerAccessController(): TrainerAccessController {
  return new TrainerAccessController(new UpdateTrainerRoleUseCase(trainerAccountRepository));
}
