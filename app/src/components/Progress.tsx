import { IonProgressBar } from '@ionic/react'
import { CONTENT_STATUS } from '../data/content'

/** Aviso obligatorio: el contenido pedagógico aún no está validado por la docente. */
export function DraftNotice() {
  if (!CONTENT_STATUS.isDraft) return null
  return (
    <p className="draft-notice" role="note">
      <strong>Borrador.</strong> {CONTENT_STATUS.note}
    </p>
  )
}

type ProgressProps = {
  done: number
  total: number
  /** Sustantivo para el texto accesible, por ejemplo "Avance general". */
  label: string
}

/** Barra de avance con texto visible y etiqueta accesible. */
export function ProgressPanel({ done, total, label }: ProgressProps) {
  const value = total > 0 ? done / total : 0
  const summary = `${label}: ${done} de ${total} ejercicios completados`

  return (
    <div className="progress">
      <p className="progress-text">
        {done} de {total} ejercicios completados
      </p>
      <IonProgressBar value={value} aria-label={summary} />
    </div>
  )
}
