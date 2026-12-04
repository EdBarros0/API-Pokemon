import { TrainerAccount, type TrainerRole } from '@domain/entities/TrainerAccount';
import type { Pokemon } from '@domain/entities/Pokemon';

export function makeTrainerAccount(
  overrides: Partial<{ email: string; role: TrainerRole; password: string | null }> = {},
): TrainerAccount {
  const account = TrainerAccount.create({
    name: 'Ash Ketchum',
    email: overrides.email ?? 'ash@pokemanager.com',
    city: 'Pallet',
    password: 'hashed_pikachu123',
  });

  return TrainerAccount.restore({
    id: account.id,
    name: account.name,
    email: account.email,
    city: account.city,
    createdAt: account.createdAt,
    role: overrides.role ?? account.role,
    password: overrides.password === undefined ? account.password : overrides.password,
  });
}

export function makePokemon(overrides: Partial<Pokemon> = {}): Pokemon {
  return {
    id: '25',
    name: 'pikachu',
    type: 'ELECTRIC',
    hp: 35,
    attack: 55,
    defense: 40,
    level: 1,
    trainerId: null,
    spriteUrl: null,
    baseExperience: 112,
    height: 4,
    weight: 60,
    ...overrides,
  };
}
