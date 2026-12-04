import type { Capture, CaptureWithPokemon } from '@domain/entities/Capture';

export interface CreateCaptureData {
  trainerId: string;
  pokemonId: string;
  nickname: string | null;
  level: number;
}

export interface ICaptureRepository {
  countByTrainer(trainerId: string): Promise<number>;
  listByTrainer(trainerId: string): Promise<CaptureWithPokemon[]>;
  findById(id: string): Promise<Capture | null>;
  create(data: CreateCaptureData): Promise<CaptureWithPokemon>;
  delete(id: string): Promise<void>;
}
