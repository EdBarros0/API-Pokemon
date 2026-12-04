import type { NextFunction, Request, Response } from 'express';
import mongoSanitize from 'express-mongo-sanitize';

// Campos que não podem ser alterados: mudar a senha quebraria o login.
const UNTOUCHED_KEYS = new Set(['password', 'refreshToken']);

function sanitizeString(value: string): string {
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

function deepSanitize(target: unknown, key?: string): unknown {
  if (typeof target === 'string') {
    return key && UNTOUCHED_KEYS.has(key) ? target : sanitizeString(target);
  }

  if (Array.isArray(target)) {
    return target.map((item) => deepSanitize(item));
  }

  if (target !== null && typeof target === 'object') {
    const sanitized: Record<string, unknown> = {};
    for (const [entryKey, value] of Object.entries(target)) {
      sanitized[entryKey] = deepSanitize(value, entryKey);
    }
    return sanitized;
  }

  return target;
}

function sanitize<T>(target: T): T {
  if (target === null || typeof target !== 'object') return target;
  // mongoSanitize remove chaves iniciadas por "$" ou com "." (operator injection).
  return deepSanitize(mongoSanitize.sanitize(target as Record<string, unknown>)) as T;
}

/**
 * Assepsia de body, params e query contra XSS e injeção de operadores.
 * O middleware pronto do express-mongo-sanitize não funciona no Express 5
 * (req.query passou a ser somente leitura), por isso a query é redefinida
 * com Object.defineProperty, a mesma técnica usada no validateRequest.
 */
export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction): void => {
  if (req.body) {
    req.body = sanitize(req.body);
  }

  req.params = sanitize(req.params);

  const sanitizedQuery = sanitize({ ...req.query });
  Object.defineProperty(req, 'query', {
    configurable: true,
    enumerable: true,
    value: sanitizedQuery,
    writable: true,
  });

  next();
};
