/**
 * @openapi
 * /api/v1/pokemons:
 *   get:
 *     tags:
 *       - Pokemons
 *     summary: Lista todos os Pokémons
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *         description: Filtra Pokémons por tipo
 *       - in: query
 *         name: minLevel
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: maxLevel
 *         schema:
 *           type: integer
 *           default: 100
 *     responses:
 *       200:
 *         description: Lista de Pokémons
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: "#/components/schemas/Pokemon"
 *   post:
 *     tags:
 *       - Pokemons
 *     summary: Cria um Pokémon
 *     description: Requer papel GYM_LEADER ou ADMIN.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: "#/components/schemas/CreatePokemon"
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       201:
 *         description: Pokémon criado
 *       400:
 *         description: Dados inválidos
 *       409:
 *         description: ID já cadastrado
 *
 * /api/v1/pokemons/search:
 *   get:
 *     tags:
 *       - Pokemons
 *     summary: Busca Pokémons por parte do nome, sem diferenciar maiúsculas
 *     parameters:
 *       - in: query
 *         name: name
 *         required: true
 *         schema:
 *           type: string
 *         example: pika
 *     responses:
 *       200:
 *         description: Pokémons encontrados
 *       400:
 *         description: Parâmetro name não informado
 *
 * /api/v1/pokemons/count:
 *   get:
 *     tags:
 *       - Pokemons
 *     summary: Conta o total de Pokémons cadastrados
 *     responses:
 *       200:
 *         description: Total de Pokémons
 *
 * /api/v1/pokemons/{id}:
 *   get:
 *     tags:
 *       - Pokemons
 *     summary: Busca um Pokémon por ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Pokémon encontrado
 *         content:
 *           application/json:
 *             schema:
 *               $ref: "#/components/schemas/Pokemon"
 *       404:
 *         description: Pokémon não encontrado
 *   put:
 *     tags:
 *       - Pokemons
 *     summary: Atualiza um Pokémon
 *     description: Requer papel GYM_LEADER ou ADMIN.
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
 *             $ref: "#/components/schemas/CreatePokemon"
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       200:
 *         description: Pokémon atualizado
 *       400:
 *         description: Dados inválidos
 *       404:
 *         description: Pokémon não encontrado
 *   delete:
 *     tags:
 *       - Pokemons
 *     summary: Remove um Pokémon
 *     description: Requer papel GYM_LEADER ou ADMIN.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       204:
 *         description: Pokémon removido
 *       404:
 *         description: Pokémon não encontrado
 *
 * /api/v1/pokemons/{id}/level:
 *   patch:
 *     tags:
 *       - Pokemons
 *     summary: Atualiza o nível de um Pokémon
 *     description: Requer papel GYM_LEADER ou ADMIN.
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
 *               - newLevel
 *             properties:
 *               newLevel:
 *                 type: integer
 *                 example: 10
 *     responses:
 *       401:
 *         description: Não autenticado
 *       403:
 *         description: Papel sem permissão
 *       200:
 *         description: Nível atualizado
 *       400:
 *         description: Nível inválido
 *       404:
 *         description: Pokémon não encontrado
 */
import { Router, type RequestHandler } from 'express';
import type { PokemonController } from '@infrastructure/http/controllers/PokemonController';
import { validateRequest } from '@infrastructure/http/middlewares/validate-request';
import { ensureRole } from '@infrastructure/http/middlewares/ensure-role';
import {
  createPokemonSchema,
  listPokemonsQuerySchema,
  pokemonIdParamsSchema,
  searchPokemonsQuerySchema,
  updatePokemonLevelSchema,
  updatePokemonSchema,
} from '@infrastructure/http/schemas/pokemon-schemas';

export function makePokemonRoutes(
  controller: PokemonController,
  ensureAuthenticated: RequestHandler,
): Router {
  const router = Router();
  // Entrega 3: escrita no catálogo exige login com papel GYM_LEADER ou ADMIN.
  const canManageCatalog = [ensureAuthenticated, ensureRole(['GYM_LEADER', 'ADMIN'])];

  router.get('/', validateRequest({ query: listPokemonsQuerySchema }), controller.list);
  router.get(
    '/search',
    validateRequest({ query: searchPokemonsQuerySchema }),
    controller.searchByName,
  );
  router.get('/count', controller.count);
  router.get('/:id', validateRequest({ params: pokemonIdParamsSchema }), controller.getById);
  router.patch(
    '/:id/level',
    ...canManageCatalog,
    validateRequest({ params: pokemonIdParamsSchema, body: updatePokemonLevelSchema }),
    controller.updateLevel,
  );
  router.post(
    '/',
    ...canManageCatalog,
    validateRequest({ body: createPokemonSchema }),
    controller.create,
  );
  router.put(
    '/:id',
    ...canManageCatalog,
    validateRequest({ params: pokemonIdParamsSchema, body: updatePokemonSchema }),
    controller.update,
  );
  router.delete(
    '/:id',
    ...canManageCatalog,
    validateRequest({ params: pokemonIdParamsSchema }),
    controller.delete,
  );

  return router;
}
