// Testes dos casos de uso de Treinador da Entrega 2, sem alterar o código original.
import { CreateTrainerUseCase } from '@application/use-cases/CreateTrainerUseCase';
import { GetTrainerByIdUseCase } from '@application/use-cases/GetTrainerByIdUseCase';
import { ListTrainersUseCase } from '@application/use-cases/ListTrainersUseCase';
import { SearchTrainersByNameUseCase } from '@application/use-cases/SearchTrainersByNameUseCase';
import { UpdateTrainerUseCase } from '@application/use-cases/UpdateTrainerUseCase';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';
import { makePokemon } from '@tests/mocks/factories';

describe('Treinadores (Entrega 2)', () => {
  let repository: InMemoryTrainerRepository;
  const ash = { name: 'Ash Ketchum', email: 'ash@pokemanager.com', city: 'Pallet' };

  beforeEach(() => {
    repository = new InMemoryTrainerRepository();
  });

  it('CreateTrainerUseCase e ListTrainersUseCase', async () => {
    const created = await new CreateTrainerUseCase(repository).execute(ash);
    expect(created.id).toBeDefined();
    expect(await new ListTrainersUseCase(repository).execute()).toHaveLength(1);
  });

  it('GetTrainerByIdUseCase retorna o treinador com seus Pokémons ou lança 404', async () => {
    const created = await repository.create(ash);
    repository.pokemons.push(makePokemon({ trainerId: created.id }));

    const sut = new GetTrainerByIdUseCase(repository);
    const found = await sut.execute(created.id);

    expect(found.pokemons).toHaveLength(1);
    await expect(sut.execute('inexistente')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('SearchTrainersByNameUseCase remove espaços do termo', async () => {
    await repository.create(ash);
    expect(await new SearchTrainersByNameUseCase(repository).execute('  ketch ')).toHaveLength(1);
  });

  it('UpdateTrainerUseCase atualiza ou lança 404', async () => {
    const created = await repository.create(ash);
    const sut = new UpdateTrainerUseCase(repository);

    const updated = await sut.execute(created.id, { ...ash, city: 'Viridian' });

    expect(updated.city).toBe('Viridian');
    await expect(sut.execute('inexistente', ash)).rejects.toMatchObject({ statusCode: 404 });
  });
});
