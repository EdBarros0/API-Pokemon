import type { Request, Response } from 'express';
import type { UpdateTrainerRoleUseCase } from '@application/use-cases/UpdateTrainerRoleUseCase';
import type { UpdateTrainerRoleInput } from '@infrastructure/http/schemas/team-schemas';

export class TrainerAccessController {
  constructor(private readonly updateTrainerRoleUseCase: UpdateTrainerRoleUseCase) {}

  updateRole = async (req: Request<{ id: string }>, res: Response): Promise<Response> => {
    const trainer = req.trainer as NonNullable<Request['trainer']>;
    const { role } = req.body as UpdateTrainerRoleInput;

    const updated = await this.updateTrainerRoleUseCase.execute({
      targetTrainerId: req.params.id,
      newRole: role,
      currentTrainerRole: trainer.role,
    });

    return res.status(200).json({
      message: 'Papel do treinador atualizado com sucesso.',
      data: updated,
    });
  };
}
