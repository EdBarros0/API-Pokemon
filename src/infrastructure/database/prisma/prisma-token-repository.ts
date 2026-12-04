import type { ITokenRepository, RefreshTokenData } from '@domain/repositories/ITokenRepository';
import { prisma } from './client';

export class PrismaTokenRepository implements ITokenRepository {
  // Blacklist efêmera em memória (estratégia da Aula 14). Em produção com várias
  // instâncias o ideal é trocar por Redis, sem mudar a interface ITokenRepository.
  private static readonly blacklist = new Set<string>();

  async createRefreshToken(
    trainerId: string,
    token: string,
    expiresIn: Date,
  ): Promise<RefreshTokenData> {
    // Mantém uma sessão ativa por treinador: tokens anteriores são descartados.
    await this.deleteRefreshTokenByUserId(trainerId);
    return prisma.refreshToken.create({ data: { trainerId, token, expiresIn } });
  }

  findRefreshToken(token: string): Promise<RefreshTokenData | null> {
    return prisma.refreshToken.findUnique({ where: { token } });
  }

  async deleteRefreshToken(token: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { token } });
  }

  async deleteRefreshTokenByUserId(trainerId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({ where: { trainerId } });
  }

  async invalidateToken(token: string, ttlInSeconds: number): Promise<void> {
    PrismaTokenRepository.blacklist.add(token);

    // Expurgo automático quando o access token já teria expirado de qualquer forma.
    const timer = setTimeout(() => {
      PrismaTokenRepository.blacklist.delete(token);
    }, ttlInSeconds * 1000);
    timer.unref();
  }

  async isTokenInvalidated(token: string): Promise<boolean> {
    return PrismaTokenRepository.blacklist.has(token);
  }
}
