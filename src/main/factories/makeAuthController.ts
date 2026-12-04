import { env } from '@infrastructure/config/env';
import { RegisterTrainerUseCase } from '@application/use-cases/RegisterTrainerUseCase';
import { AuthenticateTrainerUseCase } from '@application/use-cases/AuthenticateTrainerUseCase';
import { RefreshTokenUseCase } from '@application/use-cases/RefreshTokenUseCase';
import { LogoutUseCase } from '@application/use-cases/LogoutUseCase';
import { GetCurrentTrainerUseCase } from '@application/use-cases/GetCurrentTrainerUseCase';
import { AuthController } from '@infrastructure/http/controllers/AuthController';
import {
  hashProvider,
  tokenProvider,
  tokenRepository,
  trainerAccountRepository,
} from '@main/factories/makeAuthProviders';

export function makeAuthController(): AuthController {
  return new AuthController(
    new RegisterTrainerUseCase(trainerAccountRepository, hashProvider),
    new AuthenticateTrainerUseCase(
      trainerAccountRepository,
      hashProvider,
      tokenProvider,
      tokenRepository,
    ),
    new RefreshTokenUseCase(tokenRepository, trainerAccountRepository, tokenProvider),
    new LogoutUseCase(tokenRepository, tokenProvider),
    new GetCurrentTrainerUseCase(trainerAccountRepository),
    {
      accessTokenExpiresIn: env.JWT_EXPIRES_IN,
      refreshCookieOptions: {
        httpOnly: true,
        secure: env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/api/v1/auth',
        maxAge: env.REFRESH_TOKEN_EXPIRES_IN_DAYS * 24 * 60 * 60 * 1000,
      },
    },
  );
}
