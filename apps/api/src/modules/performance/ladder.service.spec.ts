import { LadderService, ladderReps } from './ladder.service'

const exercise = { id: 'e1', name: 'Flexiones', unit: 'REPS', groupId: 'g1' }

const setup = (unit = 'REPS', same: any[] = []) => {
  const prisma = {
    exercise: {
      findUnique: jest.fn().mockResolvedValue({ ...exercise, unit }),
      findMany: jest.fn().mockResolvedValue(same),
    },
    groupMember: { findFirst: jest.fn().mockResolvedValue({ id: 'm1' }) },
    ladderMark: { upsert: jest.fn().mockImplementation(({ create }) => create) },
  }
  return { prisma, service: new LadderService(prisma as any) }
}

describe('LadderService', () => {
  it('suma los escalones desde 3', () => {
    expect(ladderReps(3)).toBe(3)
    expect(ladderReps(7)).toBe(25)
  })

  it('guarda el total de reps', async () => {
    const { service } = setup()
    expect(await service.upsert('u1', { exerciseId: 'e1', topStep: 7 })).toMatchObject({ value: 25, weight: null })
  })

  it('con peso guarda total × peso', async () => {
    const { service } = setup('REPS_AND_WEIGHT')
    expect(await service.upsert('u1', { exerciseId: 'e1', topStep: 5, weight: 10 })).toMatchObject({ value: 120 })
  })

  it('vale también en el mismo ejercicio de otros grupos', async () => {
    const { service, prisma } = setup('REPS', [{ id: 'e2', name: 'flexiones', groupId: 'g2' }])
    await service.upsert('u1', { exerciseId: 'e1', topStep: 4 })
    expect(prisma.ladderMark.upsert).toHaveBeenCalledTimes(2)
  })

  it('rechaza ejercicios que no son de repeticiones y quien no es del grupo', async () => {
    await expect(setup('SEC').service.upsert('u1', { exerciseId: 'e1', topStep: 4 })).rejects.toThrow()
    const { service, prisma } = setup()
    prisma.groupMember.findFirst.mockResolvedValue(null)
    await expect(service.upsert('u1', { exerciseId: 'e1', topStep: 4 })).rejects.toThrow()
  })
})
