import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import type { ITokenRepository } from '@domain/repositories/ITokenRepository';
import type { IHashProvider } from '@domain/providers/IHashProvider';
import type { ITokenProvider } from '@domain/providers/ITokenProvider';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import type { AuthenticateTrainerDTO } from '@application/dtos/AuthenticateTrainerDTO';
import type { AuthTokensDTO } from '@application/dtos/AuthTokensDTO';
import { toTrainerProfile } from '@application/mappers/trainer-profile-mapper';

// Mensagem genérica para não revelar se o e-mail existe (evita enumeração de contas).
const INVALID_CREDENTIALS = 'E-mail ou senha inválidos';

export class AuthenticateTrainerUseCase {
  constructor(
    private readonly trainerAccountRepository: ITrainerAccountRepository,
    private readonly hashProvider: IHashProvider,
    private readonly tokenProvider: ITokenProvider,
    private readonly tokenRepository: ITokenRepository,
  ) {}

  async execute(input: AuthenticateTrainerDTO): Promise<AuthTokensDTO> {
    const account = await this.trainerAccountRepository.findByEmail(
      input.email.trim().toLowerCase(),
    );

    if (!account || !account.hasCredentials()) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }

    const passwordMatches = await this.hashProvider.compareHash(
      input.password,
      account.password as string,
    );

    if (!passwordMatches) {
      throw new UnauthorizedError(INVALID_CREDENTIALS);
    }

    const accessToken = this.tokenProvider.generateAccessToken({
      sub: account.id,
      role: account.role,
    });
    const refreshToken = this.tokenProvider.generateRefreshToken();

    await this.tokenRepository.createRefreshToken(
      account.id,
      refreshToken,
      this.tokenProvider.refreshTokenExpiresAt(),
    );

    return { accessToken, refreshToken, trainer: toTrainerProfile(account) };
  }
}
