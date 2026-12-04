import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { TrainerRole } from '@domain/entities/TrainerAccount';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';

export function ensureRole(roles: TrainerRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.trainer) {
      throw new UnauthorizedError('Treinador não autenticado');
    }

    if (!roles.includes(req.trainer.role)) {
      throw new ForbiddenError();
    }

    next();
  };
}

// Permite o acesso ao próprio recurso (ex.: /trainers/:id) ou a papéis privilegiados.
export function ensureSelfOrRole(paramName: string, roles: TrainerRole[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.trainer) {
      throw new UnauthorizedError('Treinador não autenticado');
    }

    const isSelf = req.params[paramName] === req.trainer.id;
    if (!isSelf && !roles.includes(req.trainer.role)) {
      throw new ForbiddenError('Você só pode alterar os dados do seu próprio treinador');
    }

    next();
  };
}
