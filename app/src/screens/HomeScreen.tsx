import { IonContent, IonPage } from '@ionic/react'
import { AppHeader } from '../components/AppHeader'
import { DraftNotice, ProgressPanel } from '../components/Progress'
import {
  completedIn,
  completedTotal,
  exercisesOf,
  modules,
  totalExercises,
  type Progress,
} from '../data/content'

type Props = {
  progress: Progress
  studentCode: string
  onOpenModule: (moduleId: string) => void
  onRequestReset: () => void
  onRequestChangeStudent: () => void
}

function moduleStatus(done: number, total: number): string {
  if (done === 0) return 'Sin empezar'
  if (done >= total) return 'Completado'
  return 'En curso'
}

export function HomeScreen({
  progress,
  studentCode,
  onOpenModule,
  onRequestReset,
  onRequestChangeStudent,
}: Props) {
  const doneTotal = completedTotal(progress)

  return (
    <IonPage>
      <AppHeader title="RED-Sociales 10" />
      <IonContent>
        <main className="page">
          <h1 tabIndex={-1}>Repaso de Estudios Sociales</h1>
          <p className="lead">Décimo año de Educación General Básica</p>

          <p className="student-chip">
            Código de estudiante: <strong>{studentCode}</strong>
          </p>

          <section className="panel" aria-labelledby="avance-heading">
            <h2 id="avance-heading">Tu avance</h2>
            <ProgressPanel done={doneTotal} total={totalExercises} label="Avance general" />
          </section>

          <section aria-labelledby="modulos-heading">
            <h2 id="modulos-heading" className="section-heading">
              Módulos
            </h2>
            <ul className="module-list">
              {modules.map((module) => {
                const total = exercisesOf(module).length
                const done = completedIn(progress, module)
                return (
                  <li key={module.id}>
                    <button
                      type="button"
                      className="module-card"
                      onClick={() => onOpenModule(module.id)}
                      aria-label={`Abrir el módulo ${module.title}. ${module.subtitle}. ${done} de ${total} ejercicios completados, ${moduleStatus(done, total)}.`}
                    >
                      <span className="module-card__title">{module.title}</span>
                      <span className="module-card__subtitle">{module.subtitle}</span>
                      <span className="module-card__meta">
                        <span>
                          {done} de {total} ejercicios
                        </span>
                        <span
                          className={`badge ${done > 0 && done >= total ? 'badge--done' : ''}`}
                        >
                          {moduleStatus(done, total)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <p className="offline-note">
            Funciona sin conexión. Tu avance se guarda solamente en este dispositivo.
          </p>

          <DraftNotice />

          <div className="reset-zone">
            <button type="button" className="secondary-action" onClick={onRequestChangeStudent}>
              Cambiar de estudiante
            </button>
            <button type="button" className="danger-action" onClick={onRequestReset}>
              Reiniciar progreso
            </button>
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
