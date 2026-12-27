/**
 * Muñeco articulado para dibujar ejercicios. Se ve la zona `VIEW` y la
 * colchoneta está en y = 168. Los ángulos van en grados: 0 = derecha, 90 = arriba.
 */
export type Point = readonly [number, number]

/** Una extremidad se puede indicar de tres formas. */
export type Limb =
  /** Ángulo de cada tramo: brazo y antebrazo, o muslo y pantorrilla. */
  | { a: readonly [number, number] }
  /** Dónde se apoya mano o pie; el codo o la rodilla se calcula solo. */
  | { to: Point; bend: 1 | -1 }
  /** Puntos exactos (codo y mano, o rodilla y pie), para escorzos. */
  | { j: readonly [Point, Point] }

export interface Pose {
  hip: Point
  /** Ángulo de la cadera a los hombros. */
  torso: number
  /** Ángulo del cuello; por defecto sigue al torso. */
  head?: number
  /** 1 = extremidad cercana (en primer plano), 2 = la del otro lado. */
  arm1: Limb
  arm2: Limb
  leg1: Limb
  leg2: Limb
  /** Milisegundos que se mantiene la postura antes de pasar a la siguiente. */
  hold?: number
}

export interface Illustration {
  frames: readonly Pose[]
  /** Desde arriba: la colchoneta se ve entera y el cuerpo tiene anchura. */
  view?: 'lado' | 'arriba'
  /** Media anchura de hombros y cadera (0 = visto de perfil). */
  width?: number
  /** Milisegundos de transición entre posturas. */
  speed?: number
  /** Lado que se ve trabajando; el otro se muestra reflejado. */
  side?: 'izquierdo' | 'derecho'
}

export interface Bone {
  from: Point
  to: Point
  thickness: number
  part: 'torso' | 'near' | 'far'
}

/** Parte del dibujo que se muestra (proporción 3:2, como las fotos). */
export const VIEW = { x: 24, y: 18, width: 264, height: 176 }
export const HEAD_RADIUS = 11
const TORSO = 56
const NECK = 21
const ARM = 28
const LEG = 42
const FOOT = 11

