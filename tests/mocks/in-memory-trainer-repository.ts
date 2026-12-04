import { randomUUID } from 'node:crypto';
import type { Trainer, TrainerWithPokemons } from '@domain/entities/Trainer';
import type { Pokemon } from '@domain/entities/Pokemon';
import type { ITrainerRepository } from '@domain/repositories/ITrainerRepository';

export class InMemoryTrainerRepository implements ITrainerRepository {
  public trainers: Trainer[] = [];
  public pokemons: Pokemon[] = [];

  async findAll(): Promise<Trainer[]> {
    return [...this.trainers];
  }

  async searchByName(name: string): Promise<Trainer[]> {
    const term = name.toLowerCase();
    return this.trainers.filter((trainer) => trainer.name.toLowerCase().includes(term));
  }

  async findById(id: string): Promise<Trainer | null> {
    return this.trainers.find((trainer) => trainer.id === id) ?? null;
  }

  async findByIdWithPokemons(id: string): Promise<TrainerWithPokemons | null> {
    const trainer = await this.findById(id);
    if (!trainer) return null;
    return { ...trainer, pokemons: this.pokemons.filter((p) => p.trainerId === id) };
  }

  async create(data: Pick<Trainer, 'name' | 'email' | 'city'>): Promise<Trainer> {
    const trainer: Trainer = { ...data, id: randomUUID(), createdAt: new Date() };
    this.trainers.push(trainer);
    return trainer;
  }

  async update(trainer: Trainer): Promise<void> {
    const index = this.trainers.findIndex((stored) => stored.id === trainer.id);
    if (index >= 0) this.trainers[index] = trainer;
  }
}
