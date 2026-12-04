import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import { NotFoundError } from '@domain/errors/not-found-error';
import type { TrainerProfileDTO } from '@application/dtos/TrainerProfileDTO';
import { toTrainerProfile } from '@application/mappers/trainer-profile-mapper';

export class GetCurrentTrainerUseCase {
  constructor(private readonly trainerAccountRepository: ITrainerAccountRepository) {}

  async execute(trainerId: string): Promise<TrainerProfileDTO> {
    const account = await this.trainerAccountRepository.findById(trainerId);

    if (!account) {
      throw new NotFoundError('Treinador');
    }

    return toTrainerProfile(account);
  }
}
