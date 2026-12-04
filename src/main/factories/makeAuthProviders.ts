import { env } from '@infrastructure/config/env';
import { BcryptHashProvider } from '@infrastructure/providers/bcrypt-hash-provider';
import { JwtTokenProvider } from '@infrastructure/providers/jwt-token-provider';
import { PrismaTokenRepository } from '@infrastructure/database/prisma/prisma-token-repository';
import { PrismaTrainerAccountRepository } from '@infrastructure/database/prisma/prisma-trainer-account-repository';
import { makeEnsureAuthenticated } from '@infrastructure/http/middlewares/ensure-authenticated';

// Instâncias compartilhadas por todos os controllers e middlewares de autenticação.
export const hashProvider = new BcryptHashProvider();
export const tokenProvider = new JwtTokenProvider({
  secret: env.JWT_SECRET,
  accessTokenExpiresIn: env.JWT_EXPIRES_IN,
  refreshTokenExpiresInDays: env.REFRESH_TOKEN_EXPIRES_IN_DAYS,
});
export const tokenRepository = new PrismaTokenRepository();
export const trainerAccountRepository = new PrismaTrainerAccountRepository();

export const ensureAuthenticated = makeEnsureAuthenticated(tokenProvider, tokenRepository);
