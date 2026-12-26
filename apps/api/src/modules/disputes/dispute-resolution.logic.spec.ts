import { resolveExpiredDisputes } from './dispute-resolution.logic'

function setup(votes: Array<'REAL' | 'FAKE'>, members: number) {
  const prisma = {
    dispute: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'd1',
          performanceId: 'p1',
          performance: { groupId: 'g1' },
          votes: votes.map((vote) => ({ vote })),
        },
      ]),
      update: jest.fn(),
    },
    groupMember: { count: jest.fn().mockResolvedValue(members) },
    performanceRecord: { delete: jest.fn() },
    $transaction: jest.fn(),
  }
  return prisma
}

describe('resolveExpiredDisputes', () => {
  it('conserva la marca cuando los votos son REAL', async () => {
    const prisma = setup(['REAL', 'REAL', 'REAL'], 5)
    const result = await resolveExpiredDisputes(prisma as any)
    expect(result).toMatchObject({ approved: 0, rejected: 1 })
    expect(prisma.performanceRecord.delete).not.toHaveBeenCalled()
  })

  it('no suma los votos REAL a los FAKE para llegar al 51%', async () => {
    const prisma = setup(['FAKE', 'FAKE', 'REAL'], 5)
    const result = await resolveExpiredDisputes(prisma as any)
    expect(result).toMatchObject({ approved: 0, rejected: 1 })
  })

  it('elimina la marca cuando FAKE alcanza el 51% de los miembros activos', async () => {
    const prisma = setup(['FAKE', 'FAKE', 'FAKE'], 5)
    const result = await resolveExpiredDisputes(prisma as any)
    expect(result).toMatchObject({ approved: 1, rejected: 0 })
    expect(prisma.performanceRecord.delete).toHaveBeenCalledWith({ where: { id: 'p1' } })
    expect(prisma.groupMember.count).toHaveBeenCalledWith({
      where: { groupId: 'g1', isActive: true },
    })
  })
})
