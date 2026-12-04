import type { Request, Response } from 'express';
import type { CatchPokemonUseCase } from '@application/use-cases/CatchPokemonUseCase';
import type { ListTeamUseCase } from '@application/use-cases/ListTeamUseCase';
import type { ReleasePokemonUseCase } from '@application/use-cases/ReleasePokemonUseCase';
import type { CatchPokemonInput } from '@infrastructure/http/schemas/team-schemas';

type AuthenticatedTrainer = NonNullable<Request['trainer']>;

export class TeamController {
  constructor(
    private readonly catchPokemonUseCase: CatchPokemonUseCase,
    private readonly listTeamUseCase: ListTeamUseCase,
    private readonly releasePokemonUseCase: ReleasePokemonUseCase,
  ) {}

  // POST /api/v1/me/team/catch — o treinador vem do token JWT, nunca do body.
  catchForMe = async (req: Request, res: Response): Promise<Response> => {
    const trainer = req.trainer as AuthenticatedTrainer;
    return this.catchFor(trainer.id, req, res);
  };

  // POST /api/v1/trainers/:trainerId/captures (rota da Entrega 2).
  catchForTrainer = async (
    req: Request<{ trainerId: string }>,
    res: Response,
  ): Promise<Response> => {
    return this.catchFor(req.params.trainerId, req as Request, res);
  };

  listMyTeam = async (req: Request, res: Response): Promise<Response> => {
    const trainer = req.trainer as AuthenticatedTrainer;
    const team = await this.listTeamUseCase.execute(trainer.id);
    return res.status(200).json(team);
  };

  listTrainerTeam = async (
    req: Request<{ trainerId: string }>,
    res: Response,
  ): Promise<Response> => {
    const team = await this.listTeamUseCase.execute(req.params.trainerId);
    return res.status(200).json(team);
  };

  release = async (req: Request<{ captureId: string }>, res: Response): Promise<Response> => {
    const trainer = req.trainer as AuthenticatedTrainer;

    await this.releasePokemonUseCase.execute({
      captureId: req.params.captureId,
      currentTrainerId: trainer.id,
      currentTrainerRole: trainer.role,
    });

    return res.status(204).send();
  };

  private async catchFor(trainerId: string, req: Request, res: Response): Promise<Response> {
    const body = req.body as CatchPokemonInput;
    const capture = await this.catchPokemonUseCase.execute({
      trainerId,
      pokemonName: body.name,
      nickname: body.nickname,
      level: body.level,
    });

    return res.status(201).json({
      message: 'Pokémon capturado com sucesso.',
      data: capture,
    });
  }
}
