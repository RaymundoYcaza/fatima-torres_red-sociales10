import { Preferences } from '@capacitor/preferences'
import { sanitizeProgress, type Progress } from './data/content'

/**
 * Clave de almacenamiento local. Mantener el sufijo de versión permite migrar
 * el formato en el futuro sin leer datos de una estructura anterior.
 */
export const PROGRESS_KEY = 'redsociales10.progress.v1'

/** Lee el progreso del dispositivo. Ante cualquier error devuelve progreso vacío. */
export async function loadProgress(): Promise<Progress> {
  try {
    const { value } = await Preferences.get({ key: PROGRESS_KEY })
    if (!value) return {}
    return sanitizeProgress(JSON.parse(value))
  } catch (error) {
    console.warn('No se pudo leer el progreso guardado.', error)
    return {}
  }
}

/** Guarda el progreso. Devuelve false si el dispositivo no pudo escribir. */
export async function saveProgress(progress: Progress): Promise<boolean> {
  try {
    await Preferences.set({ key: PROGRESS_KEY, value: JSON.stringify(progress) })
    return true
  } catch (error) {
    console.warn('No se pudo guardar el progreso.', error)
    return false
  }
}

/** Borra el progreso guardado en el dispositivo. */
export async function clearProgress(): Promise<void> {
  await Preferences.remove({ key: PROGRESS_KEY })
}
