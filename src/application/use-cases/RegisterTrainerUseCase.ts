import { TrainerAccount } from '@domain/entities/TrainerAccount';
import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import type { IHashProvider } from '@domain/providers/IHashProvider';
import { ConflictError } from '@domain/errors/conflict-error';
import type { RegisterTrainerDTO } from '@application/dtos/RegisterTrainerDTO';
import type { TrainerProfileDTO } from '@application/dtos/TrainerProfileDTO';
import { toTrainerProfile } from '@application/mappers/trainer-profile-mapper';

export class RegisterTrainerUseCase {
  constructor(
    private readonly trainerAccountRepository: ITrainerAccountRepository,
    private readonly hashProvider: IHashProvider,
  ) {}

  async execute(input: RegisterTrainerDTO): Promise<TrainerProfileDTO> {
    const email = input.email.trim().toLowerCase();
    const existing = await this.trainerAccountRepository.findByEmail(email);

    if (existing) {
      throw new ConflictError('Já existe um Treinador cadastrado com este e-mail.');
    }

    const hashedPassword = await this.hashProvider.generateHash(input.password);

    // O papel não vem do cliente: TrainerAccount.create sempre define TRAINER.
    const account = TrainerAccount.create({
      name: input.name,
      email,
      city: input.city,
      password: hashedPassword,
    });

    const created = await this.trainerAccountRepository.create(account);
    return toTrainerProfile(created);
  }
}
