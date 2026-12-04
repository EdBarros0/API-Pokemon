/**
 * @openapi
 * /api/v1/trainers/{id}/role:
 *   patch:
 *     tags:
 *       - Trainers
 *     summary: Altera o papel de acesso de um treinador (RBAC)
 *     description: Permitido para GYM_LEADER e ADMIN. Somente ADMIN pode conceder ou remover o papel ADMIN.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - role
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [TRAINER, GYM_LEADER, ADMIN]
 *     responses:
 *       200:
 *         description: Papel atualizado
 *       400:
 *         description: Dados inválidos
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       404:
 *         description: Treinador não encontrado
 *
 * /api/v1/trainers/{trainerId}/captures:
 *   post:
 *     tags:
 *       - Trainers
 *     summary: Captura um Pokémon para um treinador (rota da Entrega 2)
 *     description: Exige login. O próprio treinador ou um ADMIN podem capturar. Limite de 6 Pokémons no time.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: trainerId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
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
 *       403:
 *         description: Sem permissão para este treinador
 *       404:
 *         description: Treinador ou Pokémon não encontrado
 *       422:
 *         description: O time já possui 6 Pokémons
 *
 * /api/v1/trainers/{trainerId}/team:
 *   get:
 *     tags:
 *       - Trainers
 *     summary: Lista o time atual de um treinador (rota da Entrega 2)
 *     parameters:
 *       - in: path
 *         name: trainerId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Time do treinador
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Capture"
 *       400:
 *         description: ID inválido
 *       404:
 *         description: Treinador não encontrado
 */
import { Router, type RequestHandler } from 'express';
import type { TeamController } from '@infrastructure/http/controllers/TeamController';
import type { TrainerAccessController } from '@infrastructure/http/controllers/TrainerAccessController';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import { ensureRole, ensureSelfOrRole } from '@infrastructure/http/middlewares/ensure-role';
import { getTrainerByIdSchema } from '@infrastructure/http/schemas/trainer-schemas';
import {
  catchPokemonSchema,
  trainerIdParamsSchema,
  updateTrainerRoleSchema,
} from '@infrastructure/http/schemas/team-schemas';

export function makeTrainerTeamRoutes(
  teamController: TeamController,
  accessController: TrainerAccessController,
  ensureAuthenticated: RequestHandler,
): Router {
  const router = Router();

  router.patch(
    '/:id/role',
    ensureAuthenticated,
    ensureRole(['GYM_LEADER', 'ADMIN']),
    validateRequest({ params: getTrainerByIdSchema, body: updateTrainerRoleSchema }),
    accessController.updateRole,
  );
  router.post(
    '/:trainerId/captures',
    ensureAuthenticated,
    ensureSelfOrRole('trainerId', ['ADMIN']),
    validateRequest({ params: trainerIdParamsSchema, body: catchPokemonSchema }),
    teamController.catchForTrainer,
  );
  router.get(
    '/:trainerId/team',
    validateRequest({ params: trainerIdParamsSchema }),
    teamController.listTrainerTeam,
  );

  return router;
}
