import { randomUUID } from 'node:crypto';
import type { ITokenRepository, RefreshTokenData } from '@domain/repositories/ITokenRepository';

export class InMemoryTokenRepository implements ITokenRepository {
  public refreshTokens: RefreshTokenData[] = [];
  public blacklist = new Set<string>();

  async createRefreshToken(
    trainerId: string,
    token: string,
    expiresIn: Date,
  ): Promise<RefreshTokenData> {
    await this.deleteRefreshTokenByUserId(trainerId);
    const data: RefreshTokenData = { id: randomUUID(), trainerId, token, expiresIn };
    this.refreshTokens.push(data);
    return data;
  }

  async findRefreshToken(token: string): Promise<RefreshTokenData | null> {
    return this.refreshTokens.find((stored) => stored.token === token) ?? null;
  }

  async deleteRefreshToken(token: string): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter((stored) => stored.token !== token);
  }

  async deleteRefreshTokenByUserId(trainerId: string): Promise<void> {
    this.refreshTokens = this.refreshTokens.filter((stored) => stored.trainerId !== trainerId);
  }

  async invalidateToken(token: string): Promise<void> {
    this.blacklist.add(token);
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    return this.blacklist.has(token);
  }
}
