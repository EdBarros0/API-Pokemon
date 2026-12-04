import type { CookieOptions, Request, Response } from 'express';
import type { RegisterTrainerUseCase } from '@application/use-cases/RegisterTrainerUseCase';
import type { AuthenticateTrainerUseCase } from '@application/use-cases/AuthenticateTrainerUseCase';
import type { RefreshTokenUseCase } from '@application/use-cases/RefreshTokenUseCase';
import type { LogoutUseCase } from '@application/use-cases/LogoutUseCase';
import type { GetCurrentTrainerUseCase } from '@application/use-cases/GetCurrentTrainerUseCase';
import type { AuthTokensDTO } from '@application/dtos/AuthTokensDTO';
import type { LoginInput, RegisterTrainerInput } from '@infrastructure/http/schemas/auth-schemas';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

export const REFRESH_TOKEN_COOKIE = 'refreshToken';

export interface AuthControllerConfig {
  accessTokenExpiresIn: string;
  refreshCookieOptions: CookieOptions;
}

export class AuthController {
  constructor(
    private readonly registerTrainerUseCase: RegisterTrainerUseCase,
    private readonly authenticateTrainerUseCase: AuthenticateTrainerUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly logoutUseCase: LogoutUseCase,
    private readonly getCurrentTrainerUseCase: GetCurrentTrainerUseCase,
    private readonly config: AuthControllerConfig,
  ) {}

  register = async (req: Request, res: Response): Promise<Response> => {
    const trainer = await this.registerTrainerUseCase.execute(req.body as RegisterTrainerInput);

    return res.status(201).json({
      message: 'Treinador cadastrado com sucesso.',
      data: trainer,
    });
  };

  login = async (req: Request, res: Response): Promise<Response> => {
    const tokens = await this.authenticateTrainerUseCase.execute(req.body as LoginInput);
    return this.sendTokens(res, tokens, 'Login realizado com sucesso.');
  };

  refreshToken = async (req: Request, res: Response): Promise<Response> => {
    const cookies = req.cookies as Record<string, string | undefined> | undefined;
    const body = req.body as { refreshToken?: string } | undefined;
    const refreshToken = cookies?.[REFRESH_TOKEN_COOKIE] ?? body?.refreshToken;

    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token não informado');
    }

    const tokens = await this.refreshTokenUseCase.execute(refreshToken);
    return this.sendTokens(res, tokens, 'Sessão renovada com sucesso.');
  };

  logout = async (req: Request, res: Response): Promise<Response> => {
    const trainer = req.trainer as NonNullable<Request['trainer']>;
    await this.logoutUseCase.execute(trainer.id, trainer.accessToken);

    res.clearCookie(REFRESH_TOKEN_COOKIE, this.clearCookieOptions());
    return res.status(200).json({ message: 'Sessão encerrada com sucesso.' });
  };

  me = async (req: Request, res: Response): Promise<Response> => {
    const trainer = req.trainer as NonNullable<Request['trainer']>;
    const profile = await this.getCurrentTrainerUseCase.execute(trainer.id);

    return res.status(200).json(profile);
  };

  // O refresh token vai num cookie HttpOnly (inacessível ao JavaScript do navegador)
  // e também no corpo, para clientes sem cookies (Swagger, apps mobile, testes).
  private sendTokens(res: Response, tokens: AuthTokensDTO, message: string): Response {
    res.cookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, this.config.refreshCookieOptions);

    return res.status(200).json({
      message,
      data: {
        tokenType: 'Bearer',
        accessToken: tokens.accessToken,
        expiresIn: this.config.accessTokenExpiresIn,
        refreshToken: tokens.refreshToken,
        trainer: tokens.trainer,
      },
    });
  }

  private clearCookieOptions(): CookieOptions {
    const { maxAge: _maxAge, expires: _expires, ...options } = this.config.refreshCookieOptions;
    return options;
  }
}
