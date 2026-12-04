import type { TrainerRole } from '@domain/entities/TrainerAccount';

export interface AccessTokenPayload {
  sub: string;
  role: TrainerRole;
}

export interface DecodedAccessToken extends AccessTokenPayload {
  exp: number;
}

export interface ITokenProvider {
  generateAccessToken(payload: AccessTokenPayload): string;
  verifyAccessToken(token: string): DecodedAccessToken;
  generateRefreshToken(): string;
  refreshTokenExpiresAt(from?: Date): Date;
}
