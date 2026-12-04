import { UpdateTrainerRoleUseCase } from '@application/use-cases/UpdateTrainerRoleUseCase';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryTrainerAccountRepository } from '@tests/mocks/in-memory-trainer-account-repository';
import { makeTrainerAccount } from '@tests/mocks/factories';

describe('UpdateTrainerRoleUseCase', () => {
  let accounts: InMemoryTrainerAccountRepository;
  let sut: UpdateTrainerRoleUseCase;

  beforeEach(() => {
    accounts = new InMemoryTrainerAccountRepository();
    sut = new UpdateTrainerRoleUseCase(accounts);
  });

  it('ADMIN promove um treinador a ADMIN', async () => {
    const target = await accounts.create(makeTrainerAccount());

    const result = await sut.execute({
      targetTrainerId: target.id,
      newRole: 'ADMIN',
      currentTrainerRole: 'ADMIN',
    });

    expect(result.role).toBe('ADMIN');
    expect((await accounts.findById(target.id))?.role).toBe('ADMIN');
  });

  it('GYM_LEADER promove um treinador a GYM_LEADER', async () => {
    const target = await accounts.create(makeTrainerAccount());

    const result = await sut.execute({
      targetTrainerId: target.id,
      newRole: 'GYM_LEADER',
      currentTrainerRole: 'GYM_LEADER',
    });

    expect(result.role).toBe('GYM_LEADER');
  });

  it('GYM_LEADER não pode conceder o papel ADMIN', async () => {
    const target = await accounts.create(makeTrainerAccount());

    await expect(
      sut.execute({
        targetTrainerId: target.id,
        newRole: 'ADMIN',
        currentTrainerRole: 'GYM_LEADER',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(target.role).toBe('TRAINER');
  });

  it('GYM_LEADER não pode rebaixar um ADMIN', async () => {
    const admin = await accounts.create(makeTrainerAccount({ role: 'ADMIN' }));

    await expect(
      sut.execute({
        targetTrainerId: admin.id,
        newRole: 'TRAINER',
        currentTrainerRole: 'GYM_LEADER',
      }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('lança NotFoundError quando o treinador alvo não existe', async () => {
    await expect(
      sut.execute({ targetTrainerId: 'x', newRole: 'GYM_LEADER', currentTrainerRole: 'ADMIN' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});
