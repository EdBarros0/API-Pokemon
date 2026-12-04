import { LogoutUseCase } from '@application/use-cases/LogoutUseCase';
import { GetCurrentTrainerUseCase } from '@application/use-cases/GetCurrentTrainerUseCase';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryTrainerAccountRepository } from '@tests/mocks/in-memory-trainer-account-repository';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { makeTrainerAccount } from '@tests/mocks/factories';

describe('LogoutUseCase', () => {
  it('coloca o access token na blacklist e apaga os refresh tokens do treinador', async () => {
    const tokens = new InMemoryTokenRepository();
    const tokenProvider = new FakeTokenProvider();
    const accessToken = tokenProvider.generateAccessToken({ sub: 'ash', role: 'TRAINER' });
    await tokens.createRefreshToken('ash', 'refresh-1', new Date(Date.now() + 60_000));

    await new LogoutUseCase(tokens, tokenProvider).execute('ash', accessToken);

    expect(await tokens.isTokenInvalidated(accessToken)).toBe(true);
    expect(tokens.refreshTokens).toHaveLength(0);
  });
});

describe('GetCurrentTrainerUseCase', () => {
  it('retorna o perfil sanitizado, sem o campo password', async () => {
    const accounts = new InMemoryTrainerAccountRepository();
    const account = await accounts.create(makeTrainerAccount());

    const profile = await new GetCurrentTrainerUseCase(accounts).execute(account.id);

    expect(profile).toEqual({
      id: account.id,
      name: 'Ash Ketchum',
      email: 'ash@pokemanager.com',
      city: 'Pallet',
      role: 'TRAINER',
      createdAt: account.createdAt,
    });
    expect(profile).not.toHaveProperty('password');
  });

  it('lança NotFoundError quando o treinador não existe', async () => {
    const sut = new GetCurrentTrainerUseCase(new InMemoryTrainerAccountRepository());
    await expect(sut.execute('inexistente')).rejects.toBeInstanceOf(NotFoundError);
  });
});
