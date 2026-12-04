import { CatchPokemonUseCase } from '@application/use-cases/CatchPokemonUseCase';
import { ListTeamUseCase } from '@application/use-cases/ListTeamUseCase';
import { ReleasePokemonUseCase } from '@application/use-cases/ReleasePokemonUseCase';
import { MAX_TEAM_SIZE } from '@domain/entities/Capture';
import type { Trainer } from '@domain/entities/Trainer';
import { AppError } from '@domain/errors/app.error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { InMemoryPokemonRepository } from '@infrastructure/database/in-memory/InMemoryPokemonRepository';
import { InMemoryPokemonGateway } from '@infrastructure/gateways/in-memory-pokemon-gateway';
import { InMemoryCaptureRepository } from '@tests/mocks/in-memory-capture-repository';
import { InMemoryTrainerRepository } from '@tests/mocks/in-memory-trainer-repository';
import { makePokemon } from '@tests/mocks/factories';

describe('Time Pokémon (captura, listagem e soltura)', () => {
  let pokemons: InMemoryPokemonRepository;
  let captures: InMemoryCaptureRepository;
  let trainers: InMemoryTrainerRepository;
  let gateway: InMemoryPokemonGateway;
  let catchPokemon: CatchPokemonUseCase;
  let ash: Trainer;

  beforeEach(async () => {
    pokemons = new InMemoryPokemonRepository();
    captures = new InMemoryCaptureRepository(pokemons);
    trainers = new InMemoryTrainerRepository();
    gateway = new InMemoryPokemonGateway();
    catchPokemon = new CatchPokemonUseCase(captures, pokemons, trainers, gateway);
    ash = await trainers.create({ name: 'Ash', email: 'ash@pokemanager.com', city: 'Pallet' });
  });

  async function fillTeam(trainerId: string, amount: number): Promise<void> {
    for (let i = 0; i < amount; i += 1) {
      await catchPokemon.execute({ trainerId, pokemonName: 'pikachu' });
    }
  }

  describe('CatchPokemonUseCase', () => {
    it('captura o Pokémon com dados da PokéAPI e cadastra a espécie no catálogo', async () => {
      const capture = await catchPokemon.execute({
        trainerId: ash.id,
        pokemonName: 'Pikachu',
        nickname: 'Pika',
        level: 5,
      });

      expect(capture.pokemon.name).toBe('pikachu');
      expect(capture.pokemon.type).toBe('ELECTRIC');
      expect(capture.nickname).toBe('Pika');
      expect(capture.level).toBe(5);
      expect(await pokemons.findById('25')).not.toBeNull();
    });

    it('usa nível 1 e apelido nulo por padrão e reaproveita a espécie já catalogada', async () => {
      await pokemons.create(makePokemon({ name: 'pikachu-catalogo' }));

      const capture = await catchPokemon.execute({ trainerId: ash.id, pokemonName: 'pikachu' });

      expect(capture.level).toBe(1);
      expect(capture.nickname).toBeNull();
      expect(capture.pokemon.name).toBe('pikachu-catalogo');
      expect(await pokemons.count()).toBe(1);
    });

    it(`permite completar o time com exatamente ${MAX_TEAM_SIZE} Pokémons (valor limite)`, async () => {
      await fillTeam(ash.id, MAX_TEAM_SIZE - 1);

      await expect(
        catchPokemon.execute({ trainerId: ash.id, pokemonName: 'charmander' }),
      ).resolves.toBeDefined();
      expect(await captures.countByTrainer(ash.id)).toBe(MAX_TEAM_SIZE);
    });

    it(`bloqueia o ${MAX_TEAM_SIZE + 1}º Pokémon com erro 422 sem consultar a PokéAPI`, async () => {
      await fillTeam(ash.id, MAX_TEAM_SIZE);
      const spy = jest.spyOn(gateway, 'findByName');

      const attempt = catchPokemon.execute({ trainerId: ash.id, pokemonName: 'bulbasaur' });

      await expect(attempt).rejects.toBeInstanceOf(AppError);
      await expect(attempt).rejects.toMatchObject({ statusCode: 422 });
      expect(spy).not.toHaveBeenCalled();
      expect(await captures.countByTrainer(ash.id)).toBe(MAX_TEAM_SIZE);
    });

    it('o limite é por treinador: outro treinador ainda pode capturar', async () => {
      const misty = await trainers.create({
        name: 'Misty',
        email: 'misty@pokemanager.com',
        city: 'Cerulean',
      });
      await fillTeam(ash.id, MAX_TEAM_SIZE);

      await expect(
        catchPokemon.execute({ trainerId: misty.id, pokemonName: 'pikachu' }),
      ).resolves.toBeDefined();
    });

    it('lança NotFoundError quando o treinador não existe', async () => {
      await expect(
        catchPokemon.execute({ trainerId: 'inexistente', pokemonName: 'pikachu' }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it('lança NotFoundError quando o Pokémon não existe na PokéAPI', async () => {
      await expect(
        catchPokemon.execute({ trainerId: ash.id, pokemonName: 'agumon' }),
      ).rejects.toMatchObject({ message: expect.stringContaining('PokeAPI') });
    });
  });

  describe('ListTeamUseCase', () => {
    it('lista as capturas do treinador com os dados da espécie', async () => {
      await fillTeam(ash.id, 2);

      const team = await new ListTeamUseCase(captures, trainers).execute(ash.id);

      expect(team).toHaveLength(2);
      expect(team[0]?.pokemon.id).toBe('25');
    });

    it('lança NotFoundError quando o treinador não existe', async () => {
      await expect(
        new ListTeamUseCase(captures, trainers).execute('inexistente'),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });

  describe('ReleasePokemonUseCase', () => {
    let release: ReleasePokemonUseCase;

    beforeEach(() => {
      release = new ReleasePokemonUseCase(captures);
    });

    it('o dono solta o próprio Pokémon', async () => {
      const capture = await catchPokemon.execute({ trainerId: ash.id, pokemonName: 'pikachu' });

      await release.execute({
        captureId: capture.id,
        currentTrainerId: ash.id,
        currentTrainerRole: 'TRAINER',
      });

      expect(await captures.countByTrainer(ash.id)).toBe(0);
    });

    it('um TRAINER não pode soltar o Pokémon de outro treinador (403)', async () => {
      const capture = await catchPokemon.execute({ trainerId: ash.id, pokemonName: 'pikachu' });

      await expect(
        release.execute({
          captureId: capture.id,
          currentTrainerId: 'outro',
          currentTrainerRole: 'GYM_LEADER',
        }),
      ).rejects.toBeInstanceOf(ForbiddenError);
      expect(await captures.countByTrainer(ash.id)).toBe(1);
    });

    it('um ADMIN pode soltar qualquer Pokémon', async () => {
      const capture = await catchPokemon.execute({ trainerId: ash.id, pokemonName: 'pikachu' });

      await release.execute({
        captureId: capture.id,
        currentTrainerId: 'admin',
        currentTrainerRole: 'ADMIN',
      });

      expect(await captures.countByTrainer(ash.id)).toBe(0);
    });

    it('lança NotFoundError quando a captura não existe', async () => {
      await expect(
        release.execute({ captureId: 'x', currentTrainerId: ash.id, currentTrainerRole: 'ADMIN' }),
      ).rejects.toBeInstanceOf(NotFoundError);
    });
  });
});