const rad = (degrees: number) => (degrees * Math.PI) / 180
const move = ([x, y]: Point, angle: number, distance: number): Point => [
  x + Math.cos(rad(angle)) * distance,
  y - Math.sin(rad(angle)) * distance,
]
const angleBetween = (a: Point, b: Point) => (Math.atan2(a[1] - b[1], b[0] - a[0]) * 180) / Math.PI
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixPoint = (a: Point, b: Point, t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
/** Interpola ángulos por el camino más corto. */
const mixAngle = (a: number, b: number, t: number) => a + ((((b - a) % 360) + 540) % 360 - 180) * t

function solveLimb(root: Point, limb: Limb, length: number): [Point, Point] {
  if ('j' in limb) return [limb.j[0], limb.j[1]]
  if ('a' in limb) {
    const middle = move(root, limb.a[0], length)
    return [middle, move(middle, limb.a[1], length)]
  }
  const distance = Math.min(Math.hypot(limb.to[0] - root[0], limb.to[1] - root[1]), length * 2 - 0.01)
  const direction = angleBetween(root, limb.to)
  const spread = (Math.acos(distance / (length * 2)) * 180) / Math.PI
  return [move(root, direction + spread * limb.bend, length), move(root, direction, distance)]
}

interface Joints {
  head: Point
  shoulder1: Point
  shoulder2: Point
  hip1: Point
  hip2: Point
  hip: Point
  shoulder: Point
}

function joints(pose: Pose, width: number): Joints {
  const shoulder = move(pose.hip, pose.torso, TORSO)
  const across = pose.torso + 90
  return {
    hip: pose.hip,
    shoulder,
    head: move(shoulder, pose.head ?? pose.torso, NECK),
    shoulder1: move(shoulder, across, width),
    shoulder2: move(shoulder, across, -width),
    hip1: move(pose.hip, across, width * 0.65),
    hip2: move(pose.hip, across, -width * 0.65),
  }
}

function mixLimb(a: Limb, b: Limb, rootA: Point, rootB: Point, length: number, t: number): Limb {
  if ('to' in a && 'to' in b && a.bend === b.bend) return { to: mixPoint(a.to, b.to, t), bend: a.bend }
  if ('j' in a || 'j' in b) {
    const [midA, endA] = solveLimb(rootA, a, length)
    const [midB, endB] = solveLimb(rootB, b, length)
    return { j: [mixPoint(midA, midB, t), mixPoint(endA, endB, t)] }
  }
  const angles = (root: Point, limb: Limb) => {
    if ('a' in limb) return limb.a
    const [middle, end] = solveLimb(root, limb, length)
    return [angleBetween(root, middle), angleBetween(middle, end)] as const
  }
  const [a1, a2] = angles(rootA, a)
  const [b1, b2] = angles(rootB, b)
  return { a: [mixAngle(a1, b1, t), mixAngle(a2, b2, t)] }
}

/** Postura intermedia entre dos, con `t` de 0 a 1. */
export function mixPose(a: Pose, b: Pose, t: number, width = 0): Pose {
  if (t <= 0) return a
  if (t >= 1) return b
  const from = joints(a, width)
  const to = joints(b, width)
  return {
    hip: mixPoint(a.hip, b.hip, t),
    torso: mixAngle(a.torso, b.torso, t),
    head: mixAngle(a.head ?? a.torso, b.head ?? b.torso, t),
    arm1: mixLimb(a.arm1, b.arm1, from.shoulder1, to.shoulder1, ARM, t),
    arm2: mixLimb(a.arm2, b.arm2, from.shoulder2, to.shoulder2, ARM, t),
    leg1: mixLimb(a.leg1, b.leg1, from.hip1, to.hip1, LEG, t),
    leg2: mixLimb(a.leg2, b.leg2, from.hip2, to.hip2, LEG, t),
  }
}

/** Huesos en orden de pintado (del fondo al frente) y centro de la cabeza. */
export function drawPose(pose: Pose, width = 0): { bones: Bone[]; head: Point } {
  const p = joints(pose, width)
  const limb = (root: Point, spec: Limb, length: number, thickness: number, part: 'near' | 'far'): Bone[] => {
    const [middle, end] = solveLimb(root, spec, length)
    return [
      { from: root, to: middle, thickness, part },
      { from: middle, to: end, thickness: thickness - 2, part },
    ]
  }
  // De perfil, el pie indica hacia dónde mira el cuerpo.
  const leg = (root: Point, spec: Limb, part: 'near' | 'far'): Bone[] => {
    const bones = limb(root, spec, LEG, 13, part)
    if (width > 0) return bones
    const ankle = bones[1].to
    const toes = move(ankle, angleBetween(bones[1].from, ankle) + 90, FOOT)
    return [...bones, { from: ankle, to: toes, thickness: 8, part }]
  }
  return {
    head: p.head,
    bones: [
      ...limb(p.shoulder2, pose.arm2, ARM, 9, 'far'),
      ...leg(p.hip2, pose.leg2, 'far'),
      { from: p.hip, to: p.shoulder, thickness: 18 + width, part: 'torso' },
      ...leg(p.hip1, pose.leg1, 'near'),
      ...limb(p.shoulder1, pose.arm1, ARM, 9, 'near'),
    ],
  }
}

/** Momento de la animación: entre qué posturas está y cuánto ha avanzado. */
export function poseAt(illustration: Illustration, elapsed: number): Pose {
  const { frames, width = 0, speed = 700 } = illustration
  if (frames.length === 1) return frames[0]
  const total = frames.reduce((sum, frame) => sum + (frame.hold ?? 300) + speed, 0)
  let rest = elapsed % total
  for (let i = 0; i < frames.length; i++) {
    const hold = frames[i].hold ?? 300
    if (rest < hold) return frames[i]
    rest -= hold
    if (rest < speed) {
      const t = rest / speed
      const eased = t * t * (3 - 2 * t)
      return mixPose(frames[i], frames[(i + 1) % frames.length], eased, width)
    }
    rest -= speed
  }
  return frames[0]
}
