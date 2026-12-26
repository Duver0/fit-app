import { ForbiddenException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'

interface Requester {
  id: string
  role: string
}

/**
 * Comprueba que quien consulta pertenece al grupo dueño de los datos.
 * SUPER_ADMIN puede ver cualquier grupo.
 *
 * Si el recurso no existe no se lanza nada: el servicio que lo consulta ya
 * responde a ese caso (lista vacía o "no encontrado").
 */
@Injectable()
export class GroupAccessService {
  constructor(private prisma: PrismaService) {}

  async assertGroup(user: Requester, groupId: string) {
    if (user.role === 'SUPER_ADMIN') return
    const membership = await this.prisma.groupMember.findFirst({
      where: { groupId, userId: user.id, isActive: true },
      select: { id: true },
    })
    if (!membership) throw new ForbiddenException('No perteneces a este grupo')
  }

  async assertExercise(user: Requester, exerciseId: string) {
    const exercise = await this.prisma.exercise.findUnique({
      where: { id: exerciseId },
      select: { groupId: true },
    })
    if (exercise) await this.assertGroup(user, exercise.groupId)
  }

  async assertCategory(user: Requester, categoryId: string) {
    const category = await this.prisma.exerciseCategory.findUnique({
      where: { id: categoryId },
      select: { groupId: true },
    })
    if (category) await this.assertGroup(user, category.groupId)
  }

  async assertPerformance(user: Requester, performanceId: string) {
    const record = await this.prisma.performanceRecord.findUnique({
      where: { id: performanceId },
      select: { groupId: true },
    })
    if (record) await this.assertGroup(user, record.groupId)
  }
}
