/**
 * Base de ejercicios de core que propone el timer. Todos se hacen en el suelo o
 * en una colchoneta, sin material.
 *
 * - `sided: true` → trabaja un solo lado: el generador lo pone siempre dos veces
 *   seguidas, izquierdo y derecho. Los que alternan lados NO lo llevan.
 * - `photo` → carpeta en free-exercise-db (dominio público), solo si la foto muestra
 *   exactamente ese movimiento. Si no hay, el ejercicio necesita un dibujo en
 *   `components/timer/illustration/poses.ts`: ninguno se queda sin imagen.
 * - `photoSide` → lado que trabaja en la foto; para el otro se muestra reflejada.
 */
export type CoreFocus = 'frontal' | 'inferior' | 'oblicuos' | 'estabilidad' | 'espalda'

export interface CoreExercise {
  id: string
  name: string
  focus: CoreFocus
  /** Indicación corta. En los `sided`, "este lado" es el que muestra la pantalla. */
  cue: string
  sided?: boolean
  photo?: string
  photoSide?: 'izquierdo' | 'derecho'
}

export const FOCUS_LABELS: Record<CoreFocus, string> = {
  frontal: 'Abdomen',
  inferior: 'Abdomen inferior',
  oblicuos: 'Oblicuos',
  estabilidad: 'Estabilidad',
  espalda: 'Espalda baja y glúteo',
}

const PHOTOS_URL =
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/exercises'

/** Las dos posiciones del movimiento: inicio y final. */
export function corePhotos(exercise: CoreExercise): [string, string] | null {
  if (!exercise.photo) return null
  const base = `${PHOTOS_URL}/${exercise.photo}`
  // En la plancha la primera foto es solo la preparación.
  if (exercise.photo === 'Plank') return [`${base}/1.jpg`, `${base}/1.jpg`]
  return [`${base}/0.jpg`, `${base}/1.jpg`]
}

