import { MAX_TEAM_SIZE, type CaptureWithPokemon } from '@domain/entities/Capture';
import type { Pokemon } from '@domain/entities/Pokemon';
import type { ICaptureRepository } from '@domain/repositories/ICaptureRepository';
import type { IPokemonRepository } from '@domain/repositories/IPokemonRepository';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';
import type { PokemonExternalGateway } from '@domain/gateways/pokemon-external-gateway';
import { AppError } from '@domain/errors/app.error';
import { NotFoundError } from '@domain/errors/not-found-error';
import type { CatchPokemonDTO } from '@application/dtos/CatchPokemonDTO';

export class CatchPokemonUseCase {
  constructor(
    private readonly captureRepository: ICaptureRepository,
    private readonly pokemonRepository: IPokemonRepository,
    private readonly trainerRepository: ITrainerRepository,
    private readonly pokemonExternalGateway: PokemonExternalGateway,
  ) {}

  async execute(input: CatchPokemonDTO): Promise<CaptureWithPokemon> {
    const trainer = await this.trainerRepository.findById(input.trainerId);
    if (!trainer) {
      throw new NotFoundError('Treinador');
    }

    // Regra validada antes de consultar a PokéAPI para não gastar chamadas externas.
    const teamSize = await this.captureRepository.countByTrainer(input.trainerId);
    if (teamSize >= MAX_TEAM_SIZE) {
      throw new AppError(
        `O time já possui ${MAX_TEAM_SIZE} Pokémons. Solte um Pokémon antes de capturar outro.`,
        422,
      );
    }

    const externalPokemon = await this.pokemonExternalGateway.findByName(input.pokemonName);
    if (!externalPokemon) {
      throw new NotFoundError('Pokémon não encontrado na base oficial da PokeAPI');
    }

    // A espécie entra no catálogo local (tabela pokemons) na primeira captura.
    const speciesId = String(externalPokemon.id);
    const species = await this.pokemonRepository.findById(speciesId);
    if (!species) {
      const catalogEntry: Pokemon = {
        id: speciesId,
        name: externalPokemon.name,
        type: externalPokemon.type,
        hp: externalPokemon.hp,
        attack: externalPokemon.attack,
        defense: externalPokemon.defense,
        level: 1,
        trainerId: null,
        spriteUrl: externalPokemon.spriteUrl,
        baseExperience: externalPokemon.baseExperience,
        height: externalPokemon.height,
        weight: externalPokemon.weight,
      };
      await this.pokemonRepository.create(catalogEntry);
    }

    return this.captureRepository.create({
      trainerId: input.trainerId,
      pokemonId: speciesId,
      nickname: input.nickname ?? null,
      level: input.level ?? 1,
    });
  }
}
