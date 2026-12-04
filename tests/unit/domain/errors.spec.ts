import { AppError } from '@domain/errors/app.error';
import { ConflictError } from '@domain/errors/conflict-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import { NotFoundError } from '@domain/errors/not-found-error';
import { UnauthorizedError } from '@domain/errors/unauthorized-error';

describe('Erros de domínio', () => {
  it('AppError usa 400 como status padrão e guarda detalhes', () => {
    const error = new AppError('Falhou', undefined, [{ field: 'x' }]);
    expect(error.statusCode).toBe(400);
    expect(error.details).toEqual([{ field: 'x' }]);
  });

  it('NotFoundError monta a mensagem a partir da entidade', () => {
    expect(new NotFoundError('Treinador').message).toBe('Treinador não encontrado(a)');
    expect(new NotFoundError('Pokémon não encontrado na PokéAPI').message).toBe(
      'Pokémon não encontrado na PokéAPI',
    );
    expect(new NotFoundError('Treinador').statusCode).toBe(404);
  });

  it('ConflictError, UnauthorizedError e ForbiddenError têm os status HTTP corretos', () => {
    expect(new ConflictError('Duplicado').statusCode).toBe(409);
    expect(new UnauthorizedError().statusCode).toBe(401);
    expect(new UnauthorizedError().message).toBe('Não autorizado');
    expect(new ForbiddenError().statusCode).toBe(403);
    expect(new ForbiddenError('Proibido').message).toBe('Proibido');
  });
});
