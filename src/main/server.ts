import { env } from '@infrastructure/config/env';
import { app } from '@main/app';

app.listen(env.PORT, () => {
  console.warn(`🚀 [server]: Servidor rodando em http://localhost:${env.PORT}`);
  console.warn(`📖 [docs]: Swagger rodando em http://localhost:${env.PORT}/api/docs`);
});
