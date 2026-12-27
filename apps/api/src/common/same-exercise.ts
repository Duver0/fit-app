import { ExerciseUnit, Prisma } from '@prisma/client'

/** Ignora mayúsculas, tildes y espacios de más. */
const normalize = (name: string) =>
  name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()

/**
 * El "mismo ejercicio" en otros grupos del usuario: igual nombre y unidad.
 * Cada grupo tiene el suyo, pero la marca de la persona es una sola.
 */
export async function findSameExercises(
  db: Prisma.TransactionClient,
  userId: string,
  exercise: { id: string; name: string; unit: ExerciseUnit },
) {
  const candidates = await db.exercise.findMany({
    where: {
      id: { not: exercise.id },
      unit: exercise.unit,
      group: { members: { some: { userId, isActive: true } } },
    },
    select: { id: true, name: true, groupId: true },
  })
  const wanted = normalize(exercise.name)
  return candidates.filter((c) => normalize(c.name) === wanted)
}
