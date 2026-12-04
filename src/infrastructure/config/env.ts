import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { z } from 'zod';

// Em desenvolvimento lê o .env local. Variáveis já definidas (Docker, CI, Render)
// não são sobrescritas, e a suíte de testes injeta o .env.test via dotenv-cli.
if (process.env.NODE_ENV !== 'test' && existsSync('.env')) {
  loadEnvFile();
}

const booleanFromString = z
  .enum(['true', 'false'])
  .transform((value) => value === 'true');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3333),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL é obrigatória' })
    .regex(/^postgres(ql)?:\/\//, 'DATABASE_URL deve ser uma URL de conexão PostgreSQL'),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET é obrigatório' })
    .min(32, 'JWT_SECRET deve ter no mínimo 32 caracteres'),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^\d+[smhd]$/, 'JWT_EXPIRES_IN deve seguir o formato 15m, 1h, 7d...')
    .default('15m'),
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),
  FRONTEND_URL: z.url('FRONTEND_URL deve ser uma URL válida').default('http://localhost:3000'),
  USE_EXTERNAL_API: booleanFromString.default(true),
  RATE_LIMIT_ENABLED: booleanFromString.default(true),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    // Fail-fast: a API não sobe com configuração inválida.
    console.error('❌ Variáveis de ambiente inválidas ou ausentes:');
    for (const issue of parsed.error.issues) {
      console.error(`   - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  return parsed.data;
}

export const env = loadEnv();
