import type { Pokemon } from '@domain/entities/Pokemon';

// Regra de negócio: o time ativo de um treinador tem no máximo 6 Pokémons.
export const MAX_TEAM_SIZE = 6;

export interface Capture {
  id: string;
  trainerId: string;
  pokemonId: string;
  nickname: string | null;
  level: number;
  capturedAt: Date;
}

export interface CaptureWithPokemon extends Capture {
  pokemon: Pokemon;
}
