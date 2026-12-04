/**
 * @openapi
 * /api/v1/me/team:
 *   get:
 *     tags:
 *       - Meu time
 *     summary: Lista o time do treinador autenticado
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Capturas do treinador, com os dados do Pokémon
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Capture"
 *       401:
 *         description: Não autenticado
 *
 * /api/v1/me/team/catch:
 *   post:
 *     tags:
 *       - Meu time
 *     summary: Captura um Pokémon para o time do treinador autenticado
 *     description: O ID do treinador é extraído do token JWT. Consulta a PokéAPI e respeita o limite de 6 Pokémons no time.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/CatchPokemon"
 *     responses:
 *       201:
 *         description: Pokémon capturado
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autenticado
 *       404:
 *         description: Pokémon não existe na PokéAPI
 *       422:
 *         description: O time já possui 6 Pokémons
 *       503:
 *         description: PokéAPI indisponível
 *
 * /api/v1/me/team/{captureId}:
 *   delete:
 *     tags:
 *       - Meu time
 *     summary: Solta um Pokémon do time
 *     description: Apenas o dono da captura pode soltá-lo; ADMIN pode soltar qualquer um.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: captureId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       204:
 *         description: Pokémon solto
 *       400:
 *         description: ID inválido
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: A captura pertence a outro treinador
 *       404:
 *         description: Captura não encontrada
 */
import { Router, type RequestHandler } from 'express';
import type { TeamController } from '@infrastructure/http/controllers/TeamController';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import {
  captureIdParamsSchema,
  catchPokemonSchema,
} from '@infrastructure/http/schemas/team-schemas';

export function makeMeRoutes(
  controller: TeamController,
  ensureAuthenticated: RequestHandler,
): Router {
  const router = Router();

  // Todas as rotas /me exigem um treinador autenticado.
  router.use(ensureAuthenticated);

  router.get('/team', controller.listMyTeam);
  router.post('/team/catch', validateRequest({ body: catchPokemonSchema }), controller.catchForMe);
  router.delete(
    '/team/:captureId',
    validateRequest({ params: captureIdParamsSchema }),
    controller.release,
  );

  return router;
}
