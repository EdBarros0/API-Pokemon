import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import type { ITokenRepository } from '@domain/repositories/ITokenRepository';
import type { ITokenProvider } from '@domain/providers/ITokenProvider';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import type { AuthTokensDTO } from '@application/dtos/AuthTokensDTO';
import { toTrainerProfile } from '@application/mappers/trainer-profile-mapper';

export class RefreshTokenUseCase {
  constructor(
    private readonly tokenRepository: ITokenRepository,
    private readonly trainerAccountRepository: ITrainerAccountRepository,
    private readonly tokenProvider: ITokenProvider,
  ) {}

  async execute(refreshToken: string): Promise<AuthTokensDTO> {
    const stored = await this.tokenRepository.findRefreshToken(refreshToken);

    if (!stored) {
      throw new UnauthorizedError('Refresh token inválido');
    }

    if (stored.expiresIn.getTime() < Date.now()) {
      // Token vencido: expurga o registro e obriga um novo login.
      await this.tokenRepository.deleteRefreshToken(refreshToken);
      throw new UnauthorizedError('Refresh token expirado. Faça login novamente');
    }

    const account = await this.trainerAccountRepository.findById(stored.trainerId);
    if (!account) {
      await this.tokenRepository.deleteRefreshToken(refreshToken);
      throw new UnauthorizedError('Refresh token inválido');
    }

    // Rotação: o refresh token consumido é queimado e um novo par é emitido.
    await this.tokenRepository.deleteRefreshToken(refreshToken);

    const newRefreshToken = this.tokenProvider.generateRefreshToken();
    await this.tokenRepository.createRefreshToken(
      account.id,
      newRefreshToken,
      this.tokenProvider.refreshTokenExpiresAt(),
    );

    // O papel vem do banco, então uma promoção recente já vale no novo token.
    const accessToken = this.tokenProvider.generateAccessToken({
      sub: account.id,
      role: account.role,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
      trainer: toTrainerProfile(account),
    };
  }
}
