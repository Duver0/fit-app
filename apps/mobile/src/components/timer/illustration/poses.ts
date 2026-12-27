import type { Illustration, Limb, Point, Pose } from './figure'

/**
 * Dibujos de los ejercicios sin foto, por id de `coreExercises`.
 * Boca arriba la cabeza queda a la izquierda; boca abajo, a la derecha.
 */

// ---- Piezas que se repiten ------------------------------------------------
const a = (first: number, second = first): Limb => ({ a: [first, second] })
const to = (x: number, y: number, bend: 1 | -1 = 1): Limb => ({ to: [x, y], bend })
const j = (middle: Point, end: Point): Limb => ({ j: [middle, end] })
const both = (arm: Limb, leg: Limb) => ({ arm1: arm, arm2: arm, leg1: leg, leg2: leg })

const FLOOR: Point = [150, 157]
const FEET_DOWN = to(212, 163, 1)
const TABLE = a(90, 0)
const ARMS_DOWN = a(-6, 0)

/** Boca arriba con los hombros a la altura que marque `torso` (180 = tumbado). */
const supine = (torso: number, arm: Limb, leg: Limb, extra: Partial<Pose> = {}): Pose => ({
  hip: FLOOR,
  torso,
  ...both(arm, leg),
  ...extra,
})

/** Manos detrás de la cabeza para un torso dado. */
const handsOnHead = (torso: number): Limb => {
  const r = (torso * Math.PI) / 180
  return to(FLOOR[0] + Math.cos(r) * 78, FLOOR[1] - Math.sin(r) * 78 + 2, -1)
}

const HIGH: Pose = { hip: [160, 131], torso: 20, head: 12, ...both(a(-88), a(200)) }
/** Rodilla al pecho desde plancha alta: con puntos fijos, el pie se desliza sin hundirse. */
const KNEE_FORWARD = j([199, 147], [159, 158])
const LOW: Pose = {
  hip: [158, 146],
  torso: 9,
  head: 4,
  ...both(j([213, 164], [240, 165]), a(189)),
}
/** Entre la plancha alta y la baja. */
const HALFWAY: Pose = { ...HIGH, hip: [159, 137], torso: 14, ...both(a(-88), a(195)) }
const FOURS: Pose = { hip: [148, 122], torso: 10, head: 5, ...both(a(-89), a(-90, 172)) }
const PRONE: Pose = { hip: [148, 157], torso: 4, head: 8, ...both(a(6), a(180)) }

/** Plancha lateral de frente: apoya el lado izquierdo, cabeza a la derecha. */
const SIDE_PLANK: Pose = {
  hip: [160, 144],
  torso: 12,
  arm1: a(95),
  arm2: j([215, 164], [236, 165]),
  leg1: a(190),
  leg2: a(192),
}

const TOP: Pose = { hip: [150, 100], torso: 180, arm1: a(265, 275), arm2: a(95, 85), leg1: a(-3), leg2: a(3) }
/** Boca arriba visto desde arriba, piernas dobladas y brazos en cruz. */
const TOP_CROSS: Pose = { ...TOP, arm1: a(270), arm2: a(90), leg1: j([172, 106], [200, 107]), leg2: j([172, 94], [200, 93]) }
/** Plancha vista desde arriba, cabeza a la derecha. */
const TOP_PLANK: Pose = { hip: [150, 100], torso: 0, arm1: a(25, 0), arm2: a(-25, 0), leg1: a(177), leg2: a(183) }

const BRIDGE: Pose = { hip: [146, 132], torso: 205, head: 180, ...both(to(146, 164, 1), to(196, 163, 1)) }

const circle = (steps: number, cx: number, cy: number, r: number): Pose[] =>
  Array.from({ length: steps }, (_, i) => {
    const t = (i / steps) * Math.PI * 2
    const foot: Point = [cx + Math.cos(t) * r, cy + Math.sin(t) * r]
    const knee: Point = [(FLOOR[0] + foot[0]) / 2, (FLOOR[1] + foot[1]) / 2]
    return supine(180, ARMS_DOWN, j(knee, foot), { hold: 0 })
  })

