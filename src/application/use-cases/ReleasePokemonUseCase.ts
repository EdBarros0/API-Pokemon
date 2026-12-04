import type { ICaptureRepository } from '@domain/repositories/ICaptureRepository';
import { NotFoundError } from '@domain/errors/not-found-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import type { ReleasePokemonDTO } from '@application/dtos/ReleasePokemonDTO';

export class ReleasePokemonUseCase {
  constructor(private readonly captureRepository: ICaptureRepository) {}

  async execute(input: ReleasePokemonDTO): Promise<void> {
    const capture = await this.captureRepository.findById(input.captureId);

    if (!capture) {
      throw new NotFoundError('Captura');
    }

    // ADMIN solta qualquer Pokémon; os demais papéis só soltam os próprios.
    if (input.currentTrainerRole !== 'ADMIN' && capture.trainerId !== input.currentTrainerId) {
      throw new ForbiddenError('Você não tem permissão para alterar Pokémons de outro treinador');
    }

    await this.captureRepository.delete(capture.id);
  }
}
