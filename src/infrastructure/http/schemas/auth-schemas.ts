import { z } from 'zod';

// z.object descarta chaves desconhecidas: um "role" enviado no cadastro é ignorado.
export const registerTrainerSchema = z.object({
  name: z
    .string({ error: 'O nome é obrigatório' })
    .trim()
    .min(3, 'O nome deve ter no mínimo 3 caracteres'),
  email: z
    .string({ error: 'O e-mail é obrigatório' })
    .trim()
    .email('Formato de e-mail inválido')
    .toLowerCase(),
  city: z.string({ error: 'A cidade é obrigatória' }).trim().min(2, 'A cidade é obrigatória'),
  password: z
    .string({ error: 'A senha é obrigatória' })
    .min(8, 'A senha deve ter no mínimo 8 caracteres')
    .max(72, 'A senha deve ter no máximo 72 caracteres'),
});

export const loginSchema = z.object({
  email: z
    .string({ error: 'O e-mail é obrigatório' })
    .trim()
    .email('Formato de e-mail inválido')
    .toLowerCase(),
  password: z.string({ error: 'A senha é obrigatória' }).min(1, 'A senha é obrigatória'),
});

// O refresh token vem preferencialmente do cookie HttpOnly; o body é aceito como alternativa.
export const refreshTokenSchema = z
  .object({
    refreshToken: z.string().min(1).optional(),
  })
  .optional();

export type RegisterTrainerInput = z.infer<typeof registerTrainerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
