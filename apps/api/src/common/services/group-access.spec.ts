import { INestApplication } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { Test } from '@nestjs/testing'
import { PrismaService } from '../../prisma/prisma.service'

process.env.JWT_SECRET = 'test-secret'
import { AppModule } from '../../app.module'

// Recorre la API real (guard + resolvers) con la base simulada.
describe('acceso a los datos de un grupo', () => {
  const user = { id: 'u1', auth0Id: 'local|u1', email: 'a@b.co', name: 'Ana', role: 'USER' }
  const prisma = {
    user: { findUnique: jest.fn() },
    groupMember: { findFirst: jest.fn() },
    group: { findUnique: jest.fn() },
    exercise: { findUnique: jest.fn(), findMany: jest.fn() },
    exerciseCategory: { findUnique: jest.fn(), findMany: jest.fn() },
    performanceRecord: { findUnique: jest.fn(), findMany: jest.fn(), count: jest.fn() },
    dispute: { findMany: jest.fn() },
    invitation: { create: jest.fn() },
  }
  let app: INestApplication
  let url: string

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile()
    app = module.createNestApplication()
    app.useLogger(false)
    await app.listen(0, '127.0.0.1')
    url = `${await app.getUrl()}/graphql`
  }, 30000)

  afterAll(() => app.close())

  beforeEach(() => {
    jest.resetAllMocks()
    prisma.user.findUnique.mockResolvedValue(user)
    prisma.exercise.findUnique.mockResolvedValue({ id: 'e1', groupId: 'g1' })
    prisma.exerciseCategory.findUnique.mockResolvedValue({ id: 'c1', groupId: 'g1' })
    prisma.performanceRecord.findUnique.mockResolvedValue({ id: 'p1', groupId: 'g1' })
    prisma.exercise.findMany.mockResolvedValue([])
    prisma.performanceRecord.findMany.mockResolvedValue([])
    prisma.performanceRecord.count.mockResolvedValue(0)
  })

  async function run(query: string) {
    const token = new JwtService({ secret: 'test-secret' }).sign({ sub: user.auth0Id })
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ query }),
    })
    return (await response.json()) as any
  }

  it.each([
    ['group', '{ group(id: "g1") { id } }'],
    ['groupMembers', '{ groupMembers(groupId: "g1") { id } }'],
    ['exercises', '{ exercises(groupId: "g1") { id } }'],
    ['exercise', '{ exercise(id: "e1") { id } }'],
    ['exerciseCategories', '{ exerciseCategories(groupId: "g1") { id } }'],
    ['exerciseCategory', '{ exerciseCategory(id: "c1") { id } }'],
    ['ranking', '{ ranking(exerciseId: "e1") { totalCount } }'],
    ['top3Ranking', '{ top3Ranking(groupId: "g1") { exercise { id } } }'],
    ['disputes', '{ disputes(performanceId: "p1") { id } }'],
    ['groupDisputes', '{ groupDisputes(groupId: "g1") { id } }'],
    ['inviteToGroup', 'mutation { inviteToGroup(groupId: "g1", inviteeIdentifier: "a@b.co") { id } }'],
  ])('%s rechaza a quien no es miembro', async (_name, query) => {
    prisma.groupMember.findFirst.mockResolvedValue(null)
    const { errors } = await run(query)
    expect(errors[0].extensions.code).toBe('FORBIDDEN')
    expect(prisma.invitation.create).not.toHaveBeenCalled()
  })

  it('permite el acceso a un miembro activo', async () => {
    prisma.groupMember.findFirst.mockResolvedValue({ id: 'm1' })
    const result = await run('{ exercises(groupId: "g1") { id } ranking(exerciseId: "e1") { totalCount } }')
    expect(result).toEqual({ data: { exercises: [], ranking: { totalCount: 0 } } })
    expect(prisma.groupMember.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { groupId: 'g1', userId: 'u1', isActive: true } }),
    )
  })

  it('permite el acceso a SUPER_ADMIN sin ser miembro', async () => {
    prisma.user.findUnique.mockResolvedValue({ ...user, role: 'SUPER_ADMIN' })
    prisma.groupMember.findFirst.mockResolvedValue(null)
    const result = await run('{ exercises(groupId: "g1") { id } }')
    expect(result).toEqual({ data: { exercises: [] } })
  })
})
