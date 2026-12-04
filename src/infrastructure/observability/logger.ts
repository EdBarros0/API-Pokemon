import pino from 'pino';
import { env } from '@infrastructure/config/env';

const levels = { production: 'info', development: 'debug', test: 'silent' } as const;

export const logger = pino({
  level: levels[env.NODE_ENV],
  // Censura automática de dados sensíveis antes de qualquer log ser escrito.
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'res.headers["set-cookie"]',
      'body.password',
      'body.token',
      'body.refreshToken',
    ],
    censor: '[REDACTED]',
  },
  // JSON puro em produção (lido pelo Render); saída colorida e legível em desenvolvimento.
  ...(env.NODE_ENV === 'development'
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
      }
    : {}),
});
