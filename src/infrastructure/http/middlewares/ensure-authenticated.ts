import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { ITokenProvider } from '@domain/providers/ITokenProvider';
import type { ITokenRepository } from '@domain/repositories/ITokenRepository';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

export function makeEnsureAuthenticated(
  tokenProvider: ITokenProvider,
  tokenRepository: ITokenRepository,
): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedError('Token JWT não fornecido');
    }

    const [scheme, token] = authHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedError('Formato do token inválido. Use: Bearer <token>');
    }

    // A blacklist é consultada antes da assinatura: token de logout não vale mais.
    if (await tokenRepository.isTokenInvalidated(token)) {
      throw new UnauthorizedError('Sessão encerrada. Faça login novamente');
    }

    const decoded = tokenProvider.verifyAccessToken(token);
    req.trainer = { id: decoded.sub, role: decoded.role, accessToken: token };

    next();
  };
}
