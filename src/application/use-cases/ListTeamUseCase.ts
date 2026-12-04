import type { CaptureWithPokemon } from '@domain/entities/Capture';
import type { ICaptureRepository } from '@domain/repositories/ICaptureRepository';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';
import { NotFoundError } from '@domain/errors/not-found-error';

export class ListTeamUseCase {
  constructor(
    private readonly captureRepository: ICaptureRepository,
    private readonly trainerRepository: ITrainerRepository,
  ) {}

  async execute(trainerId: string): Promise<CaptureWithPokemon[]> {
    const trainer = await this.trainerRepository.findById(trainerId);
    if (!trainer) {
      throw new NotFoundError('Treinador');
    }

    return this.captureRepository.listByTrainer(trainerId);
  }
}
