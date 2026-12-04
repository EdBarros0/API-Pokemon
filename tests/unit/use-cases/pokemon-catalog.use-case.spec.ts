// Testes dos casos de uso das Entregas 1 e 2 (catálogo), sem alterar o código original.
import { CreatePokemonUseCase } from '@application/use-cases/CreatePokemonUseCase';
import { GetPokemonByIdUseCase } from '@application/use-cases/GetPokemonByIdUseCase';
import { ListPokemonsUseCase } from '@application/use-cases/ListPokemonsUseCase';
import { SearchPokemonsByNameUseCase } from '@application/use-cases/SearchPokemonsByNameUseCase';
import { CountPokemonsUseCase } from '@application/use-cases/CountPokemonsUseCase';
import { UpdatePokemonUseCase } from '@application/use-cases/UpdatePokemonUseCase';
import { UpdatePokemonLevelUseCase } from '@application/use-cases/UpdatePokemonLevelUseCase';
import { DeletePokemonUseCase } from '@application/use-cases/DeletePokemonUseCase';
import { FindPokemonUseCase } from '@application/use-cases/findPokemon';
import { AppError } from '@domain/errors/app.error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory/InMemoryPokemonRepository';
import { InMemoryPokemonGateway } from '@infrastructure/gateways/in-memory-pokemon-gateway';
import { makePokemon } from '@tests/mocks/factories';

describe('Catálogo de Pokémons (Entregas 1 e 2)', () => {
  let repository: InMemoryPokemonRepository;
  let gateway: InMemoryPokemonGateway;

  beforeEach(() => {
    repository = new InMemoryPokemonRepository();
    gateway = new InMemoryPokemonGateway();
  });

  describe('CreatePokemonUseCase', () => {
    it('cria o Pokémon com os dados oficiais da PokéAPI', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);

      const pokemon = await sut.execute({ name: 'charmander', level: 10 });

      expect(pokemon).toMatchObject({ id: '4', type: 'FIRE', level: 10, trainerId: null });
    });

    it('usa nível 1 e associa o treinador informado', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);
      const pokemon = await sut.execute({ name: 'pikachu', trainerId: 'ash' });
      expect(pokemon.level).toBe(1);
      expect(pokemon.trainerId).toBe('ash');
    });

    it('lança NotFoundError para Pokémon inexistente na PokéAPI', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);
      await expect(sut.execute({ name: 'agumon' })).rejects.toBeInstanceOf(NotFoundError);
    });

    it('lança erro 409 quando a espécie já está cadastrada', async () => {
      const sut = new CreatePokemonUseCase(repository, gateway);
      await sut.execute({ name: 'pikachu' });
      await expect(sut.execute({ name: 'pikachu' })).rejects.toMatchObject({ statusCode: 409 });
    });
  });

  describe('consultas', () => {
    beforeEach(async () => {
      await repository.create(makePokemon());
      await repository.create(
        makePokemon({ id: '4', name: 'charmander', type: 'FIRE', level: 30 }),
      );
    });

    it('GetPokemonByIdUseCase retorna o Pokémon ou lança 404', async () => {
      const sut = new GetPokemonByIdUseCase(repository);
      await expect(sut.execute('25')).resolves.toMatchObject({ name: 'pikachu' });
      await expect(sut.execute('999')).rejects.toBeInstanceOf(AppError);
    });

    it('ListPokemonsUseCase filtra por tipo e faixa de nível', async () => {
      const sut = new ListPokemonsUseCase(repository);
      expect(await sut.execute({ minLevel: 1, maxLevel: 100 })).toHaveLength(2);
      expect(await sut.execute({ type: 'fire', minLevel: 1, maxLevel: 100 })).toHaveLength(1);
      expect(await sut.execute({ minLevel: 20, maxLevel: 40 })).toHaveLength(1);
    });

    it('SearchPokemonsByNameUseCase e CountPokemonsUseCase', async () => {
      expect(await new SearchPokemonsByNameUseCase(repository).execute('CHAR')).toHaveLength(1);
      expect(await new CountPokemonsUseCase(repository).execute()).toBe(2);
    });
  });

  describe('alterações', () => {
    beforeEach(async () => {
      await repository.create(makePokemon({ trainerId: 'ash' }));
    });

    it('UpdatePokemonUseCase atualiza os dados e mantém o treinador quando omitido', async () => {
      const sut = new UpdatePokemonUseCase(repository);
      const data = { name: 'raichu', type: 'ELECTRIC', hp: 60, attack: 90, defense: 55, level: 30 };

      const updated = await sut.execute('25', data);

      expect(updated).toMatchObject({ id: '25', name: 'raichu', trainerId: 'ash' });
      await expect(sut.execute('999', data)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('UpdatePokemonLevelUseCase altera o nível ou lança 404', async () => {
      const sut = new UpdatePokemonLevelUseCase(repository);
      await sut.execute('25', 50);
      expect((await repository.findById('25'))?.level).toBe(50);
      await expect(sut.execute('999', 5)).rejects.toMatchObject({ statusCode: 404 });
    });

    it('DeletePokemonUseCase remove ou lança 404', async () => {
      const sut = new DeletePokemonUseCase(repository);
      await sut.execute('25');
      expect(await repository.count()).toBe(0);
      await expect(sut.execute('25')).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('FindPokemonUseCase (consulta direta na PokéAPI)', () => {
    it('retorna os detalhes ou lança NotFoundError', async () => {
      const sut = new FindPokemonUseCase(gateway);
      await expect(sut.execute('bulbasaur')).resolves.toMatchObject({ id: 1 });
      await expect(sut.execute('agumon')).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
