/**
 * Fotos de referencia para ejercicios conocidos.
 *
 * Salen de free-exercise-db (dominio público, https://github.com/yuhonas/free-exercise-db),
 * fijado a un commit para que los enlaces no cambien nunca.
 *
 * Para añadir un ejercicio: busca su carpeta en el catálogo y agrega una línea.
 * Los alias van sin tildes ni palabras de enlace; dan igual el orden y los plurales.
 */
const CATALOG_URL =
  'https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@a304abf2afcf2d2e89db658431f2a1ae52b5ebf1/exercises'

/** [carpeta/foto, ...alias]. Con "=" delante, el nombre debe ser exactamente ese alias. */
const CATALOG: ReadonlyArray<readonly [string, ...string[]]> = [
  // Abdomen
  ['Crunches/1', 'crunch', 'abdominal', 'encogimiento abdominal'],
  ['Cable_Crunch/1', 'crunch polea', 'crunch cable', 'abdominal polea'],
  ['Reverse_Crunch/1', 'crunch inverso', 'reverse crunch', 'crunch invertido'],
  ['Sit-Up/1', 'sit up', 'abdominal completo'],
  ['Hanging_Leg_Raise/1', 'elevacion pierna colgado', 'hanging leg raise', 'elevacion rodilla'],
  ['Flat_Bench_Lying_Leg_Raise/1', 'elevacion pierna', 'leg raise'],
  ['Plank/1', 'plancha', 'plank'],
  ['Dead_Bug/1', 'dead bug', 'bicho muerto'],
  ['Russian_Twist/1', 'giro ruso', 'russian twist', 'twist ruso'],
  ['Mountain_Climbers/0', 'mountain climber', 'escalador'],
  ['Oblique_Crunches/1', 'oblicuo', 'oblique'],

  // Cardio
  ['Bicycling_Stationary/0', 'bicicleta', 'bici', 'spinning', 'stationary bike', 'cycling'],
  ['Recumbent_Bike/0', 'bicicleta reclinada', 'recumbent bike'],
  ['Walking_Treadmill/0', 'caminata', 'caminar', 'caminadora', 'walking'],
  ['Running_Treadmill/0', 'correr', 'trotar', 'trote', 'cinta', 'trotadora', 'running', 'treadmill', 'sprint', 'spint'],
  ['Elliptical_Trainer/0', 'eliptica', 'elliptical'],
  ['Stairmaster/0', 'escalada', 'escaladora', 'escalera', 'stairmaster', 'stair climber'],
  ['Rope_Jumping/0', 'saltar cuerda', 'salto cuerda', 'saltar lazo', 'jump rope'],
  ['Rowing_Stationary/0', 'remo cardio', 'remo ergometro', 'maquina remo cardio'],

  // Bíceps y antebrazo
  ['Barbell_Curl/1', 'curl barra', 'curl bicep barra', 'barbell curl'],
  ['Dumbbell_Bicep_Curl/1', '=curl', 'curl bicep', 'curl mancuerna', 'bicep curl', 'dumbbell curl'],
  ['Incline_Dumbbell_Curl/0', 'curl inclinado', 'incline curl'],
  ['Hammer_Curls/1', 'curl martillo', 'hammer curl'],
  ['Incline_Hammer_Curls/0', 'curl martillo inclinado', 'incline hammer curl'],
  ['Concentration_Curls/0', 'curl concentrado', 'concentration curl'],
  ['Preacher_Curl/0', 'curl predicador', 'curl scott', 'preacher curl'],
  ['Standing_Biceps_Cable_Curl/1', 'curl polea', 'curl bicep polea', 'cable curl'],
  ['Reverse_Barbell_Curl/1', 'curl inverso', 'reverse curl'],
  ['Palms-Up_Barbell_Wrist_Curl_Over_A_Bench/0', 'curl muneca', 'wrist curl', 'antebrazo'],
  ['Dumbbell_Lying_Pronation/0', 'pronacion', 'pronation'],
  ['Dumbbell_Lying_Supination/0', 'supinacion', 'supination'],
  ['Wrist_Rotations_with_Straight_Bar/0', 'rotacion muneca', 'wrist rotation'],

  // Tríceps
  ['Triceps_Pushdown/1', 'extension tricep', 'tricep polea', 'pushdown', 'tricep extension'],
  ['Triceps_Pushdown_-_Rope_Attachment/0', 'extension tricep cuerda', 'tricep cuerda', 'rope pushdown'],
  ['Cable_Rope_Overhead_Triceps_Extension/1', 'extension overhead', 'tricep overhead', 'extension tricep overhead', 'extension tricep cabeza'],
  ['Standing_Dumbbell_Triceps_Extension/1', 'extension tricep mancuerna', 'copa tricep'],
  ['Lying_Triceps_Press/1', 'press frances', 'rompecraneo', 'skull crusher'],
  ['Tricep_Dumbbell_Kickback/1', 'patada tricep', 'tricep kickback'],
  ['Dips_-_Triceps_Version/0', 'fondo', 'dip'],
  ['Bench_Dips/1', 'fondo banco', 'bench dip'],

  // Espalda
  ['Pullups/1', 'dominada', 'pull up', 'pullup'],
  ['Chin-Up/1', 'chin up', 'dominada supina'],
  ['Wide-Grip_Lat_Pulldown/1', '=jalon', 'jalon pecho', 'jalon polea', 'jalon dorsal', 'lat pulldown', 'pulldown'],
  ['Close-Grip_Front_Lat_Pulldown/1', 'jalon cerrado', 'jalon agarre cerrado', 'close grip pulldown'],
  ['Straight-Arm_Pulldown/0', 'jalon brazo recto', 'jalon brazo recto polea', 'pullover polea', 'straight arm pulldown'],
  ['Bent-Arm_Dumbbell_Pullover/0', 'pullover'],
  ['Seated_Cable_Rows/1', 'remo', 'remo polea', 'remo sentado', 'seated row', 'cable row'],
  ['Bent_Over_Barbell_Row/1', 'remo barra', 'barbell row', 'bent over row'],
  ['One-Arm_Dumbbell_Row/1', 'remo mancuerna', 'dumbbell row'],
  ['T-Bar_Row_with_Handle/0', 'remo t', 'remo barra t', 't bar row'],
  ['Hyperextensions_Back_Extensions/0', 'hiperextension', 'extension espalda', 'lumbar', 'back extension', 'hyperextension'],

  // Hombro
  ['Dumbbell_Shoulder_Press/1', 'press hombro', 'shoulder press', 'press hombro mancuerna'],
  ['Standing_Military_Press/1', 'press militar', 'military press', 'overhead press'],
  ['Arnold_Dumbbell_Press/1', 'press arnold', 'arnold press'],
  ['Side_Lateral_Raise/1', 'elevacion lateral', 'lateral raise', 'vuelo lateral'],
  ['Front_Dumbbell_Raise/1', 'elevacion frontal', 'front raise'],
  ['Face_Pull/0', 'face pull', 'jalon cara'],
  ['Reverse_Machine_Flyes/1', 'pec deck inverso', 'pec deck invertido', 'apertura inversa', 'reverse fly', 'deltoide posterior', 'rear delt'],
  ['Barbell_Shrug/1', 'encogimiento', 'encogimiento hombro', 'shrug', 'trapecio'],
  ['Upright_Barbell_Row/0', 'remo menton', 'upright row'],

  // Pecho
  ['Barbell_Bench_Press_-_Medium_Grip/1', '=press', 'press banca', 'press plano', 'bench press'],
  ['Dumbbell_Bench_Press/1', 'press banca mancuerna', 'press plano mancuerna', 'dumbbell bench press', 'press pecho mancuerna'],
  ['Barbell_Incline_Bench_Press_-_Medium_Grip/0', 'press inclinado', 'press banca inclinado', 'incline bench press'],
  ['Incline_Dumbbell_Press/1', 'press inclinado mancuerna', 'press banca inclinado mancuerna', 'incline dumbbell press'],
  ['Decline_Barbell_Bench_Press/1', 'press declinado', 'press banca declinado', 'decline bench press'],
  ['Machine_Bench_Press/0', 'press pecho', 'press maquina', 'chest press'],
  ['Butterfly/1', 'pec deck', 'pec dec', 'pec fly', 'mariposa', 'contractora', 'butterfly'],
  ['Dumbbell_Flyes/0', 'apertura', 'dumbbell fly'],
  ['Cable_Crossover/1', 'cruce polea', 'apertura polea', 'crossover'],
  ['Pushups/1', 'flexion', 'lagartija', 'push up', 'pushup'],

  // Pierna y glúteo
  ['Barbell_Squat/1', 'sentadilla', 'sentadilla peso', 'sentadilla barra', 'squat'],
  ['Bodyweight_Squat/1', '=sentadilla', 'sentadilla libre', 'sentadilla sin peso', 'bodyweight squat'],
  ['Goblet_Squat/1', 'sentadilla goblet', 'sentadilla copa', 'goblet squat'],
  ['Smith_Machine_Squat/1', 'sentadilla smith', 'sentadilla multipower', 'smith squat'],
  ['Split_Squat_with_Dumbbells/1', 'sentadilla bulgara', 'bulgarian squat', 'split squat'],
  ['Hack_Squat/1', 'hack squat', 'hack squad', 'sentadilla hack', 'hack'],
  ['Leg_Press/1', 'prensa', 'leg press'],
  ['Leg_Extensions/1', 'extension pierna', 'extension cuadricep', 'extension rodilla', 'leg extension'],
  ['Lying_Leg_Curls/1', 'curl femoral', 'curl pierna', 'femoral', 'leg curl'],
  ['Seated_Leg_Curl/1', 'curl femoral sentado', 'femoral sentado', 'seated leg curl'],
  ['Floor_Glute-Ham_Raise/1', 'curl nordico', 'nordic curl'],
  ['Barbell_Deadlift/0', 'peso muerto', 'deadlift'],
  ['Romanian_Deadlift/0', 'peso muerto rumano', 'romanian deadlift', 'rdl'],
  ['Stiff-Legged_Dumbbell_Deadlift/1', 'peso muerto mancuerna', 'peso muerto rumano mancuerna'],
  ['Sumo_Deadlift/0', 'peso muerto sumo', 'sumo deadlift'],
  ['Barbell_Hip_Thrust/1', 'hip thrust', 'empuje cadera'],
  ['Barbell_Glute_Bridge/1', 'puente gluteo', 'glute bridge'],
  ['One-Legged_Cable_Kickback/1', '=patada', 'patada gluteo', 'patada polea', 'patada trasera', 'rear kick', 'glute kickback'],
  ['Thigh_Abductor/1', 'abduccion', 'abductor', 'abduction'],
  ['Thigh_Adductor/0', 'aduccion', 'aductor', 'adduction', 'adductor'],
  ['Standing_Calf_Raises/1', 'pantorrilla', 'gemelo', 'calf raise', 'talon'],
  ['Seated_Calf_Raise/1', 'pantorrilla sentado', 'gemelo sentado', 'seated calf raise'],
  ['Dumbbell_Lunges/1', 'zancada', 'estocada', 'desplante', 'lunge'],
  ['Dumbbell_Step_Ups/1', 'step up', 'subida banco', 'subida cajon'],
  ['One-Arm_Kettlebell_Swings/1', 'kettlebell swing', 'swing'],
  ['Box_Jump_Multiple_Response/1', 'salto cajon', 'box jump'],
]

