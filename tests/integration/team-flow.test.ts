import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import { createPrivilegedAndLogin, registerAndLogin } from '@tests/helpers/auth';

// USE_EXTERNAL_API=false: a "PokéAPI" é o gateway em memória (pikachu, charmander, bulbasaur).
describe('Time Pokémon via HTTP (catch, list, release)', () => {
  beforeEach(resetDatabase);
  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function catchFor(
    token: string,
    name: string,
    expected: number,
  ): Promise<request.Response> {
    return request(app)
      .post('/api/v1/me/team/catch')
      .set('Authorization', `Bearer ${token}`)
      .send({ name })
      .expect(expected);
  }

  it('captura usando o treinador do token e lista o time', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });

    const caught = await request(app)
      .post('/api/v1/me/team/catch')
      .set('Authorization', `Bearer ${ash.accessToken}`)
      .send({ name: 'Pikachu', nickname: 'Pika', level: 5 })
      .expect(201);

    expect(caught.body.data).toMatchObject({
      trainerId: ash.id,
      nickname: 'Pika',
      level: 5,
      pokemon: { id: '25', name: 'pikachu', type: 'ELECTRIC' },
    });

    const team = await request(app)
      .get('/api/v1/me/team')
      .set('Authorization', `Bearer ${ash.accessToken}`)
      .expect(200);
    expect(team.body).toHaveLength(1);

    // A espécie também entrou no catálogo público da Entrega 1
    await request(app).get('/api/v1/pokemons/25').expect(200);
  });

  it('aplica o limite de 6 Pokémons (422 no sétimo)', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });
    const names = ['pikachu', 'charmander', 'bulbasaur', 'pikachu', 'charmander', 'bulbasaur'];

    for (const name of names) {
      await catchFor(ash.accessToken, name, 201);
    }

    const blocked = await catchFor(ash.accessToken, 'pikachu', 422);
    expect(blocked.body.message).toMatch(/6 Pokémons/);
  });

  it('valida o corpo da captura e responde 404 para Pokémon inexistente', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });

    await catchFor(ash.accessToken, 'nome inválido!', 400);
    await catchFor(ash.accessToken, 'agumon', 404);
    await request(app).post('/api/v1/me/team/catch').send({ name: 'pikachu' }).expect(401);
  });

  it('somente o dono (ou ADMIN) solta o Pokémon', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });
    const misty = await registerAndLogin(app, { name: 'Misty', email: 'misty@pokemanager.com' });
    const admin = await createPrivilegedAndLogin(app, 'ADMIN');

    const first = await catchFor(ash.accessToken, 'pikachu', 201);
    const second = await catchFor(ash.accessToken, 'bulbasaur', 201);

    const forbidden = await request(app)
      .delete(`/api/v1/me/team/${first.body.data.id}`)
      .set('Authorization', `Bearer ${misty.accessToken}`)
      .expect(403);
    expect(forbidden.body.message).toBe(
      'Você não tem permissão para alterar Pokémons de outro treinador',
    );

    await request(app)
      .delete(`/api/v1/me/team/${first.body.data.id}`)
      .set('Authorization', `Bearer ${ash.accessToken}`)
      .expect(204);
    await request(app)
      .delete(`/api/v1/me/team/${second.body.data.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(204);
    await request(app)
      .delete(`/api/v1/me/team/${second.body.data.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .expect(404);
  });

  it('rotas da Entrega 2: POST /trainers/:trainerId/captures e GET /trainers/:trainerId/team', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });
    const misty = await registerAndLogin(app, { name: 'Misty', email: 'misty@pokemanager.com' });

    await request(app)
      .post(`/api/v1/trainers/${ash.id}/captures`)
      .set('Authorization', `Bearer ${ash.accessToken}`)
      .send({ name: 'charmander' })
      .expect(201);

    // Outro treinador não captura em nome do Ash
    await request(app)
      .post(`/api/v1/trainers/${ash.id}/captures`)
      .set('Authorization', `Bearer ${misty.accessToken}`)
      .send({ name: 'pikachu' })
      .expect(403);

    const team = await request(app).get(`/api/v1/trainers/${ash.id}/team`).expect(200);
    expect(team.body).toHaveLength(1);
    expect(team.body[0].pokemon.name).toBe('charmander');

    await request(app)
      .get('/api/v1/trainers/00000000-0000-0000-0000-000000000000/team')
      .expect(404);
  });
});
