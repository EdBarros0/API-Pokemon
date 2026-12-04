import type { HelmetOptions } from 'helmet';
import { env } from '@infrastructure/config/env';

export const helmetOptions: HelmetOptions = {
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  frameguard: { action: 'deny' },
  noSniff: true,
  // CSP flexibilizada apenas o necessário para o Swagger UI funcionar.
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https:'],
      // Em http://localhost o upgrade para https quebraria os assets do Swagger.
      upgradeInsecureRequests: env.NODE_ENV === 'production' ? [] : null,
    },
  },
};
