/**
 * @openapi
 * /health:
 *   get:
 *     tags:
 *       - Observabilidade
 *     summary: Healthcheck profundo (API + conexão com o PostgreSQL)
 *     responses:
 *       200:
 *         description: API e banco de dados saudáveis
 *       503:
 *         description: Banco de dados indisponível
 */
import { Router, type Request, type Response } from 'express';
import { prisma } from '@infrastructure/database/prisma/client';

export function makeHealthRoutes(): Router {
  const router = Router();

  router.get('/health', async (_req: Request, res: Response) => {
    try {
      await prisma.$queryRaw`SELECT 1`;

      return res.status(200).json({
        status: 'healthy',
        uptime: process.uptime(),
        timestamp: new Date().toISOString(),
        database: 'connected',
      });
    } catch {
      return res.status(503).json({
        status: 'unhealthy',
        timestamp: new Date().toISOString(),
        database: 'disconnected',
      });
    }
  });

  return router;
}
