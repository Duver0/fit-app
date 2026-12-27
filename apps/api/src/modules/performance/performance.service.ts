import { Injectable, ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { ExerciseUnit } from '@prisma/client'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { findSameExercises } from '../../common/same-exercise'
import { PerformanceUpdatedEvent } from '../notifications/observers/events/performance-updated.event'

@Injectable()
export class PerformanceService {
  constructor(
    private prisma: PrismaService,
    private eventEmitter: EventEmitter2,
  ) {}

  async upsert(userId: string, input: { exerciseId: string; value?: number; reps?: number; weight?: number }) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: input.exerciseId },
    })
    if (!exercise) throw new NotFoundException('Exercise not found')

    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId: exercise.groupId, userId },
    })
    if (!membership) throw new ForbiddenException('You are not a member of this group')

    // Para ejercicios REPS_AND_WEIGHT: se requiere reps y weight, se calcula value = reps × weight (volumen)
    if (exercise.unit === ExerciseUnit.REPS_AND_WEIGHT) {
      if (input.reps == null || input.weight == null) {
        throw new BadRequestException('Para ejercicios de reps+peso, debes proporcionar reps y weight')
      }
      if (input.reps < 1) {
        throw new BadRequestException('Las repeticiones deben ser al menos 1')
      }
      if (input.weight <= 0) {
        throw new BadRequestException('El peso debe ser mayor a 0')
      }
      input.value = input.reps * input.weight
    } else {
      // Para ejercicios con unidad simple, se requiere value
      if (input.value == null) {
        throw new BadRequestException('Debes proporcionar un valor para este tipo de ejercicio')
      }
    }

    const existing = await this.prisma.performanceRecord.findUnique({
      where: { exerciseId_userId_groupId: { exerciseId: input.exerciseId, userId, groupId: exercise.groupId } },
    })

    // Construir los campos a actualizar/crear (sin incluir relaciones)
    const scalarFields: { value: number; reps?: number | null; weight?: number | null } = {
      value: input.value,
    }
    if (exercise.unit === ExerciseUnit.REPS_AND_WEIGHT) {
      scalarFields.reps = input.reps
      scalarFields.weight = input.weight
    }

    let record: any

    if (existing) {
      record = await this.prisma.performanceRecord.update({
        where: { id: existing.id },
        // Una marca nueva reemplaza a la anulada: sin esto quedaría oculta del ranking.
        data: { ...scalarFields, deletedAt: null, deletedByDisputeId: null, disputeResult: null },
      })
    } else {
      record = await this.prisma.performanceRecord.create({
        data: {
          exerciseId: input.exerciseId,
          userId,
          groupId: exercise.groupId,
          ...scalarFields,
        },
      })
    }

    // Emit event for push notifications
    this.eventEmitter.emit(
      'performance.updated',
      new PerformanceUpdatedEvent(
        userId,
        input.exerciseId,
        exercise.groupId,
        input.value,
        input.reps,
        input.weight,
      ),
    )

    await this.copyToSameExercises(userId, exercise, scalarFields)

    return record
  }

  /** Una marca se registra una vez y vale en todos los grupos donde esté el ejercicio. */
  private async copyToSameExercises(
    userId: string,
    exercise: { id: string; name: string; unit: ExerciseUnit },
    fields: { value: number; reps?: number | null; weight?: number | null },
  ) {
    for (const same of await findSameExercises(this.prisma, userId, exercise)) {
      const key = { exerciseId: same.id, userId, groupId: same.groupId }
      const current = await this.prisma.performanceRecord.findUnique({
        where: { exerciseId_userId_groupId: key },
        include: { disputes: { where: { status: 'OPEN' }, select: { id: true } } },
      })
      // No se toca una marca en disputa, ni se revive una anulada con el mismo valor.
      if (current?.disputes.length) continue
      if (current?.deletedAt && current.value === fields.value) continue
      const unchanged =
        current &&
        !current.deletedAt &&
        current.value === fields.value &&
        (fields.reps === undefined || (current.reps === fields.reps && current.weight === fields.weight))
      if (unchanged) continue

      await this.prisma.performanceRecord.upsert({
        where: { exerciseId_userId_groupId: key },
        update: { ...fields, deletedAt: null, deletedByDisputeId: null, disputeResult: null },
        create: { ...key, ...fields },
      })
      this.eventEmitter.emit(
        'performance.updated',
        new PerformanceUpdatedEvent(
          userId,
          same.id,
          same.groupId,
          fields.value,
          fields.reps ?? undefined,
          fields.weight ?? undefined,
        ),
      )
    }
  }

  async findByUserAndExercise(userId: string, exerciseId: string) {
    const exercise = await this.prisma.exercise.findUnique({ where: { id: exerciseId } })
    if (!exercise) return null
    return this.prisma.performanceRecord.findUnique({
      where: { exerciseId_userId_groupId: { exerciseId, userId, groupId: exercise.groupId } },
    })
  }
}
