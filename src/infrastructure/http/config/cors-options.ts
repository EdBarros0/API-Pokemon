import type { CorsOptions } from 'cors';
import { env } from '@infrastructure/config/env';

const allowedOrigins = [env.FRONTEND_URL];

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Sem Origin (curl, Swagger na mesma origem, apps mobile) ou presente na whitelist.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    // Origem desconhecida: a resposta sai sem cabeçalhos CORS e o navegador bloqueia.
    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};
