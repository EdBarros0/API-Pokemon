import rateLimit from 'express-rate-limit';
import { env } from '@infrastructure/config/env';

// Permite desligar os limitadores na suíte de testes (RATE_LIMIT_ENABLED=false)
// e religá-los apenas no teste que verifica o 429.
export const rateLimitSettings = { enabled: env.RATE_LIMIT_ENABLED };
const skip = (): boolean => !rateLimitSettings.enabled;

// Limitador global: 100 requisições a cada 15 minutos por IP.
export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  message: {
    status: 'error',
    message: 'Muitas requisições originadas deste IP. Tente novamente em 15 minutos.',
  },
});

// Limitador estrito para login e renovação: 5 tentativas a cada 5 minutos por IP.
export const authRateLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip,
  message: {
    status: 'error',
    message: 'Muitas tentativas de autenticação. Tente novamente em 5 minutos.',
  },
});
