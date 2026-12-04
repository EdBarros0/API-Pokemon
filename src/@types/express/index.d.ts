import type { TrainerRole } from '@domain/entities/TrainerAccount';

// Dados do treinador autenticado, preenchidos pelo middleware ensureAuthenticated.
declare global {
  namespace Express {
    interface Request {
      trainer?: {
        id: string;
        role: TrainerRole;
        accessToken: string;
      };
    }
  }
}

export {};
