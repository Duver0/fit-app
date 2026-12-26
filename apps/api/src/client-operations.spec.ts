import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'
import { GraphQLSchemaHost } from '@nestjs/graphql'
import { Test } from '@nestjs/testing'
import { GraphQLSchema, parse, validate } from 'graphql'
import { PrismaService } from './prisma/prisma.service'

process.env.JWT_SECRET = 'test-secret'
import { AppModule } from './app.module'

// Las operaciones de la app se escriben a mano. Esta prueba detecta las que la
// API rechazaría por no coincidir con su esquema.
describe('operaciones GraphQL de la app', () => {
  const folder = join(__dirname, '../../mobile/src/graphql')
  const operations = readdirSync(folder).flatMap((file) => {
    const source = readFileSync(join(folder, file), 'utf8')
    return [...source.matchAll(/gql`([\s\S]*?)`/g)].map(([, document]) => ({
      name: /(?:query|mutation)\s+(\w+)/.exec(document)?.[1] ?? file,
      document,
    }))
  })
  let schema: GraphQLSchema

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .compile()
    const app = module.createNestApplication()
    app.useLogger(false)
    await app.init()
    schema = app.get(GraphQLSchemaHost).schema
    await app.close()
  }, 30000)

  it.each(operations)('$name es válida', ({ document }) => {
    expect(validate(schema, parse(document)).map((e) => e.message)).toEqual([])
  })
})
