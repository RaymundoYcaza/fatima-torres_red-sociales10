/**
 * Contenido académico de RED-Sociales 10.
 *
 * BORRADOR: los textos de este archivo son un punto de partida y deben ser
 * validados por la docente de Estudios Sociales antes de publicar el APK.
 * Ver AGENTS.md §6 y regla 5.
 */

export type ReadStep = {
  kind: 'read'
  title: string
  body: string[]
  /** Etiqueta corta para distinguir una explicación de un ejemplo aplicado. */
  label?: string
}

export type ExerciseStep = {
  kind: 'exercise'
  /** Identificador estable: se guarda en el progreso del dispositivo. */
  id: string
  question: string
  options: string[]
  /** Índice (base 0) de la opción correcta dentro de `options`. */
  answer: number
  explanation: string
}

export type Step = ReadStep | ExerciseStep

export type StudyModule = {
  id: string
  title: string
  subtitle: string
  steps: Step[]
}

export type Progress = Record<string, string[]>

export const CONTENT_STATUS = {
  isDraft: true,
  note: 'Contenido en borrador: pendiente de validación por la docente de Estudios Sociales.',
} as const

export const modules: StudyModule[] = [
  {
    id: 'cartografia',
    title: 'Cartografía',
    subtitle: 'Leyenda, ubicación, escala y lectura de mapas',
    steps: [
      {
        kind: 'read',
        title: 'El mapa y sus elementos',
        body: [
          'Un mapa es una representación reducida de un territorio: muestra la realidad vista desde arriba y a una escala determinada.',
          'La leyenda indica qué representa cada símbolo, color o línea del mapa. Sin leyenda no sabemos si un punto es una ciudad, un río o una mina.',
          'La escala señala cuánto se redujo la realidad. Si 1 cm del mapa equivale a 10 km reales, entonces 3 cm equivalen a 30 km.',
          'La ubicación se orienta con los puntos cardinales: en la mayoría de los mapas el norte se dibuja hacia arriba.',
        ],
      },
      {
        kind: 'read',
        title: 'Calcular distancias con la escala',
        label: 'Ejemplo',
        body: [
          'En un mapa del Ecuador, 1 cm del mapa representa 10 km en la realidad.',
          'Si medimos 2 cm entre dos ciudades: 2 × 10 = 20 km.',
          'Si medimos 5 cm: 5 × 10 = 50 km.',
          'La regla es multiplicar los centímetros medidos en el mapa por el valor de la escala.',
        ],
      },
      {
        kind: 'exercise',
        id: 'cartografia-1',
        question: '¿Para qué sirve la leyenda de un mapa?',
        options: [
          'Para indicar qué representa cada símbolo y color.',
          'Para calcular la distancia real en kilómetros.',
          'Para saber en qué año se elaboró el mapa.',
          'Para orientar el mapa hacia el norte.',
        ],
        answer: 0,
        explanation:
          'La leyenda es el diccionario del mapa: asocia cada símbolo o color con su significado. La distancia se calcula con la escala y la orientación se apoya en los puntos cardinales, no en la leyenda.',
      },
      {
        kind: 'exercise',
        id: 'cartografia-2',
        question: 'Si en un mapa 1 cm representa 10 km, ¿qué distancia real representan 3 cm?',
        options: ['3 km', '13 km', '30 km', '100 km'],
        answer: 2,
        explanation:
          'La escala se aplica multiplicando: 3 cm × 10 km = 30 km. Sumar los valores (13 km) o confundir los centímetros con kilómetros da resultados incorrectos.',
      },
    ],
  },
  {
    id: 'sectores',
    title: 'Sectores económicos',
    subtitle: 'Sector primario, secundario y terciario en el Ecuador',
    steps: [
      {
        kind: 'read',
        title: 'Los tres sectores de la economía',
        body: [
          'El sector primario obtiene recursos directamente de la naturaleza: agricultura, ganadería, pesca y minería.',
          'El sector secundario transforma esos recursos en productos elaborados: fábricas, talleres y construcción.',
          'El sector terciario ofrece servicios a las personas: comercio, transporte, turismo, educación y salud.',
          'En el Ecuador los tres sectores conviven: el cacao se cultiva, se procesa en chocolate y se vende.',
        ],
      },
      {
        kind: 'read',
        title: 'Del cacao a la tableta de chocolate',
        label: 'Ejemplo',
        body: [
          'Un agricultor cosecha cacao: sector primario.',
          'Una fábrica convierte el cacao en chocolate: sector secundario.',
          'Una tienda vende el chocolate: sector terciario.',
          'La pregunta clave es: ¿la actividad extrae, transforma o atiende? Extraer corresponde al primario, transformar al secundario y atender al terciario.',
        ],
      },
      {
        kind: 'exercise',
        id: 'sectores-1',
        question: '¿A qué sector pertenece la agricultura?',
        options: ['Sector primario', 'Sector secundario', 'Sector terciario', 'Ninguno de los tres'],
        answer: 0,
        explanation:
          'La agricultura obtiene alimentos directamente de la naturaleza, sin transformarlos en una fábrica. Esa extracción de recursos es la característica del sector primario.',
      },
      {
        kind: 'exercise',
        id: 'sectores-2',
        question: 'Una fábrica que convierte cacao en chocolate pertenece al sector…',
        options: ['Primario', 'Secundario', 'Terciario', 'Agrícola'],
        answer: 1,
        explanation:
          'Convertir una materia prima en un producto elaborado es transformar, y esa es la función del sector secundario. El primario se queda en la cosecha y el terciario en la venta del chocolate.',
      },
    ],
  },
]

