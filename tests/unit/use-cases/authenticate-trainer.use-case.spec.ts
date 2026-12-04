import { AuthenticateTrainerUseCase } from '@application/use-cases/AuthenticateTrainerUseCase';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { InMemoryTrainerAccountRepository } from '@tests/mocks/in-memory-trainer-account-repository';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { makeTrainerAccount } from '@tests/mocks/factories';

describe('AuthenticateTrainerUseCase', () => {
  let accounts: InMemoryTrainerAccountRepository;
  let tokens: InMemoryTokenRepository;
  let sut: AuthenticateTrainerUseCase;

  beforeEach(async () => {
    accounts = new InMemoryTrainerAccountRepository();
    tokens = new InMemoryTokenRepository();
    sut = new AuthenticateTrainerUseCase(
      accounts,
      new FakeHashProvider(),
      new FakeTokenProvider(),
      tokens,
    );
    await accounts.create(makeTrainerAccount());
  });

  it('gera access token e refresh token quando as credenciais estão corretas', async () => {
    const result = await sut.execute({ email: 'ash@pokemanager.com', password: 'pikachu123' });

    expect(result.accessToken).toMatch(/^access:/);
    expect(result.refreshToken).toMatch(/^refresh-/);
    expect(result.trainer).not.toHaveProperty('password');
    expect(tokens.refreshTokens).toHaveLength(1);
    expect(tokens.refreshTokens[0]?.token).toBe(result.refreshToken);
  });

  it('lança UnauthorizedError quando o e-mail não existe', async () => {
    await expect(
      sut.execute({ email: 'naoexiste@pokemanager.com', password: 'pikachu123' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('lança UnauthorizedError quando a senha está incorreta', async () => {
    await expect(
      sut.execute({ email: 'ash@pokemanager.com', password: 'senhaErrada' }),
    ).rejects.toMatchObject({ message: expect.stringContaining('E-mail ou senha inválidos') });
    expect(tokens.refreshTokens).toHaveLength(0);
  });

  it('lança UnauthorizedError para treinador sem senha (cadastro antigo da Entrega 2)', async () => {
    await accounts.create(makeTrainerAccount({ email: 'antigo@pokemanager.com', password: null }));

    await expect(
      sut.execute({ email: 'antigo@pokemanager.com', password: 'qualquer' }),
    ).rejects.toBeInstanceOf(UnauthorizedError);
  });
});