// ---- Dibujos ----------------------------------------------------------------
export const ILLUSTRATIONS: Record<string, Illustration> = {
  // Abdomen
  'crunch-pulsos': {
    speed: 260,
    frames: [
      supine(152, handsOnHead(152), FEET_DOWN, { hold: 60 }),
      supine(140, handsOnHead(140), FEET_DOWN, { hold: 60 }),
    ],
  },
  'crunch-pausa': {
    frames: [
      supine(180, handsOnHead(180), FEET_DOWN),
      supine(142, handsOnHead(142), FEET_DOWN, { hold: 2000 }),
    ],
  },
  'sit-up-mariposa': {
    speed: 1000,
    frames: [
      supine(180, a(176), j([176, 166], [196, 160])),
      supine(78, to(192, 156, 1), j([176, 166], [196, 160]), { head: 60 }),
    ],
  },
  hueco: { frames: [supine(162, a(160), a(16))] },
  'hueco-balanceo': {
    speed: 600,
    frames: [supine(174, a(172), a(30), { hold: 80 }), supine(152, a(150), a(8), { hold: 80 })],
  },
  'sentado-v': { frames: [supine(122, a(-8, 5), a(42), { head: 115 })] },

  // Abdomen inferior
  'elevacion-piernas': { speed: 1100, frames: [supine(180, ARMS_DOWN, a(6)), supine(180, ARMS_DOWN, a(88))] },
  'tijeras-cruzadas': {
    view: 'arriba',
    width: 12,
    speed: 450,
    frames: [
      { ...TOP, leg1: a(-14), leg2: a(14), hold: 80 },
      { ...TOP, leg1: a(10), leg2: a(-10), hold: 80 },
    ],
  },
  aleteos: {
    speed: 260,
    frames: [
      supine(180, ARMS_DOWN, a(8), { leg1: a(24), hold: 20 }),
      supine(180, ARMS_DOWN, a(24), { leg1: a(8), hold: 20 }),
    ],
  },
  'bajada-alterna': {
    speed: 900,
    frames: [
      supine(180, ARMS_DOWN, a(88)),
      supine(180, ARMS_DOWN, a(88), { leg1: a(10) }),
      supine(180, ARMS_DOWN, a(88)),
      supine(180, ARMS_DOWN, a(88), { leg2: a(10) }),
    ],
  },
  'toques-talon': {
    frames: [
      supine(180, ARMS_DOWN, TABLE),
      supine(180, ARMS_DOWN, TABLE, { leg1: a(48, -62) }),
      supine(180, ARMS_DOWN, TABLE),
      supine(180, ARMS_DOWN, TABLE, { leg2: a(48, -62) }),
    ],
  },
  circulos: { speed: 260, frames: circle(10, 206, 98, 17) },
  mesa: { frames: [supine(160, to(148, 122, 1), a(97, 0))] },
  'estirar-alterno': {
    frames: [
      supine(150, to(140, 122, 1), a(16), { leg1: a(112, -14) }),
      supine(150, to(140, 122, 1), a(112, -14), { leg1: a(16) }),
    ],
  },
  'estirar-doble': {
    speed: 900,
    frames: [supine(148, to(158, 122, 1), a(112, -14)), supine(160, a(158), a(24))],
  },

  // Oblicuos
  limpiaparabrisas: {
    view: 'arriba',
    width: 12,
    speed: 900,
    frames: [
      { ...TOP_CROSS, leg1: a(-62, -5), leg2: a(-52, -5) },
      { ...TOP_CROSS, hold: 0 },
      { ...TOP_CROSS, leg1: a(52, 5), leg2: a(62, 5) },
      { ...TOP_CROSS, hold: 0 },
    ],
  },
  'plancha-giro': {
    view: 'arriba',
    width: 12,
    frames: [
      { ...TOP_PLANK, hip: [152, 118], torso: 19, head: 0, leg1: a(168), leg2: a(172) },
      { ...TOP_PLANK, hip: [152, 82], torso: -19, head: 0, leg1: a(188), leg2: a(192) },
    ],
  },
  'plancha-lateral-rodilla': {
    width: 5,
    side: 'izquierdo',
    frames: [
      {
        hip: [152, 150],
        torso: 17,
        arm1: to(156, 142, -1),
        arm2: j([206, 164], [228, 165]),
        leg1: a(196, 172),
        leg2: a(197, 176),
      },
    ],
  },
  'plancha-lateral-rotacion': {
    width: 5,
    side: 'izquierdo',
    speed: 900,
    frames: [SIDE_PLANK, { ...SIDE_PLANK, torso: 9, arm1: j([200, 152], [180, 163]) }],
  },
  'plancha-lateral-pierna': {
    width: 5,
    side: 'izquierdo',
    frames: [SIDE_PLANK, { ...SIDE_PLANK, leg1: a(158), hold: 1200 }],
  },
  'plancha-lateral-codo': {
    width: 5,
    side: 'izquierdo',
    frames: [
      { ...SIDE_PLANK, arm1: a(35), leg1: a(172) },
      { ...SIDE_PLANK, arm1: a(150, 20), leg1: a(72, 205) },
    ],
  },
  'piernas-de-lado': {
    width: 5,
    side: 'izquierdo',
    speed: 900,
    frames: [
      { hip: [150, 154], torso: 0, arm1: to(186, 166, -1), arm2: a(-3), leg1: a(180), leg2: a(181) },
      { hip: [150, 154], torso: 0, arm1: to(186, 166, -1), arm2: a(-3), leg1: a(154), leg2: a(156) },
    ],
  },

  // Estabilidad
  'plancha-alta': { frames: [HIGH] },
  'plancha-hombros': {
    frames: [HIGH, { ...HIGH, arm1: to(219, 118, -1) }, HIGH, { ...HIGH, arm2: to(219, 118, -1) }],
  },
  'plancha-sube-baja': {
    frames: [
      HIGH,
      { ...HALFWAY, arm1: j([213, 164], [240, 165]), arm2: to(216, 166, 1) },
      LOW,
      { ...HALFWAY, arm2: j([213, 164], [240, 165]), arm1: to(216, 166, 1) },
    ],
  },
  'plancha-saltos': {
    view: 'arriba',
    width: 12,
    speed: 450,
    frames: [TOP_PLANK, { ...TOP_PLANK, leg1: a(160), leg2: a(200) }],
  },
  'plancha-pierna': {
    frames: [LOW, { ...LOW, leg1: a(168), hold: 700 }, LOW, { ...LOW, leg2: a(168), hold: 700 }],
  },
  'plancha-balanceo': {
    frames: [
      { ...LOW, hip: [148, 147] },
      { ...LOW, hip: [172, 146] },
    ],
  },
  'plancha-larga': { frames: [{ ...LOW, hip: [146, 149], torso: 6, ...both(j([226, 164], [253, 165]), a(187)) }] },
  'escaladores-cruzados': {
    speed: 450,
    frames: [
      { ...HIGH, leg1: KNEE_FORWARD, hold: 150 },
      { ...HIGH, leg2: KNEE_FORWARD, hold: 150 },
    ],
  },
  oso: {
    frames: [
      { ...FOURS, hold: 700 },
      { ...FOURS, hip: [148, 114], torso: 1, ...both(a(-89), a(-82, 184)), hold: 2200 },
    ],
  },
  'perro-pajaro': {
    speed: 900,
    frames: [
      FOURS,
      { ...FOURS, arm1: a(8), leg2: a(176), hold: 800 },
      FOURS,
      { ...FOURS, arm2: a(8), leg1: a(176), hold: 800 },
    ],
  },
  'perro-pajaro-lado': { side: 'derecho', frames: [{ ...FOURS, arm2: a(8), leg1: a(176) }] },

  // Espalda baja y glúteo
  nadador: {
    speed: 500,
    frames: [
      { ...PRONE, torso: 10, arm1: a(30), leg2: a(160), hold: 150 },
      { ...PRONE, torso: 10, arm2: a(30), leg1: a(160), hold: 150 },
    ],
  },
  'superman-t': {
    view: 'arriba',
    width: 12,
    frames: [{ ...TOP_PLANK, arm1: a(90), arm2: a(-90) }],
  },
  'puente-sostenido': {
    frames: [
      { ...BRIDGE, hip: [150, 157], torso: 180, hold: 400 },
      { ...BRIDGE, hold: 2600 },
    ],
  },
  'puente-marcha': {
    frames: [BRIDGE, { ...BRIDGE, leg1: a(84, -30) }, BRIDGE, { ...BRIDGE, leg2: a(84, -30) }],
  },
  'plancha-inversa': { frames: [{ hip: [153, 133], torso: 160, head: 165, ...both(a(-93), a(-20)) }] },
}

