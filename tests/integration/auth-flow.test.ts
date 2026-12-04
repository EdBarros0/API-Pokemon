import request from 'supertest';
import { app } from '@main/app';
import { prisma, resetDatabase } from '@tests/helpers/reset-db';
import { registerAndLogin } from '@tests/helpers/auth';

describe('Fluxo de autenticação (register → login → me → refresh → logout)', () => {
  beforeEach(resetDatabase);
  afterAll(async () => {
    await prisma.$disconnect();
  });

  const ash = {
    name: 'Ash Ketchum',
    email: 'ash@pokemanager.com',
    city: 'Pallet',
    password: 'pikachu123',
  };

  it('POST /auth/register cadastra (201) sem expor a senha e grava o hash no banco', async () => {
    const response = await request(app).post('/api/v1/auth/register').send(ash).expect(201);

    expect(response.body.data).toMatchObject({ email: ash.email, role: 'TRAINER' });
    expect(response.body.data).not.toHaveProperty('password');

    const stored = await prisma.trainer.findUnique({
      where: { email: ash.email },
      omit: { password: false },
    });
    expect(stored?.password).toMatch(/^\$2[aby]\$/);
    expect(stored?.password).not.toBe(ash.password);
  });

  it('POST /auth/register ignora role enviado e recusa e-mail duplicado (409)', async () => {
    const first = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...ash, role: 'ADMIN' })
      .expect(201);
    expect(first.body.data.role).toBe('TRAINER');

    await request(app).post('/api/v1/auth/register').send(ash).expect(409);
  });

  it('POST /auth/login devolve tokens e grava o refresh token em cookie HttpOnly', async () => {
    await request(app).post('/api/v1/auth/register').send(ash).expect(201);

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ash.email, password: ash.password })
      .expect(200);

    expect(response.body.data).toMatchObject({ tokenType: 'Bearer', expiresIn: '15m' });
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    const cookie = (response.headers['set-cookie'] as unknown as string[])[0];
    expect(cookie).toMatch(/^refreshToken=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  it('POST /auth/login recusa senha errada com 401', async () => {
    await request(app).post('/api/v1/auth/register').send(ash).expect(201);
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: ash.email, password: 'errada123' })
      .expect(401);
  });

  it('ciclo completo de sessão com rotação e revogação', async () => {
    const session = await registerAndLogin(app, ash);

    // Rota protegida com o access token
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(200);
    expect(me.body).toMatchObject({ id: session.id, email: ash.email });
    expect(me.body).not.toHaveProperty('password');

    // Refresh pelo cookie HttpOnly: novo par de tokens
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh-token')
      .set('Cookie', session.cookie)
      .expect(200);
    expect(refreshed.body.data.refreshToken).not.toBe(session.refreshToken);

    // O refresh token antigo não pode ser reutilizado
    await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: session.refreshToken })
      .expect(401);

    // Logout coloca o access token na blacklist
    const newAccessToken = refreshed.body.data.accessToken as string;
    await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(200);

    const afterLogout = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${newAccessToken}`)
      .expect(401);
    expect(afterLogout.body.message).toMatch(/Sessão encerrada/);

    // E o refresh token emitido antes do logout também foi apagado
    await request(app)
      .post('/api/v1/auth/refresh-token')
      .send({ refreshToken: refreshed.body.data.refreshToken })
      .expect(401);
  });

  it('rotas protegidas recusam requisição sem token, com formato errado ou token inválido', async () => {
    await request(app).get('/api/v1/auth/me').expect(401);
    await request(app).get('/api/v1/auth/me').set('Authorization', 'Token abc').expect(401);
    await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', 'Bearer abc.def.ghi')
      .expect(401);
    await request(app).post('/api/v1/auth/refresh-token').expect(401);
  });
});
