import { Prisma } from '@prisma/client'

/** El grupo oculto del usuario; se crea la primera vez que lo necesita. */
export async function personalGroupId(db: Prisma.TransactionClient, userId: string) {
  const existing = await db.group.findFirst({
    where: { ownerId: userId, isPersonal: true },
    select: { id: true },
  })
  if (existing) return existing.id
  const group = await db.group.create({
    data: {
      name: 'Mis ejercicios',
      ownerId: userId,
      isPersonal: true,
      members: { create: { userId, role: 'OWNER' } },
    },
    select: { id: true },
  })
  return group.id
}
