import { RegisterTrainerUseCase } from '@application/use-cases/RegisterTrainerUseCase';
import { ConflictError } from '@domain/errors/conflict-error';
import { InMemoryTrainerAccountRepository } from '@tests/mocks/in-memory-trainer-account-repository';
import { FakeHashProvider } from '@tests/mocks/fake-hash-provider';

describe('RegisterTrainerUseCase', () => {
  let repository: InMemoryTrainerAccountRepository;
  let sut: RegisterTrainerUseCase;

  const input = {
    name: 'Ash Ketchum',
    email: 'ash@pokemanager.com',
    city: 'Pallet',
    password: 'pikachu123',
  };

  beforeEach(() => {
    repository = new InMemoryTrainerAccountRepository();
    sut = new RegisterTrainerUseCase(repository, new FakeHashProvider());
  });

  it('cadastra o treinador com senha criptografada e papel TRAINER', async () => {
    // Act
    const result = await sut.execute(input);

    // Assert
    expect(result.role).toBe('TRAINER');
    expect(result).not.toHaveProperty('password');
    expect(repository.accounts).toHaveLength(1);
    expect(repository.accounts[0]?.password).toBe('hashed_pikachu123');
  });

  it('ignora um papel enviado pelo cliente (autocadastro sempre TRAINER)', async () => {
    const result = await sut.execute({ ...input, role: 'ADMIN' } as typeof input);
    expect(result.role).toBe('TRAINER');
  });

  it('lança ConflictError quando o e-mail já existe (inclusive com outra caixa)', async () => {
    await sut.execute(input);

    await expect(sut.execute({ ...input, email: ' ASH@pokemanager.com ' })).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(repository.accounts).toHaveLength(1);
  });
});
