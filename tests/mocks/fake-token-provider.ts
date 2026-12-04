import type {
  AccessTokenPayload,
  DecodedAccessToken,
  ITokenProvider,
} from '@domain/providers/ITokenProvider';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

// Tokens legíveis ("access:<id>:<role>:<n>") para asserções simples, sem criptografia.
export class FakeTokenProvider implements ITokenProvider {
  private counter = 0;
  public readonly expiresInSeconds = 900;

  generateAccessToken(payload: AccessTokenPayload): string {
    this.counter += 1;
    return `access:${payload.sub}:${payload.role}:${this.counter}`;
  }

  verifyAccessToken(token: string): DecodedAccessToken {
    const [kind, sub, role] = token.split(':');
    if (kind !== 'access' || !sub || !role) {
      throw new UnauthorizedError('Token JWT inválido ou expirado');
    }
    return {
      sub,
      role: role as DecodedAccessToken['role'],
      exp: Math.floor(Date.now() / 1000) + this.expiresInSeconds,
    };
  }

  generateRefreshToken(): string {
    this.counter += 1;
    return `refresh-${this.counter}`;
  }

  refreshTokenExpiresAt(from: Date = new Date()): Date {
    return new Date(from.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
}
