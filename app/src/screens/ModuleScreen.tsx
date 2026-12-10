import { IonContent, IonPage } from '@ionic/react'
import { AppHeader } from '../components/AppHeader'
import { DraftNotice, ProgressPanel } from '../components/Progress'
import {
  completedIn,
  exercisesOf,
  isExerciseDone,
  type Progress,
  type StudyModule,
} from '../data/content'

type Props = {
  module: StudyModule
  progress: Progress
  onOpenStep: (stepIndex: number) => void
  onBack: () => void
}

function stepKindLabel(kind: 'read' | 'exercise', label?: string): string {
  if (kind === 'exercise') return 'Ejercicio'
  return label ?? 'Explicación'
}

export function ModuleScreen({ module, progress, onOpenStep, onBack }: Props) {
  const total = exercisesOf(module).length
  const done = completedIn(progress, module)

  const firstPending = module.steps.findIndex(
    (step) => step.kind === 'exercise' && !isExerciseDone(progress, module.id, step.id),
  )
  // Sin avance se empieza por el primer paso (la explicación). Con avance se
  // retoma en el primer ejercicio pendiente y, si ya está todo, se repasa.
  const continueIndex = done === 0 || firstPending === -1 ? 0 : firstPending
  const allDone = done >= total

  return (
    <IonPage>
      <AppHeader title={module.title} onBack={onBack} />
      <IonContent>
        <main className="page">
          <h1 tabIndex={-1}>{module.title}</h1>
          <p className="lead">{module.subtitle}</p>

          <section className="panel" aria-labelledby="avance-modulo">
            <h2 id="avance-modulo">Avance del módulo</h2>
            <ProgressPanel done={done} total={total} label={`Avance de ${module.title}`} />
          </section>

          <button type="button" className="primary-action" onClick={() => onOpenStep(continueIndex)}>
            {done === 0 ? 'Comenzar módulo' : allDone ? 'Repasar desde el inicio' : 'Continuar'}
          </button>

          <h2 className="section-heading">Pasos</h2>
          <ol className="step-list">
            {module.steps.map((step, index) => {
              const kind = stepKindLabel(step.kind, step.kind === 'read' ? step.label : undefined)
              const title = step.kind === 'read' ? step.title : step.question
              const finished =
                step.kind === 'exercise' && isExerciseDone(progress, module.id, step.id)

              return (
                <li key={step.kind === 'exercise' ? step.id : `${module.id}-read-${index}`}>
                  <button
                    type="button"
                    className={`step-item ${finished ? 'step-item--done' : ''}`}
                    onClick={() => onOpenStep(index)}
                    aria-label={`${kind}: ${title}. Paso ${index + 1} de ${module.steps.length}.${finished ? ' Completado.' : ''}`}
                  >
                    <span className="step-item__kind">
                      {kind} · Paso {index + 1} de {module.steps.length}
                    </span>
                    <span className="step-item__title">{title}</span>
                    {finished ? <span className="badge badge--done">Completado</span> : null}
                  </button>
                </li>
              )
            })}
          </ol>

          <DraftNotice />
        </main>
      </IonContent>
    </IonPage>
  )
}
