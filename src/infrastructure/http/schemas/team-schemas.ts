import { z } from 'zod';
import { TRAINER_ROLES } from '@domain/entities/TrainerAccount';

export const catchPokemonSchema = z.object({
  name: z
    .string({ error: 'O nome do Pokémon é obrigatório' })
    .trim()
    .min(1, 'O nome do Pokémon é obrigatório')
    .transform((value) => value.toLowerCase())
    .refine((value) => /^[a-z0-9-]+$/.test(value), {
      message: 'Informe um nome válido de Pokémon',
    }),
  nickname: z
    .string()
    .trim()
    .min(1)
    .max(50, 'O apelido deve ter no máximo 50 caracteres')
    .optional(),
  level: z.number().int().min(1).max(100).optional(),
});

export const captureIdParamsSchema = z.object({
  captureId: z.string().uuid('O ID da captura deve ser um UUID válido'),
});

export const trainerIdParamsSchema = z.object({
  trainerId: z.string().uuid('O ID do treinador deve ser um UUID válido'),
});

export const updateTrainerRoleSchema = z.object({
  role: z.enum(TRAINER_ROLES, { error: `O papel deve ser um de: ${TRAINER_ROLES.join(', ')}` }),
});

export type CatchPokemonInput = z.infer<typeof catchPokemonSchema>;
export type UpdateTrainerRoleInput = z.infer<typeof updateTrainerRoleSchema>;
