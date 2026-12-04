import { env } from '@infrastructure/config/env';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from '@main/config/swagger';
import { helmetOptions } from '@infrastructure/http/config/helmet-options';
import { corsOptions } from '@infrastructure/http/config/cors-options';
import { apiRateLimiter, authRateLimiter } from '@infrastructure/http/middlewares/rate-limiter';
import { sanitizeRequest } from '@infrastructure/http/middlewares/sanitize-request';
import { errorHandler } from '@infrastructure/http/middlewares/errorHandler';
import pinoHttp from 'pino-http';
import { logger } from '@infrastructure/observability/logger';
import { makeHealthRoutes } from '@infrastructure/http/routes/healthRoutes';
import { makePokemonRoutes } from '@infrastructure/http/routes/pokemonRoutes';
import { makeTrainerRoutes } from '@infrastructure/http/routes/trainerRoutes';
import { makePokeAPIRoutes } from '@infrastructure/http/routes/pokeAPIRoutes';
import { makeAuthRoutes } from '@infrastructure/http/routes/authRoutes';
import { makeMeRoutes } from '@infrastructure/http/routes/meRoutes';
import { makeTrainerTeamRoutes } from '@infrastructure/http/routes/trainerTeamRoutes';
import { makePokemonController } from '@main/factories/makePokemonController';
import { makeTrainerController } from '@main/factories/makeTrainerController';
import { makePokeAPIController } from '@main/factories/makePokeAPIController';
import { makeAuthController } from '@main/factories/makeAuthController';
import { makeTeamController } from '@main/factories/makeTeamController';
import { makeTrainerAccessController } from '@main/factories/makeTrainerAccessController';
import { ensureAuthenticated } from '@main/factories/makeAuthProviders';

const app = express();

// Atrás do proxy do Render, o IP real do cliente vem no X-Forwarded-For.
// Sem isso o rate limit trataria todos os usuários como um único IP.
if (env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

// 1-2. Cabeçalhos de segurança e política de origem
app.use(helmet(helmetOptions));
app.use(cors(corsOptions));

// Logs HTTP estruturados (método, status, responseTime), sem poluir com o /health
app.use(
  pinoHttp({
    logger,
    autoLogging: { ignore: (req) => req.url === '/health' },
  }),
);

// Healthcheck antes do rate limit: o Render consulta essa rota com frequência
app.use(makeHealthRoutes());

// 3. Limitador global de requisições
app.use('/api', apiRateLimiter);

// 4-5. Parsers com limite de tamanho e sanitização de entrada
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));
app.use(cookieParser());
app.use(sanitizeRequest);

// 6. Documentação interativa
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 7. Limitador estrito nas rotas de autenticação
app.use('/api/v1/auth/login', authRateLimiter);
app.use('/api/v1/auth/refresh-token', authRateLimiter);

// 8. Rotas
const pokemonController = makePokemonController();
const trainerController = makeTrainerController();
const pokeAPIController = makePokeAPIController();
const teamController = makeTeamController();

app.use('/api/v1/auth', makeAuthRoutes(makeAuthController(), ensureAuthenticated));
app.use('/api/v1/me', makeMeRoutes(teamController, ensureAuthenticated));
app.use('/api/v1/pokemons', makePokemonRoutes(pokemonController, ensureAuthenticated));
app.use(
  '/api/v1/trainers',
  makeTrainerTeamRoutes(teamController, makeTrainerAccessController(), ensureAuthenticated),
);
app.use('/api/v1/trainers', makeTrainerRoutes(trainerController, ensureAuthenticated));
app.use('/api/v1/pokeapi', makePokeAPIRoutes(pokeAPIController));

// 9. Tratamento global de erros (sempre o último middleware)
app.use(errorHandler);

export { app };
