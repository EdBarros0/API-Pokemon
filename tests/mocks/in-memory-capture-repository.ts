import { randomUUID } from 'node:crypto';
import type { Capture, CaptureWithPokemon } from '@domain/entities/Capture';
import type {
  CreateCaptureData,
  ICaptureRepository,
} from '@domain/repositories/ICaptureRepository';
import type { IPokemonRepository } from '@domain/repositories/IPokemonRepository';

export class InMemoryCaptureRepository implements ICaptureRepository {
  public captures: Capture[] = [];

  // Usa o repositório de Pokémons para "incluir" a espécie, como o Prisma faz com include.
  constructor(private readonly pokemonRepository: IPokemonRepository) {}

  async countByTrainer(trainerId: string): Promise<number> {
    return this.captures.filter((capture) => capture.trainerId === trainerId).length;
  }

  async listByTrainer(trainerId: string): Promise<CaptureWithPokemon[]> {
    const captures = this.captures.filter((capture) => capture.trainerId === trainerId);
    return Promise.all(captures.map((capture) => this.withPokemon(capture)));
  }

  async findById(id: string): Promise<Capture | null> {
    return this.captures.find((capture) => capture.id === id) ?? null;
  }

  async create(data: CreateCaptureData): Promise<CaptureWithPokemon> {
    const capture: Capture = { ...data, id: randomUUID(), capturedAt: new Date() };
    this.captures.push(capture);
    return this.withPokemon(capture);
  }

  async delete(id: string): Promise<void> {
    this.captures = this.captures.filter((capture) => capture.id !== id);
  }

  private async withPokemon(capture: Capture): Promise<CaptureWithPokemon> {
    const pokemon = await this.pokemonRepository.findById(capture.pokemonId);
    if (!pokemon) throw new Error(`Espécie ${capture.pokemonId} ausente no catálogo`);
    return { ...capture, pokemon };
  }
}
