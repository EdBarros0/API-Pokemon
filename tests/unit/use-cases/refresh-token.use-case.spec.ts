import { RefreshTokenUseCase } from '@application/use-cases/RefreshTokenUseCase';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { InMemoryTrainerAccountRepository } from '@tests/mocks/in-memory-trainer-account-repository';
import { InMemoryTokenRepository } from '@tests/mocks/in-memory-token-repository';
import { FakeTokenProvider } from '@tests/mocks/fake-token-provider';
import { makeTrainerAccount } from '@tests/mocks/factories';

describe('RefreshTokenUseCase', () => {
  let accounts: InMemoryTrainerAccountRepository;
  let tokens: InMemoryTokenRepository;
  let sut: RefreshTokenUseCase;
  const future = new Date(Date.now() + 60_000);

  beforeEach(() => {
    accounts = new InMemoryTrainerAccountRepository();
    tokens = new InMemoryTokenRepository();
    sut = new RefreshTokenUseCase(tokens, accounts, new FakeTokenProvider());
  });

  it('emite novo par de tokens e invalida o refresh token consumido (rotação)', async () => {
    const account = await accounts.create(makeTrainerAccount());
    await tokens.createRefreshToken(account.id, 'refresh-antigo', future);

    const result = await sut.execute('refresh-antigo');

    expect(result.accessToken).toMatch(/^access:/);
    expect(result.refreshToken).not.toBe('refresh-antigo');
    expect(await tokens.findRefreshToken('refresh-antigo')).toBeNull();
    expect(await tokens.findRefreshToken(result.refreshToken)).not.toBeNull();
    await expect(sut.execute('refresh-antigo')).rejects.toBeInstanceOf(UnauthorizedError);
  });

  it('usa o papel atual do banco no novo access token', async () => {
    const account = await accounts.create(makeTrainerAccount());
    await tokens.createRefreshToken(account.id, 'refresh-1', future);
    await accounts.updateRole(account.id, 'GYM_LEADER');

    const result = await sut.execute('refresh-1');

    expect(result.trainer.role).toBe('GYM_LEADER');
    expect(result.accessToken).toContain(':GYM_LEADER:');
  });

  it('lança UnauthorizedError quando o refresh token não existe', async () => {
    await expect(sut.execute('inexistente')).rejects.toMatchObject({
      message: expect.stringContaining('Refresh token inválido'),
    });
  });

  it('lança UnauthorizedError e expurga o registro quando o token está expirado', async () => {
    const account = await accounts.create(makeTrainerAccount());
    await tokens.createRefreshToken(account.id, 'refresh-vencido', new Date(Date.now() - 1000));

    await expect(sut.execute('refresh-vencido')).rejects.toMatchObject({
      message: expect.stringContaining('expirado'),
    });
    expect(tokens.refreshTokens).toHaveLength(0);
  });

  it('lança UnauthorizedError quando o treinador do token não existe mais', async () => {
    await tokens.createRefreshToken('treinador-removido', 'refresh-orfao', future);

    await expect(sut.execute('refresh-orfao')).rejects.toBeInstanceOf(UnauthorizedError);
    expect(tokens.refreshTokens).toHaveLength(0);
  });
});
