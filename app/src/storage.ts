import { Preferences } from '@capacitor/preferences'
import {
  isValidStudentCode,
  normalizeStudentCode,
  sanitizeProgress,
  type Progress,
} from './data/content'

/**
 * Clave de la sesión local. Guarda un solo estudiante activo por dispositivo:
 * es el mínimo dato necesario y evita acumular avances de varios menores.
 * El sufijo de versión permite migrar el formato en el futuro.
 */
export const SESSION_KEY = 'redsociales10.session.v2'

export type Session = {
  studentCode: string
  progress: Progress
}

/** Convierte el JSON leído en una sesión confiable o devuelve null. */
export function sanitizeSession(raw: unknown): Session | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null

  const { studentCode, progress } = raw as Record<string, unknown>
  if (typeof studentCode !== 'string' || !isValidStudentCode(studentCode)) return null

  return {
    studentCode: normalizeStudentCode(studentCode),
    progress: sanitizeProgress(progress),
  }
}

/** Lee la sesión guardada. Ante cualquier error devuelve null (pide código). */
export async function loadSession(): Promise<Session | null> {
  try {
    const { value } = await Preferences.get({ key: SESSION_KEY })
    if (!value) return null
    return sanitizeSession(JSON.parse(value))
  } catch (error) {
    console.warn('No se pudo leer la sesión guardada.', error)
    return null
  }
}

/** Guarda la sesión. Devuelve false si el dispositivo no pudo escribir. */
export async function saveSession(session: Session): Promise<boolean> {
  try {
    await Preferences.set({ key: SESSION_KEY, value: JSON.stringify(session) })
    return true
  } catch (error) {
    console.warn('No se pudo guardar la sesión.', error)
    return false
  }
}

/** Cierra la sesión y borra el avance asociado a ese código. */
export async function clearSession(): Promise<void> {
  await Preferences.remove({ key: SESSION_KEY })
}
