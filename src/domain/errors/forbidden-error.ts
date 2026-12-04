import { AppError } from '../errors/app.error';

export class ForbiddenError extends AppError {
  constructor(message = 'Acesso não autorizado para este recurso') {
    super(message, 403);
  }
}
