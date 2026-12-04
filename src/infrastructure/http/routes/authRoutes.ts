/**
 * @openapi
 * /api/v1/auth/register:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Cadastra um treinador com senha criptografada (papel TRAINER)
 *     description: Qualquer campo "role" enviado no corpo é ignorado.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/RegisterTrainer"
 *     responses:
 *       201:
 *         description: Treinador cadastrado (sem o hash da senha)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: "#/components/schemas/TrainerProfile"
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: E-mail já cadastrado
 *       429:
 *         description: Limite de requisições excedido
 *
 * /api/v1/auth/login:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Autentica o treinador e emite Access Token (JWT) e Refresh Token
 *     description: O refresh token também é gravado no cookie HttpOnly "refreshToken".
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/Login"
 *     responses:
 *       200:
 *         description: Login realizado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/AuthTokensResponse"
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: E-mail ou senha inválidos
 *       429:
 *         description: Muitas tentativas de autenticação (5 a cada 5 minutos)
 *
 * /api/v1/auth/refresh-token:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Renova a sessão (rotação do Refresh Token)
 *     description: Lê o refresh token do cookie HttpOnly; se não houver cookie, aceita o campo refreshToken no corpo. O token usado é invalidado.
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken:
 *                 type: string
 *     responses:
 *       200:
 *         description: Novo par de tokens emitido
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/AuthTokensResponse"
 *       401:
 *         description: Refresh token ausente, inválido, já utilizado ou expirado
 *       429:
 *         description: Muitas tentativas de autenticação
 *
 * /api/v1/auth/logout:
 *   post:
 *     tags:
 *       - Auth
 *     summary: Encerra a sessão (Access Token vai para a blacklist e o Refresh Token é apagado)
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Sessão encerrada
 *       401:
 *         description: Token ausente, inválido ou sessão já encerrada
 *       429:
 *         description: Limite de requisições excedido
 *
 * /api/v1/auth/me:
 *   get:
 *     tags:
 *       - Auth
 *     summary: Retorna o perfil do treinador autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Perfil do treinador (sem senha)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/TrainerProfile"
 *       401:
 *         description: Token ausente, inválido ou sessão encerrada
 *       429:
 *         description: Limite de requisições excedido
 */
import { Router, type RequestHandler } from 'express';
import type { AuthController } from '@infrastructure/http/controllers/AuthController';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import {
  loginSchema,
  refreshTokenSchema,
  registerTrainerSchema,
} from '@infrastructure/http/schemas/auth-schemas';

export function makeAuthRoutes(
  controller: AuthController,
  ensureAuthenticated: RequestHandler,
): Router {
  const router = Router();

  router.post('/register', validateRequest({ body: registerTrainerSchema }), controller.register);
  router.post('/login', validateRequest({ body: loginSchema }), controller.login);
  router.post(
    '/refresh-token',
    validateRequest({ body: refreshTokenSchema }),
    controller.refreshToken,
  );
  router.post('/logout', ensureAuthenticated, controller.logout);
  router.get('/me', ensureAuthenticated, controller.me);

  return router;
}