export const CORE_EXERCISES: readonly CoreExercise[] = [
  // Frontal
  { id: 'crunch', name: 'Crunch', focus: 'frontal', cue: 'Despega solo los hombros y mira al techo.', photo: 'Crunches' },
  { id: 'crunch-brazos', name: 'Crunch con brazos extendidos', focus: 'frontal', cue: 'Brazos rectos junto a las orejas al subir.', photo: 'Crunch_-_Hands_Overhead' },
  { id: 'crunch-mesa', name: 'Crunch con piernas a 90°', focus: 'frontal', cue: 'Rodillas sobre la cadera, quietas, mientras subes.', photo: 'Tuck_Crunch' },
  { id: 'crunch-puntas', name: 'Toques a las puntas', focus: 'frontal', cue: 'Piernas rectas arriba; lleva las manos hacia los pies.', photo: 'Toe_Touchers' },
  { id: 'crunch-rana', name: 'Crunch rana', focus: 'frontal', cue: 'Plantas juntas y rodillas abiertas.', photo: 'Frog_Sit-Ups' },
  { id: 'crunch-pulsos', name: 'Crunch con pulsos', focus: 'frontal', cue: 'Quédate arriba y haz rebotes muy cortos.' },
  { id: 'crunch-pausa', name: 'Crunch con pausa', focus: 'frontal', cue: 'Aguanta 2 segundos arriba en cada repetición.' },
  { id: 'sit-up', name: 'Abdominal completo', focus: 'frontal', cue: 'Sube hasta sentarte y baja vértebra a vértebra.', photo: 'Sit-Up' },
  { id: 'sit-up-tres-cuartos', name: 'Abdominal tres cuartos', focus: 'frontal', cue: 'Baja sin llegar a tocar el suelo.', photo: '3_4_Sit-Up' },
  { id: 'sit-up-mariposa', name: 'Abdominal mariposa', focus: 'frontal', cue: 'Plantas juntas; sube y toca tus pies.' },
  { id: 'v-up', name: 'Navaja en V', focus: 'frontal', cue: 'Sube brazos y piernas a la vez y tócate los pies.', photo: 'Jackknife_Sit-Up' },
  { id: 'capullo', name: 'Capullo', focus: 'frontal', cue: 'Estírate del todo y encógete llevando rodillas al pecho.', photo: 'Cocoons' },
  { id: 'hueco', name: 'Posición hueca', focus: 'frontal', cue: 'Lumbar pegada al suelo; brazos y piernas suspendidos.' },
  { id: 'hueco-balanceo', name: 'Balanceo hueco', focus: 'frontal', cue: 'Mantén la posición hueca y balancéate suave.' },
  { id: 'sentado-v', name: 'V sentada', focus: 'frontal', cue: 'Equilibrio sobre los glúteos, espalda recta y piernas arriba.' },

  // Inferior
  { id: 'crunch-inverso', name: 'Crunch inverso', focus: 'inferior', cue: 'Lleva las rodillas al pecho y despega la cadera.', photo: 'Reverse_Crunch' },
  { id: 'elevacion-piernas', name: 'Elevación de piernas', focus: 'inferior', cue: 'Sube las piernas rectas y baja sin tocar el suelo.' },
  { id: 'tijeras', name: 'Tijeras', focus: 'inferior', cue: 'Alterna las piernas rectas, arriba y abajo, con control.', photo: 'Scissor_Kick' },
  { id: 'tijeras-cruzadas', name: 'Tijeras cruzadas', focus: 'inferior', cue: 'Cruza una pierna sobre la otra a poca altura.' },
  { id: 'aleteos', name: 'Aleteos', focus: 'inferior', cue: 'Patadas cortas y rápidas, lumbar pegada al suelo.' },
  { id: 'rodillas-pecho', name: 'Rodillas al pecho', focus: 'inferior', cue: 'Estira las piernas y recógelas sin apoyar los pies.', photo: 'Leg_Pull-In' },
  { id: 'elevacion-cadera', name: 'Elevación de cadera', focus: 'inferior', cue: 'Piernas arriba; empuja los pies hacia el techo.', photo: 'Bottoms_Up' },
  { id: 'elevacion-cadera-flexionada', name: 'Cadera arriba con rodillas dobladas', focus: 'inferior', cue: 'Despega la cadera sin tomar impulso.', photo: 'Bent-Knee_Hip_Raise' },
  { id: 'bajada-alterna', name: 'Bajada de pierna alterna', focus: 'inferior', cue: 'Piernas arriba; baja una y cambia.' },
  { id: 'toques-talon', name: 'Toques de talón al suelo', focus: 'inferior', cue: 'Rodillas a 90°; baja un talón, sube y cambia.' },
  { id: 'circulos', name: 'Círculos con las piernas', focus: 'inferior', cue: 'Dibuja círculos pequeños; cambia de sentido a la mitad.' },
  { id: 'mesa', name: 'Mesa sostenida', focus: 'inferior', cue: 'Rodillas a 90°, empuja los muslos con las manos y aguanta.' },
  { id: 'estirar-alterno', name: 'Estiramiento de pierna alterno', focus: 'inferior', cue: 'Una rodilla al pecho, la otra pierna recta; cambia.' },
  { id: 'estirar-doble', name: 'Estiramiento doble', focus: 'inferior', cue: 'Estira brazos y piernas a la vez y recógete.' },

  // Oblicuos
  { id: 'bicicleta', name: 'Bicicleta', focus: 'oblicuos', cue: 'Codo a la rodilla contraria, sin jalar el cuello.', photo: 'Air_Bike' },
  { id: 'toques-talones', name: 'Toques a los talones', focus: 'oblicuos', cue: 'Tumbado, toca un talón y luego el otro.', photo: 'Alternate_Heel_Touchers' },
  { id: 'giro-ruso', name: 'Giro ruso', focus: 'oblicuos', cue: 'Gira el tronco, no solo los brazos.', photo: 'Russian_Twist' },
  { id: 'crunch-cruzado', name: 'Crunch cruzado alterno', focus: 'oblicuos', cue: 'Mano hacia la rodilla contraria; alterna.', photo: 'Cross-Body_Crunch' },
  { id: 'limpiaparabrisas', name: 'Limpiaparabrisas', focus: 'oblicuos', cue: 'Rodillas dobladas; bájalas a un lado y al otro.' },
  { id: 'plancha-giro', name: 'Plancha con giro de cadera', focus: 'oblicuos', cue: 'En plancha, acerca la cadera al suelo a cada lado.' },
  { id: 'plancha-lateral', name: 'Plancha lateral', focus: 'oblicuos', cue: 'Apoya el antebrazo de este lado y eleva la cadera.', sided: true, photo: 'Side_Bridge', photoSide: 'izquierdo' },
  { id: 'plancha-lateral-rodilla', name: 'Plancha lateral con rodillas', focus: 'oblicuos', cue: 'Apoya antebrazo y rodilla de este lado; cadera arriba.', sided: true },
  { id: 'plancha-lateral-cadera', name: 'Plancha lateral con subidas', focus: 'oblicuos', cue: 'Apoyado en este lado, baja y sube la cadera.', sided: true, photo: 'Side_Bridge', photoSide: 'izquierdo' },
  { id: 'plancha-lateral-rotacion', name: 'Plancha lateral con rotación', focus: 'oblicuos', cue: 'Apoyado en este lado, pasa el otro brazo por debajo.', sided: true },
  { id: 'plancha-lateral-pierna', name: 'Plancha lateral con pierna arriba', focus: 'oblicuos', cue: 'Apoyado en este lado, eleva la pierna de encima.', sided: true },
  { id: 'plancha-lateral-codo', name: 'Plancha lateral, codo a rodilla', focus: 'oblicuos', cue: 'Apoyado en este lado, junta el otro codo y su rodilla.', sided: true },
  { id: 'navaja-lateral', name: 'Navaja lateral', focus: 'oblicuos', cue: 'Túmbate sobre el lado contrario; sube pierna y tronco de este.', sided: true, photo: 'Side_Jackknife', photoSide: 'derecho' },
  { id: 'crunch-oblicuo', name: 'Crunch oblicuo', focus: 'oblicuos', cue: 'Lleva el codo de este lado hacia la rodilla contraria.', sided: true, photo: 'Oblique_Crunches', photoSide: 'derecho' },
  { id: 'crunch-de-lado', name: 'Crunch de lado', focus: 'oblicuos', cue: 'Rodillas al lado contrario; sube el tronco contrayendo este.', sided: true, photo: 'Oblique_Crunches_-_On_The_Floor', photoSide: 'derecho' },
  { id: 'codo-rodilla', name: 'Codo a rodilla cruzada', focus: 'oblicuos', cue: 'Codo de este lado hacia la rodilla contraria cruzada.', sided: true, photo: 'Elbow_to_Knee', photoSide: 'izquierdo' },
  { id: 'piernas-de-lado', name: 'Elevación lateral de piernas', focus: 'oblicuos', cue: 'Tumbado sobre este lado, sube las dos piernas juntas.', sided: true },

  // Estabilidad
  { id: 'plancha', name: 'Plancha', focus: 'estabilidad', cue: 'Cuerpo en línea recta; aprieta abdomen y glúteos.', photo: 'Plank' },
  { id: 'plancha-alta', name: 'Plancha alta', focus: 'estabilidad', cue: 'Brazos rectos, manos bajo los hombros.' },
  { id: 'plancha-hombros', name: 'Plancha con toques de hombro', focus: 'estabilidad', cue: 'Toca el hombro contrario sin mover la cadera.' },
  { id: 'plancha-sube-baja', name: 'Plancha sube y baja', focus: 'estabilidad', cue: 'Pasa de antebrazos a manos y vuelve.' },
  { id: 'plancha-saltos', name: 'Plancha con apertura', focus: 'estabilidad', cue: 'Abre y cierra los pies; paso a paso si prefieres.' },
  { id: 'plancha-delfin', name: 'Plancha delfín', focus: 'estabilidad', cue: 'Desde antebrazos, sube la cadera y vuelve.', photo: 'Butt-Ups' },
  { id: 'plancha-arana', name: 'Plancha araña', focus: 'estabilidad', cue: 'Lleva la rodilla al codo del mismo lado; alterna.', photo: 'Spider_Crawl' },
  { id: 'plancha-pierna', name: 'Plancha con pierna alterna', focus: 'estabilidad', cue: 'Eleva una pierna, baja y cambia.' },
  { id: 'plancha-balanceo', name: 'Plancha con balanceo', focus: 'estabilidad', cue: 'Mece el cuerpo adelante y atrás sobre los pies.' },
  { id: 'plancha-larga', name: 'Plancha larga', focus: 'estabilidad', cue: 'Codos un poco por delante de los hombros.' },
  { id: 'escaladores', name: 'Escaladores', focus: 'estabilidad', cue: 'Rodillas al pecho, alternando rápido.', photo: 'Mountain_Climbers' },
  { id: 'escaladores-cruzados', name: 'Escaladores cruzados', focus: 'estabilidad', cue: 'Rodilla hacia el codo contrario; alterna.' },
  { id: 'bicho-muerto', name: 'Bicho muerto', focus: 'estabilidad', cue: 'Baja brazo y pierna contrarios; lumbar pegada.', photo: 'Dead_Bug' },
  { id: 'oso', name: 'Oso sostenido', focus: 'estabilidad', cue: 'A cuatro apoyos, rodillas a un dedo del suelo.' },
  { id: 'perro-pajaro', name: 'Perro-pájaro alterno', focus: 'estabilidad', cue: 'Estira brazo y pierna contrarios; cambia despacio.' },
  { id: 'perro-pajaro-lado', name: 'Perro-pájaro sostenido', focus: 'estabilidad', cue: 'Estira la pierna de este lado y el brazo contrario; aguanta.', sided: true },

  // Espalda
  { id: 'superman', name: 'Superman', focus: 'espalda', cue: 'Boca abajo, eleva brazos y piernas a la vez.', photo: 'Superman' },
  { id: 'nadador', name: 'Nadador', focus: 'espalda', cue: 'Boca abajo, alterna brazo y pierna contrarios.' },
  { id: 'superman-t', name: 'Superman en T', focus: 'espalda', cue: 'Boca abajo, brazos en cruz; despega el pecho del suelo.' },
  { id: 'extension-lumbar', name: 'Extensión lumbar', focus: 'espalda', cue: 'Boca abajo, sube el pecho sin forzar el cuello.', photo: 'Lower_Back_Curl' },
  { id: 'puente', name: 'Puente de glúteos', focus: 'espalda', cue: 'Sube la cadera y aprieta arriba.', photo: 'Butt_Lift_Bridge' },
  { id: 'puente-sostenido', name: 'Puente sostenido', focus: 'espalda', cue: 'Cadera arriba y quieta; costillas abajo.' },
  { id: 'puente-marcha', name: 'Puente con marcha', focus: 'espalda', cue: 'Cadera arriba; levanta un pie y luego el otro.' },
  { id: 'plancha-inversa', name: 'Plancha inversa', focus: 'espalda', cue: 'Boca arriba sobre las manos, cadera alta.' },
  { id: 'puente-una-pierna', name: 'Puente a una pierna', focus: 'espalda', cue: 'Apoya el pie de este lado y sube la cadera.', sided: true, photo: 'Single_Leg_Glute_Bridge', photoSide: 'derecho' },
  { id: 'patada-gluteo', name: 'Patada de glúteo', focus: 'espalda', cue: 'A cuatro apoyos, eleva la pierna de este lado.', sided: true, photo: 'Glute_Kickback', photoSide: 'derecho' },
]
