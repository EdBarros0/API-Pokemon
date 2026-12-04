import { env } from '@infrastructure/config/env';
import { app } from '@main/app';
import { prisma } from '@infrastructure/database/prisma/client';
import { logger } from '@infrastructure/observability/logger';

const server = app.listen(env.PORT, () => {
  logger.info(`🚀 PokéManager API rodando em modo [${env.NODE_ENV}] na porta ${env.PORT}`);
  logger.info(`📖 Swagger disponível em /api/docs`);
});

// Graceful shutdown: ao receber SIGTERM (deploy/restart do container) ou SIGINT (Ctrl+C),
// para de aceitar conexões, conclui as requisições em andamento e fecha o pool do Prisma.
async function gracefulShutdown(signal: string): Promise<void> {
  logger.warn(`⚠️ Sinal ${signal} recebido. Encerrando servidor HTTP e conexões...`);

  const forceExit = setTimeout(() => {
    logger.error('❌ Tempo limite de encerramento excedido. Forçando saída.');
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  server.close(async () => {
    await prisma.$disconnect();
    logger.info('✅ Conexões encerradas com segurança. Processo finalizado.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
