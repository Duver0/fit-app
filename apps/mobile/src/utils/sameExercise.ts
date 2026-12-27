/** El mismo ejercicio en varios grupos: igual nombre (sin tildes ni mayúsculas) y unidad. */
export function exerciseKey(e: { name: string; unit: string }): string {
  const name = e.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().replace(/\s+/g, ' ').toLowerCase()
  return `${name}|${e.unit}`
}

/** Deja un renglón por ejercicio, con los nombres de todos sus grupos. */
export function mergeSameExercises<T extends { name: string; unit: string; group?: { name: string } | null }>(
  exercises: T[],
): Array<T & { groupNames: string[] }> {
  const byKey = new Map<string, T & { groupNames: string[] }>()
  for (const exercise of exercises) {
    const key = exerciseKey(exercise)
    const known = byKey.get(key)
    const names = exercise.group ? [exercise.group.name] : []
    if (!known) byKey.set(key, { ...exercise, groupNames: names })
    else known.groupNames.push(...names)
  }
  return [...byKey.values()]
}
