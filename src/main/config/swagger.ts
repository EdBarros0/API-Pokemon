import { existsSync } from 'node:fs';
import { join } from 'node:path';
import swaggerJSDoc from 'swagger-jsdoc';

const sourceRoutesDirectory = join(
  process.cwd(),
  'src/infrastructure/http/routes',
);
const routeFiles = existsSync(sourceRoutesDirectory)
  ? join(sourceRoutesDirectory, '*.ts')
  : join(process.cwd(), 'dist/infrastructure/http/routes/*.js');

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'PokéManager API',
      version: '1.0.0',
      description:
        'API REST para gerenciamento de Pokémons. Rotas protegidas exigem o header Authorization: Bearer <accessToken>, obtido em POST /api/v1/auth/login.',
    },
    servers: [
      {
        url: '/',
        description: 'Mesma origem da documentação',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        RegisterTrainer: {
          type: 'object',
          required: ['name', 'email', 'city', 'password'],
          properties: {
            name: { type: 'string', minLength: 3, example: 'Ash Ketchum' },
            email: { type: 'string', format: 'email', example: 'ash@pokemanager.com' },
            city: { type: 'string', example: 'Pallet' },
            password: { type: 'string', minLength: 8, maxLength: 72, example: 'pikachu123' },
          },
        },
        Login: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'ash@pokemanager.com' },
            password: { type: 'string', example: 'pikachu123' },
          },
        },
        TrainerProfile: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Ash Ketchum' },
            email: { type: 'string', format: 'email', example: 'ash@pokemanager.com' },
            city: { type: 'string', example: 'Pallet' },
            role: { type: 'string', enum: ['TRAINER', 'GYM_LEADER', 'ADMIN'] },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        AuthTokensResponse: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                tokenType: { type: 'string', example: 'Bearer' },
                accessToken: { type: 'string' },
                expiresIn: { type: 'string', example: '15m' },
                refreshToken: { type: 'string' },
                trainer: { $ref: '#/components/schemas/TrainerProfile' },
              },
            },
          },
        },
        CatchPokemon: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', example: 'pikachu' },
            nickname: { type: 'string', maxLength: 50, example: 'Pika' },
            level: { type: 'integer', minimum: 1, maximum: 100, default: 1 },
          },
        },
        Capture: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            trainerId: { type: 'string', format: 'uuid' },
            pokemonId: { type: 'string', example: '25' },
            nickname: { type: 'string', nullable: true },
            level: { type: 'integer', example: 1 },
            capturedAt: { type: 'string', format: 'date-time' },
            pokemon: { $ref: '#/components/schemas/Pokemon' },
          },
        },
        CreatePokemon: {
          type: 'object',
          required: ['name'],
          properties: {
            name: { type: 'string', minLength: 2, example: 'Pikachu' },
            level: { type: 'integer', minimum: 1, maximum: 100, default: 1 },
            trainerId: { type: 'string', format: 'uuid', nullable: true },
          },
        },
        Pokemon: {
          type: 'object',
          required: ['id', 'name', 'type', 'hp', 'attack', 'defense', 'level'],
          properties: {
            id: {
              type: 'string',
              example: '25',
            },
            name: {
              type: 'string',
              example: 'Pikachu',
            },
            type: {
              type: 'string',
              example: 'ELECTRIC',
            },
            hp: {
              type: 'number',
              example: 35,
            },
            attack: {
              type: 'number',
              example: 55,
            },
            defense: {
              type: 'number',
              example: 40,
            },
            level: {
              type: 'integer',
              example: 10,
            },
            trainerId: { type: 'string', format: 'uuid', nullable: true },
            spriteUrl: { type: 'string', nullable: true },
            baseExperience: { type: 'integer', nullable: true, example: 112 },
            height: { type: 'integer', nullable: true, example: 4 },
            weight: { type: 'integer', nullable: true, example: 60 },
          },
        },
      },
    },
  },
  apis: [routeFiles],
});
