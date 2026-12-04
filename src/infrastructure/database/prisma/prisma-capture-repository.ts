import type { Capture, CaptureWithPokemon } from '@domain/entities/Capture';
import type {
  CreateCaptureData,
  ICaptureRepository,
} from '@domain/repositories/ICaptureRepository';
import { prisma } from './client';

export class PrismaCaptureRepository implements ICaptureRepository {
  countByTrainer(trainerId: string): Promise<number> {
    return prisma.capture.count({ where: { trainerId } });
  }

  listByTrainer(trainerId: string): Promise<CaptureWithPokemon[]> {
    return prisma.capture.findMany({
      where: { trainerId },
      include: { pokemon: true },
      orderBy: { capturedAt: 'asc' },
    });
  }

  findById(id: string): Promise<Capture | null> {
    return prisma.capture.findUnique({ where: { id } });
  }

  create(data: CreateCaptureData): Promise<CaptureWithPokemon> {
    return prisma.capture.create({ data, include: { pokemon: true } });
  }

  async delete(id: string): Promise<void> {
    await prisma.capture.delete({ where: { id } });
  }
}