export function moduleById(id: string): StudyModule | undefined {
  return modules.find((module) => module.id === id)
}

export function exercisesOf(module: StudyModule): ExerciseStep[] {
  return module.steps.filter((step): step is ExerciseStep => step.kind === 'exercise')
}

export const totalExercises: number = modules.reduce(
  (total, module) => total + exercisesOf(module).length,
  0,
)

export function completedIn(progress: Progress, module: StudyModule): number {
  const done = new Set(progress[module.id] ?? [])
  return exercisesOf(module).filter((exercise) => done.has(exercise.id)).length
}

export function completedTotal(progress: Progress): number {
  return modules.reduce((total, module) => total + completedIn(progress, module), 0)
}

export function isExerciseDone(progress: Progress, moduleId: string, exerciseId: string): boolean {
  return (progress[moduleId] ?? []).includes(exerciseId)
}

/**
 * Convierte el JSON leído del almacenamiento en un progreso confiable:
 * descarta módulos y ejercicios desconocidos para que un cambio de contenido
 * no deje datos huérfanos ni rompa la interfaz.
 */
export function sanitizeProgress(raw: unknown): Progress {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}

  const clean: Progress = {}
  for (const module of modules) {
    const value = (raw as Record<string, unknown>)[module.id]
    if (!Array.isArray(value)) continue

    const validIds = new Set(exercisesOf(module).map((exercise) => exercise.id))
    const done = [...new Set(value.filter((id): id is string => typeof id === 'string'))].filter(
      (id) => validIds.has(id),
    )
    if (done.length > 0) clean[module.id] = done
  }
  return clean
}

/**
 * Códigos de estudiante asignados por el colegio: FHR-01 a FHR-40.
 * Son un identificador local, no una credencial: viajan dentro del APK y
 * cualquiera puede leerlos. Ver AGENTS.md §14.
 */
export const STUDENT_CODES: readonly string[] = Array.from({ length: 40 }, (_, index) =>
  `FHR-${String(index + 1).padStart(2, '0')}`,
)

/** Quita espacios y pasa a mayúsculas para comparar contra la lista. */
export function normalizeStudentCode(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase()
}

export function isValidStudentCode(input: string): boolean {
  return STUDENT_CODES.includes(normalizeStudentCode(input))
}

