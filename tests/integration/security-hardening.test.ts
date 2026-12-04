import request from 'supertest';
import { app } from '@main/app';
import { rateLimitSettings } from '@infrastructure/http/middlewares/rate-limiter';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import { createPrivilegedAndLogin, registerAndLogin } from '@tests/helpers/auth';

describe('Blindagem OWASP e RBAC', () => {
  beforeEach(resetDatabase);
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('remove tags <script> do nome antes de persistir (XSS)', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: '<script>alert("xss")</script>Gary Oak',
        email: 'gary@pokemanager.com',
        city: '<b>Pallet</b>',
        password: 'eevee12345',
      })
      .expect(201);

    expect(response.body.data.name).toBe('Gary Oak');
    const stored = await prisma.trainer.findUnique({ where: { email: 'gary@pokemanager.com' } });
    expect(stored?.name).toBe('Gary Oak');
    expect(stored?.city).toBe('Pallet');
  });

  it('não altera a senha durante a sanitização (login com caracteres especiais funciona)', async () => {
    await registerAndLogin(app, {
      name: 'Brock',
      email: 'brock@pokemanager.com',
      password: 'onix<b>1234',
    });
  });

  it('RBAC: TRAINER recebe 403 em rotas de GYM_LEADER/ADMIN', async () => {
    const trainer = await registerAndLogin(app, { name: 'Misty', email: 'misty@pokemanager.com' });
    const auth = `Bearer ${trainer.accessToken}`;

    await request(app)
      .patch(`/api/v1/trainers/${trainer.id}/role`)
      .set('Authorization', auth)
      .send({ role: 'ADMIN' })
      .expect(403);
    await request(app)
      .post('/api/v1/pokemons')
      .set('Authorization', auth)
      .send({ name: 'pikachu' })
      .expect(403);
    await request(app).delete('/api/v1/pokemons/25').set('Authorization', auth).expect(403);
  });

  it('RBAC: ADMIN altera papéis e GYM_LEADER não concede ADMIN', async () => {
    const admin = await createPrivilegedAndLogin(app, 'ADMIN');
    const leader = await createPrivilegedAndLogin(app, 'GYM_LEADER');
    const trainer = await registerAndLogin(app, { name: 'Misty', email: 'misty@pokemanager.com' });

    const promoted = await request(app)
      .patch(`/api/v1/trainers/${trainer.id}/role`)
      .set('Authorization', `Bearer ${leader.accessToken}`)
      .send({ role: 'GYM_LEADER' })
      .expect(200);
    expect(promoted.body.data.role).toBe('GYM_LEADER');

    await request(app)
      .patch(`/api/v1/trainers/${trainer.id}/role`)
      .set('Authorization', `Bearer ${leader.accessToken}`)
      .send({ role: 'ADMIN' })
      .expect(403);

    await request(app)
      .patch(`/api/v1/trainers/${trainer.id}/role`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ role: 'ADMIN' })
      .expect(200);
  });

  it('rotas de escrita antigas: 401 sem token e liberadas para ADMIN', async () => {
    await request(app).post('/api/v1/pokemons').send({ name: 'pikachu' }).expect(401);
    await request(app)
      .post('/api/v1/trainers')
      .send({ name: 'Ash', email: 'a@a.com', city: 'P' })
      .expect(401);

    const admin = await createPrivilegedAndLogin(app, 'ADMIN');
    await request(app)
      .post('/api/v1/pokemons')
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ name: 'pikachu' })
      .expect(201);

    // Rotas de leitura continuam públicas
    await request(app).get('/api/v1/pokemons').expect(200);
    await request(app).get('/api/v1/trainers').expect(200);
  });

  it('PUT /trainers/:id só é permitido ao próprio treinador ou ADMIN', async () => {
    const ash = await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });
    const misty = await registerAndLogin(app, { name: 'Misty', email: 'misty@pokemanager.com' });
    const body = { name: 'Ash Ketchum', email: 'ash@pokemanager.com', city: 'Viridian' };

    await request(app)
      .put(`/api/v1/trainers/${ash.id}`)
      .set('Authorization', `Bearer ${misty.accessToken}`)
      .send(body)
      .expect(403);
    await request(app)
      .put(`/api/v1/trainers/${ash.id}`)
      .set('Authorization', `Bearer ${ash.accessToken}`)
      .send(body)
      .expect(200);
  });

  it('GET /trainers não expõe o hash da senha', async () => {
    await registerAndLogin(app, { name: 'Ash Ketchum', email: 'ash@pokemanager.com' });
    const response = await request(app).get('/api/v1/trainers').expect(200);
    expect(response.body[0]).not.toHaveProperty('password');
  });

  it('validação Zod: e-mail malformado e senha curta retornam 400 estruturado', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'Ash', email: 'nao-e-email', city: 'Pallet', password: '123' })
      .expect(400);

    expect(response.body.message).toBe('Dados de entrada inválidos');
    const fields = (response.body.details as Array<{ field: string }>).map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  it('corpo acima de 10kb é recusado com 413 e JSON malformado com 400', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ name: 'x'.repeat(20_000) })
      .expect(413);
    await request(app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":')
      .expect(400);
  });

  it('Helmet aplica os cabeçalhos de segurança e esconde o X-Powered-By', async () => {
    const response = await request(app).get('/api/v1/pokemons');
    expect(response.headers['x-powered-by']).toBeUndefined();
    expect(response.headers['x-frame-options']).toBe('DENY');
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['strict-transport-security']).toContain('max-age=31536000');
  });

  it('CORS libera apenas a origem configurada em FRONTEND_URL', async () => {
    const allowed = await request(app)
      .get('/api/v1/pokemons')
      .set('Origin', 'http://localhost:3000');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const blocked = await request(app).get('/api/v1/pokemons').set('Origin', 'http://evil.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('Rate limiting: a 6ª tentativa de login em 5 minutos recebe 429', async () => {
    rateLimitSettings.enabled = true;
    try {
      for (let attempt = 1; attempt <= 5; attempt += 1) {
        await request(app)
          .post('/api/v1/auth/login')
          .send({ email: 'ash@pokemanager.com', password: 'errada123' })
          .expect(401);
      }

      const blocked = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: 'ash@pokemanager.com', password: 'errada123' })
        .expect(429);
      expect(blocked.body.message).toMatch(/Muitas tentativas/);
    } finally {
      rateLimitSettings.enabled = false;
    }
  });
});

describe('Observabilidade', () => {
  it('GET /health confirma API e banco conectados', async () => {
    const response = await request(app).get('/health').expect(200);
    expect(response.body).toMatchObject({ status: 'healthy', database: 'connected' });
  });
});
