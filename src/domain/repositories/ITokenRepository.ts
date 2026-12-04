export interface RefreshTokenData {
  id: string;
  token: string;
  trainerId: string;
  expiresIn: Date;
}

export interface ITokenRepository {
  // Refresh Tokens (persistidos no banco)
  createRefreshToken(trainerId: string, token: string, expiresIn: Date): Promise<RefreshTokenData>;
  findRefreshToken(token: string): Promise<RefreshTokenData | null>;
  deleteRefreshToken(token: string): Promise<void>;
  deleteRefreshTokenByUserId(trainerId: string): Promise<void>;

  // Blacklist de Access Tokens revogados (logout)
  invalidateToken(token: string, ttlInSeconds: number): Promise<void>;
  isTokenInvalidated(token: string): Promise<boolean>;
}
