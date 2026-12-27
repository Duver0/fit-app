import { ExerciseImageService } from './exercise-image.service'
import { ExercisesService } from './exercises.service'
import { findCatalogImage } from './exercise-image-catalog'

const folder = (name: string) => findCatalogImage(name)?.split('/').slice(-2)[0]

describe('findCatalogImage', () => {
  it.each([
    ['Abdominales', 'Crunches'],
    ['Elevaciones laterales', 'Side_Lateral_Raise'],
    ['Extensión de tríceps', 'Triceps_Pushdown'],
    ['Extensión tríceps overhead', 'Cable_Rope_Overhead_Triceps_Extension'],
    ['Peso muerto rumano (mancuerna)', 'Stiff-Legged_Dumbbell_Deadlift'],
    ['Pec deck', 'Butterfly'],
    ['Pec deck inverso', 'Reverse_Machine_Flyes'],
    ['jalón de brazos rectos en polea', 'Straight-Arm_Pulldown'],
    ['PULL UPS', 'Pullups'],
  ])('%s → %s', (name, expected) => expect(folder(name)).toBe(expected))

  it('gana el alias más específico', () => {
    expect(folder('Curl')).toBe('Dumbbell_Bicep_Curl')
    expect(folder('Curl femoral')).toBe('Lying_Leg_Curls')
    expect(folder('Sentadillas')).toBe('Bodyweight_Squat')
    expect(folder('Sentadilla con peso')).toBe('Barbell_Squat')
  })

  it('no inventa: un nombre genérico con algo desconocido queda sin foto', () => {
    expect(findCatalogImage('Press zottman raro')).toBeNull()
    expect(findCatalogImage('Yoga')).toBeNull()
    expect(findCatalogImage('')).toBeNull()
  })
})

describe('ExerciseImageService', () => {
  const build = (findStablePhoto: jest.Mock) => new ExerciseImageService({ findStablePhoto } as any)

  it('no llama a los buscadores si el catálogo lo tiene', async () => {
    const search = jest.fn()
    expect(await build(search).findFor('Plancha')).toContain('/Plank/')
    expect(search).not.toHaveBeenCalled()
  })

  it('usa una foto de stock para lo desconocido', async () => {
    expect(await build(jest.fn().mockResolvedValue('https://x/y.jpg')).findFor('Yoga')).toBe('https://x/y.jpg')
  })

  it('devuelve null si el buscador falla o tarda demasiado', async () => {
    expect(await build(jest.fn().mockRejectedValue(new Error('caído'))).findFor('Yoga')).toBeNull()
    jest.useFakeTimers()
    const slow = build(jest.fn(() => new Promise(() => {})) as any).findFor('Yoga')
    jest.advanceTimersByTime(3000)
    expect(await slow).toBeNull()
    jest.useRealTimers()
  })
})

describe('crear ejercicio', () => {
  const setup = () => {
    const create = jest.fn().mockResolvedValue({ name: 'Remo', unit: 'KG' })
    const prisma = { groupMember: { findFirst: jest.fn().mockResolvedValue({}) }, exercise: { create, findMany: jest.fn().mockResolvedValue([]) } }
    const findFor = jest.fn().mockResolvedValue('https://cdn/auto.jpg')
    return { create, findFor, service: new ExercisesService(prisma as any, { findFor } as any) }
  }

  it('guarda la imagen de referencia', async () => {
    const { service, create } = setup()
    await service.create('u1', { groupId: 'g1', name: 'Remo' })
    expect(create.mock.calls[0][0].data.imageUrl).toBe('https://cdn/auto.jpg')
  })

  it('respeta la imagen elegida por la persona', async () => {
    const { service, create, findFor } = setup()
    await service.create('u1', { groupId: 'g1', name: 'Remo', imageUrl: 'https://mia.jpg' })
    expect(create.mock.calls[0][0].data.imageUrl).toBe('https://mia.jpg')
    expect(findFor).not.toHaveBeenCalled()
  })
})
