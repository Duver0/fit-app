import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common'
import { PrismaService } from '../../prisma/prisma.service'
import { personalGroupId } from '../../common/personal-group'

@Injectable()
export class GroupsService {
  constructor(
    private prisma: PrismaService,
  ) {}

  async findByUser(userId: string) {
    const memberships = await this.prisma.groupMember.findMany({
      where: { userId, group: { isPersonal: false } },
      include: {
        group: {
          include: {
            owner: true,
            members: { include: { user: true } },
            _count: { select: { members: true } },
          },
        },
      },
    })
    return memberships.map(m => ({
      ...m.group,
      memberCount: m.group._count.members,
    }))
  }

  async findById(id: string) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        owner: true,
        members: { include: { user: true } },
        exercises: { include: { creator: true, category: true } },
        categories: { include: { exercises: { include: { creator: true } } }, orderBy: { name: 'asc' } },
        _count: { select: { members: true } },
      },
    })
    if (!group) throw new NotFoundException('Group not found')
    return { ...group, memberCount: group._count.members }
  }

  async create(userId: string, data: { name: string; description?: string; avatarUrl?: string }) {
    // Asignar avatar aleatorio de DiceBear (identicon) si no se especifica uno
    const avatarUrl = data.avatarUrl || `https://api.dicebear.com/10.x/identicon/png?seed=${encodeURIComponent(data.name)}&size=200`

    const group = await this.prisma.group.create({
      data: {
        ...data,
        avatarUrl,
        ownerId: userId,
        members: { create: { userId, role: 'OWNER' } },
      },
      include: { _count: { select: { members: true } } },
    })
    return { ...group, memberCount: group._count.members }
  }

  async update(id: string, userId: string, data: { name?: string; description?: string; avatarUrl?: string }) {
    const group = await this.prisma.group.findUnique({ where: { id } })
    if (!group) throw new NotFoundException()
    if (group.ownerId !== userId) throw new ForbiddenException('Only the owner can update the group')
    return this.prisma.group.update({ where: { id }, data })
  }

  async delete(id: string, userId: string) {
    const group = await this.prisma.group.findUnique({ where: { id } })
    if (!group) throw new NotFoundException()
    if (group.ownerId !== userId) throw new ForbiddenException()
    await this.prisma.group.delete({ where: { id } })
    return true
  }

  async removeMember(groupId: string, memberId: string, actorId: string) {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } })
    if (!group || group.ownerId !== actorId) throw new ForbiddenException()
    await this.removeFromGroup(groupId, memberId)

    return true
  }

  /**
   * Saca a alguien del grupo sin romper su rutina: los ejercicios del grupo que
   * tenía en ella pasan a ser propios (sin grupo), con su marca.
   */
  private async removeFromGroup(groupId: string, userId: string) {
    await this.prisma.$transaction(
      async (tx) => {
        const items = await tx.routineExercise.findMany({
          where: { day: { userId }, exercise: { groupId } },
          include: { exercise: true },
        })
        if (items.length > 0) {
          const ownGroupId = await personalGroupId(tx, userId)
          for (const { id, dayId, exercise } of items) {
            const { name, unit, imageUrl } = exercise
            const own = await tx.exercise.upsert({
              where: { groupId_name_unit: { groupId: ownGroupId, name, unit } },
              update: {},
              create: { groupId: ownGroupId, name, unit, imageUrl, createdBy: userId },
            })
            const mark = await tx.performanceRecord.findUnique({
              where: { exerciseId_userId_groupId: { exerciseId: exercise.id, userId, groupId } },
            })
            const valid = mark && !mark.deletedAt ? mark : null
            await tx.performanceRecord.upsert({
              where: {
                exerciseId_userId_groupId: { exerciseId: own.id, userId, groupId: ownGroupId },
              },
              update: {},
              create: {
                exerciseId: own.id,
                userId,
                groupId: ownGroupId,
                value: valid?.value ?? 0,
                reps: valid?.reps,
                weight: valid?.weight,
                recordedAt: valid?.recordedAt,
              },
            })
            const ladder = await tx.ladderMark.findUnique({
              where: { exerciseId_userId: { exerciseId: exercise.id, userId } },
            })
            if (ladder) {
              const { topStep, weight, value, recordedAt } = ladder
              await tx.ladderMark.upsert({
                where: { exerciseId_userId: { exerciseId: own.id, userId } },
                update: {},
                create: { exerciseId: own.id, userId, topStep, weight, value, recordedAt },
              })
            }
            const repeated = await tx.routineExercise.findUnique({
              where: { dayId_exerciseId: { dayId, exerciseId: own.id } },
            })
            if (repeated) await tx.routineExercise.delete({ where: { id } })
            else await tx.routineExercise.update({ where: { id }, data: { exerciseId: own.id } })
          }
        }
        await tx.groupMember.deleteMany({ where: { groupId, userId } })
      },
      { timeout: 20000 },
    )
  }

  async adminUpdate(id: string, data: { name?: string; description?: string }) {
    const group = await this.prisma.group.update({
      where: { id },
      data,
      include: {
        owner: true,
        members: { include: { user: true } },
        _count: { select: { members: true } },
      },
    })
    return { ...group, memberCount: group._count.members }
  }

  async adminDelete(id: string) {
    await this.prisma.group.delete({ where: { id } })
    return true
  }

  async leaveGroup(groupId: string, userId: string) {
    const group = await this.prisma.group.findUnique({ where: { id: groupId } })
    if (!group) throw new NotFoundException()
    if (group.ownerId === userId) throw new ForbiddenException('Owner cannot leave the group. Transfer ownership or delete the group first.')
    await this.removeFromGroup(groupId, userId)

    return true
  }

  async adminFindAll(page = 1, limit = 20) {
    const skip = (page - 1) * limit
    const [items, totalCount] = await Promise.all([
      this.prisma.group.findMany({ where: { isPersonal: false }, skip, take: limit, include: { _count: { select: { members: true } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.group.count({ where: { isPersonal: false } }),
    ])
    return {
      items: items.map(g => ({ ...g, memberCount: g._count.members })),
      totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
    }
  }
}
