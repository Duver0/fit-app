import { Injectable, BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common'
import { ExerciseUnit } from '@prisma/client'
import { PrismaService } from '../../prisma/prisma.service'
import { findSameExercises } from '../../common/same-exercise'

export const FIRST_STEP = 3

/** Reps totales de una escalera: 3 + 4 + … + último escalón. */
export const ladderReps = (topStep: number) => (topStep * (topStep + 1) - FIRST_STEP * (FIRST_STEP - 1)) / 2

@Injectable()
export class LadderService {
  constructor(private prisma: PrismaService) {}

  async upsert(userId: string, input: { exerciseId: string; topStep: number; weight?: number }) {
    const exercise = await this.prisma.exercise.findUnique({ where: { id: input.exerciseId } })
    if (!exercise) throw new NotFoundException('Exercise not found')

    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId: exercise.groupId, userId },
    })
    if (!membership) throw new ForbiddenException('You are not a member of this group')

    const withWeight = exercise.unit === ExerciseUnit.REPS_AND_WEIGHT
    if (!withWeight && exercise.unit !== ExerciseUnit.REPS) {
      throw new BadRequestException('La escalera solo aplica a ejercicios de repeticiones')
    }
    if (withWeight && !(input.weight! > 0)) throw new BadRequestException('El peso debe ser mayor a 0')

    const weight = withWeight ? input.weight! : null
    const fields = { topStep: input.topStep, weight, value: ladderReps(input.topStep) * (weight ?? 1) }
    const save = (exerciseId: string) =>
      this.prisma.ladderMark.upsert({
        where: { exerciseId_userId: { exerciseId, userId } },
        update: fields,
        create: { exerciseId, userId, ...fields },
        include: { user: true },
      })

    const record = await save(exercise.id)
    // Igual que las marcas normales: vale en todos los grupos con el mismo ejercicio.
    for (const same of await findSameExercises(this.prisma, userId, exercise)) await save(same.id)
    return record
  }

  async ranking(exerciseId: string) {
    return this.prisma.ladderMark.findMany({
      where: { exerciseId },
      orderBy: { value: 'desc' },
      include: { user: true },
    })
  }
}
