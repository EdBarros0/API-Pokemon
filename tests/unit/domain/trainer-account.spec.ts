import { TrainerAccount } from '@domain/entities/TrainerAccount';

describe('TrainerAccount (entidade)', () => {
  const validData = {
    name: '  Ash Ketchum ',
    email: '  ASH@PokeManager.com ',
    city: ' Pallet ',
    password: 'hashed_pikachu123',
  };

  it('cria a conta com papel TRAINER por padrão e normaliza os campos', () => {
    const account = TrainerAccount.create(validData);

    expect(account.role).toBe('TRAINER');
    expect(account.name).toBe('Ash Ketchum');
    expect(account.email).toBe('ash@pokemanager.com');
    expect(account.city).toBe('Pallet');
    expect(account.password).toBe('hashed_pikachu123');
  });

  it('gera id (UUID) e data de criação automaticamente', () => {
    const before = Date.now();
    const account = TrainerAccount.create(validData);

    expect(account.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(account.createdAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(TrainerAccount.create(validData).id).not.toBe(account.id);
  });

  it('restaura uma conta existente sem alterar os dados', () => {
    const createdAt = new Date('2026-01-01T00:00:00Z');
    const account = TrainerAccount.restore({
      id: 'id-1',
      name: 'Misty',
      email: 'misty@pokemanager.com',
      city: 'Cerulean',
      password: null,
      role: 'GYM_LEADER',
      createdAt,
    });

    expect(account.role).toBe('GYM_LEADER');
    expect(account.createdAt).toBe(createdAt);
    expect(account.hasCredentials()).toBe(false);
  });

  it('identifica se a conta possui credenciais e se é ADMIN', () => {
    const account = TrainerAccount.create(validData);
    expect(account.hasCredentials()).toBe(true);
    expect(account.isAdmin()).toBe(false);

    account.changeRole('ADMIN');
    expect(account.isAdmin()).toBe(true);
  });

  it('rejeita papel inválido mantendo o papel atual', () => {
    const account = TrainerAccount.create(validData);

    expect(() => account.changeRole('CHAMPION' as never)).toThrow('Papel inválido');
    expect(account.role).toBe('TRAINER');
  });

  it('atualiza a senha criptografada e rejeita valor vazio', () => {
    const account = TrainerAccount.create(validData);

    account.changePassword('hashed_novaSenha');
    expect(account.password).toBe('hashed_novaSenha');
    expect(() => account.changePassword('')).toThrow('não pode ser vazia');
    expect(account.password).toBe('hashed_novaSenha');
  });
});
