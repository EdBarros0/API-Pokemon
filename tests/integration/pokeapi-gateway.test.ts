import nock from 'nock';
import { PokeApiAxiosGateway } from '@infrastructure/gateways/poke-api-axios-gateway';
import { PokeAPIGateway } from '@infrastructure/gateways/pokeAPI-gateway';

// Testes herméticos: a PokéAPI é simulada com nock e nenhuma chamada sai para a internet.
const POKEAPI = 'https://pokeapi.co';

const pikachuResponse = {
  id: 25,
  name: 'pikachu',
  base_experience: 112,
  height: 4,
  weight: 60,
  types: [{ slot: 1, type: { name: 'electric' } }],
  abilities: [{ is_hidden: false, ability: { name: 'static' } }],
  stats: [
    { base_stat: 35, stat: { name: 'hp' } },
    { base_stat: 55, stat: { name: 'attack' } },
    { base_stat: 40, stat: { name: 'defense' } },
  ],
  sprites: {
    front_default: 'front.png',
    other: { 'official-artwork': { front_default: 'artwork.png' } },
  },
};

describe('Gateways da PokéAPI (fronteira externa)', () => {
  beforeAll(() => nock.disableNetConnect());
  afterEach(() => nock.cleanAll());
  afterAll(() => nock.enableNetConnect());

  describe('PokeApiAxiosGateway (usado na captura e no cadastro)', () => {
    const gateway = new PokeApiAxiosGateway();

    it('converte a resposta 200 para o formato do domínio', async () => {
      nock(POKEAPI).get('/api/v2/pokemon/pikachu/').reply(200, pikachuResponse);

      await expect(gateway.findByName(' Pikachu ')).resolves.toEqual({
        id: 25,
        name: 'pikachu',
        spriteUrl: 'artwork.png',
        baseExperience: 112,
        height: 4,
        weight: 60,
        type: 'ELECTRIC',
        hp: 35,
        attack: 55,
        defense: 40,
      });
    });

    it('retorna null quando a PokéAPI responde 404', async () => {
      nock(POKEAPI).get('/api/v2/pokemon/agumon/').reply(404, 'Not Found');
      await expect(gateway.findByName('agumon')).resolves.toBeNull();
    });

    it('converte falha da PokéAPI (500) e erro de rede em 503', async () => {
      nock(POKEAPI).get('/api/v2/pokemon/pikachu/').reply(500);
      await expect(gateway.findByName('pikachu')).rejects.toMatchObject({ statusCode: 503 });

      nock(POKEAPI).get('/api/v2/pokemon/pikachu/').replyWithError('ECONNRESET');
      await expect(gateway.findByName('pikachu')).rejects.toMatchObject({ statusCode: 503 });
    });
  });

  describe('PokeAPIGateway (consulta /pokeapi/pokemons/:idOrName)', () => {
    const gateway = new PokeAPIGateway();

    it('mapeia tipos, habilidades, status e sprites', async () => {
      nock(POKEAPI).get('/api/v2/pokemon/25/').reply(200, pikachuResponse);

      const details = await gateway.findPokemonByID('25');

      expect(details).toMatchObject({
        id: 25,
        types: ['electric'],
        abilities: [{ name: 'static', isHidden: false }],
        sprites: { frontDefault: 'front.png', officialArtwork: 'artwork.png' },
      });
    });

    it('retorna null para 404 e 503 para indisponibilidade', async () => {
      nock(POKEAPI).get('/api/v2/pokemon/agumon/').reply(404);
      await expect(gateway.findPokemonByID('agumon')).resolves.toBeNull();

      nock(POKEAPI).get('/api/v2/pokemon/pikachu/').reply(503);
      await expect(gateway.findPokemonByID('pikachu')).rejects.toMatchObject({ statusCode: 503 });
    });
  });
});
