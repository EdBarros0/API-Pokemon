import type { ITrainerAccountRepository } from '@domain/repositories/ITrainerAccountRepository';
import { NotFoundError } from '@domain/errors/not-found-error';
import { ForbiddenError } from '@domain/errors/forbidden-error';
import type { UpdateTrainerRoleDTO } from '@application/dtos/UpdateTrainerRoleDTO';
import type { TrainerProfileDTO } from '@application/dtos/TrainerProfileDTO';
import { toTrainerProfile } from '@application/mappers/trainer-profile-mapper';

export class UpdateTrainerRoleUseCase {
  constructor(private readonly trainerAccountRepository: ITrainerAccountRepository) {}

  async execute(input: UpdateTrainerRoleDTO): Promise<TrainerProfileDTO> {
    const account = await this.trainerAccountRepository.findById(input.targetTrainerId);

    if (!account) {
      throw new NotFoundError('Treinador');
    }

    // GYM_LEADER pode promover treinadores, mas só um ADMIN concede ou retira o papel ADMIN.
    const touchesAdmin = input.newRole === 'ADMIN' || account.isAdmin();
    if (touchesAdmin && input.currentTrainerRole !== 'ADMIN') {
      throw new ForbiddenError('Apenas administradores podem conceder ou remover o papel ADMIN');
    }

    account.changeRole(input.newRole);
    await this.trainerAccountRepository.updateRole(account.id, account.role);

    return toTrainerProfile(account);
  }
}