const LINK_WORDS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'en', 'al', 'a', 'para', 'por', 'y', 'the', 'with'])

/** "Extensión de TRÍCEPS (polea)" → ["extension", "tricep", "polea"] */
function toWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .split(/[^a-z0-9]+/)
    .filter((word) => word && !LINK_WORDS.has(word))
    .map((word) => (word.length > 2 ? word.replace(/(?<=[lnrd])es$|s$/, '') : word))
}

const ENTRIES = CATALOG.flatMap(([photo, ...aliases]) =>
  aliases.map((alias) => ({ photo, exact: alias.startsWith('='), words: toWords(alias) })),
)

/**
 * Foto del ejercicio cuyo alias coincide mejor con el nombre: todas las palabras
 * del alias deben estar en el nombre, y gana el alias más específico.
 */
export function findCatalogImage(name: string): string | null {
  const words = new Set(toWords(name))
  let best: (typeof ENTRIES)[number] | null = null

  for (const entry of ENTRIES) {
    if (entry.exact && entry.words.length !== words.size) continue
    if (!entry.words.every((word) => words.has(word))) continue
    const moreSpecific = !best || entry.words.length > best.words.length
    const exactTie = !!best && entry.exact && !best.exact && entry.words.length === best.words.length
    if (moreSpecific || exactTie) best = entry
  }

  return best ? `${CATALOG_URL}/${best.photo}.jpg` : null
}
