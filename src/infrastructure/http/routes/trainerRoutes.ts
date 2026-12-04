/**
 * @openapi
 * /api/v1/trainers:
 *   get:
 *     tags:
 *       - Trainers
 *     summary: Lista todos os treinadores
 *     responses:
 *       200:
 *         description: Lista de treinadores
 *   post:
 *     tags:
 *       - Trainers
 *     summary: Cadastra um treinador
 *     description: Cadastro administrativo (sem senha). Requer papel GYM_LEADER ou ADMIN. Para autocadastro com login use POST /api/v1/auth/register.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - city
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ash Ketchum
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ash@example.com
 *               city:
 *                 type: string
 *                 example: Pallet
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       201:
 *         description: Treinador cadastrado
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: E-mail já cadastrado
 *
 * /api/v1/trainers/search:
 *   get:
 *     tags:
 *       - Trainers
 *     summary: Busca treinadores por parte do nome
 *     parameters:
 *       - in: query
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: Ash
 *     responses:
 *       200:
 *         description: Lista de treinadores correspondentes (vazia se não houver resultados)
 *       400:
 *         description: Parâmetro name ausente ou inválido
 *
 * /api/v1/trainers/{id}:
 *   get:
 *     tags:
 *       - Trainers
 *     summary: Busca um treinador pelo ID, incluindo seus Pokémons
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Treinador encontrado com a lista de Pokémons associados (vazia se não houver)
 *       404:
 *         description: Treinador não encontrado
 *   put:
 *     tags:
 *       - Trainers
 *     summary: Atualiza um treinador
 *     description: Permitido ao próprio treinador ou a um ADMIN.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - city
 *             properties:
 *               name:
 *                 type: string
 *                 example: Ash Ketchum
 *               email:
 *                 type: string
 *                 format: email
 *                 example: ash@example.com
 *               city:
 *                 type: string
 *                 example: Pallet
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       200:
 *         description: Treinador atualizado
 *       400:
 *         description: Dados inválidos
 *       404:
 *         description: Treinador não encontrado
 */
import { Router, type RequestHandler } from 'express';
import type { TrainerController } from '@infrastructure/http/controllers/TrainerController';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import { ensureRole, ensureSelfOrRole } from '@infrastructure/http/middlewares/ensure-role';
import {
  createTrainerSchema,
  getTrainerByIdSchema,
  searchTrainersQuerySchema,
  updateTrainerSchema,
} from '@infrastructure/http/schemas/trainer-schemas';

export function makeTrainerRoutes(
  controller: TrainerController,
  ensureAuthenticated: RequestHandler,
): Router {
  const router = Router();

  router.get('/', controller.list);
  router.get(
    '/search',
    validateRequest({ query: searchTrainersQuerySchema }),
    controller.searchByName,
  );
  router.get(
    '/:id',
    validateRequest({ params: getTrainerByIdSchema }),
    controller.getById,
  );
  // Entrega 3: cadastro administrativo restrito a GYM_LEADER/ADMIN.
  router.post(
    '/',
    ensureAuthenticated,
    ensureRole(['GYM_LEADER', 'ADMIN']),
    validateRequest({ body: createTrainerSchema }),
    controller.create,
  );
  // Entrega 3: só o próprio treinador ou um ADMIN altera os dados.
  router.put(
    '/:id',
    ensureAuthenticated,
    ensureSelfOrRole('id', ['ADMIN']),
    validateRequest({
      params: getTrainerByIdSchema,
      body: updateTrainerSchema,
    }),
    controller.update,
  );

  return router;
}
