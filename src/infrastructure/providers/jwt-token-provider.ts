import { randomBytes } from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type {
  AccessTokenPayload,
  DecodedAccessToken,
  ITokenProvider,
} from '@domain/providers/ITokenProvider';
import { TRAINER_ROLES, type TrainerRole } from '@domain/entities/TrainerAccount';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

interface JwtTokenProviderConfig {
  secret: string;
  accessTokenExpiresIn: string;
  refreshTokenExpiresInDays: number;
}

export class JwtTokenProvider implements ITokenProvider {
  constructor(private readonly config: JwtTokenProviderConfig) {}

  generateAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign({ role: payload.role }, this.config.secret, {
      subject: payload.sub,
      expiresIn: this.config.accessTokenExpiresIn as NonNullable<SignOptions['expiresIn']>,
    });
  }

  verifyAccessToken(token: string): DecodedAccessToken {
    try {
      const decoded = jwt.verify(token, this.config.secret);

      if (
        typeof decoded === 'string' ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.exp !== 'number' ||
        !TRAINER_ROLES.includes(decoded.role as TrainerRole)
      ) {
        throw new UnauthorizedError('Token JWT inválido');
      }

      return { sub: decoded.sub, role: decoded.role as TrainerRole, exp: decoded.exp };
    } catch (error) {
      if (error instanceof UnauthorizedError) throw error;
      throw new UnauthorizedError('Token JWT inválido ou expirado');
    }
  }

  // O refresh token é opaco (aleatório): só tem valor enquanto existir no banco.
  generateRefreshToken(): string {
    return randomBytes(48).toString('hex');
  }

  refreshTokenExpiresAt(from: Date = new Date()): Date {
    const days = this.config.refreshTokenExpiresInDays;
    return new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
  }
}
