import { CatchPokemonUseCase } from '@application/use-cases/CatchPokemonUseCase';
import { ListTeamUseCase } from '@application/use-cases/ListTeamUseCase';
import { ReleasePokemonUseCase } from '@application/use-cases/ReleasePokemonUseCase';
import { PrismaCaptureRepository } from '@infrastructure/database/prisma/prisma-capture-repository';
import { PrismaPokemonRepository } from '@infrastructure/database/prisma/prisma-pokemon-repository';
import { PrismaTrainerRepository } from '@infrastructure/database/prisma/prisma-trainer-repository';
import { TeamController } from '@infrastructure/http/controllers/TeamController';
import { makePokemonExternalGateway } from '@main/factories/makePokemonController';

export function makeTeamController(): TeamController {
  const captureRepository = new PrismaCaptureRepository();
  const trainerRepository = new PrismaTrainerRepository();

  return new TeamController(
    new CatchPokemonUseCase(
      captureRepository,
      new PrismaPokemonRepository(),
      trainerRepository,
      makePokemonExternalGateway(),
    ),
    new ListTeamUseCase(captureRepository, trainerRepository),
    new ReleasePokemonUseCase(captureRepository),
  );
}
