import type { ITokenRepository } from '@domain/repositories/ITokenRepository';
import type { ITokenProvider } from '@domain/providers/ITokenProvider';

export class LogoutUseCase {
  constructor(
    private readonly tokenRepository: ITokenRepository,
    private readonly tokenProvider: ITokenProvider,
  ) {}

  async execute(trainerId: string, accessToken: string): Promise<void> {
    const { exp } = this.tokenProvider.verifyAccessToken(accessToken);
    const ttlInSeconds = Math.max(exp - Math.floor(Date.now() / 1000), 1);

    // O access token fica na blacklist apenas pelo tempo que ainda teria de vida.
    await this.tokenRepository.invalidateToken(accessToken, ttlInSeconds);
    await this.tokenRepository.deleteRefreshTokenByUserId(trainerId);
  }
}
