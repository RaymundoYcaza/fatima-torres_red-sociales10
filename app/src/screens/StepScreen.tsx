import { useEffect, useRef, useState } from 'react'
import { IonContent, IonPage } from '@ionic/react'
import { AppHeader } from '../components/AppHeader'
import {
  exercisesOf,
  isExerciseDone,
  type ExerciseStep,
  type Progress,
  type StudyModule,
} from '../data/content'

type Props = {
  module: StudyModule
  stepIndex: number
  progress: Progress
  onBack: () => void
  onContinue: () => void
  onCompleteExercise: (exerciseId: string) => void
}

function ExerciseView({
  step,
  number,
  total,
  alreadyDone,
  onContinue,
  onComplete,
}: {
  step: ExerciseStep
  number: number
  total: number
  alreadyDone: boolean
  onContinue: () => void
  onComplete: () => void
}) {
  const [selected, setSelected] = useState<number | null>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const answered = selected !== null
  const isCorrect = selected === step.answer

  useEffect(() => {
    if (answered) feedbackRef.current?.focus()
  }, [answered])

  function choose(index: number) {
    if (answered) return
    setSelected(index)
    if (index === step.answer) onComplete()
  }

  function retry() {
    setSelected(null)
  }

  return (
    <>
      <p className="eyebrow">
        Ejercicio {number} de {total}
        {alreadyDone ? ' · completado' : ''}
      </p>
      <h1 tabIndex={-1}>{step.question}</h1>
      <p className="hint">Elige una opción.</p>

      <ul className="options">
        {step.options.map((option, index) => {
          const isAnswer = index === step.answer
          const isSelected = selected === index
          const state = !answered
            ? ''
            : isAnswer
              ? 'option--correct'
              : isSelected
                ? 'option--wrong'
                : 'option--muted'

          const mark = !answered
            ? ''
            : isAnswer
              ? 'Correcta'
              : isSelected
                ? 'Tu respuesta'
                : ''

          return (
            <li key={option}>
              <button
                type="button"
                className={`option ${state}`}
                onClick={() => choose(index)}
                disabled={answered}
                aria-label={`${String.fromCharCode(65 + index)}, ${option}${mark ? `. ${mark}.` : ''}`}
              >
                <span className="option__letter" aria-hidden="true">
                  {String.fromCharCode(65 + index)}
                </span>
                <span className="option__text">{option}</span>
                {mark ? <span className="option__mark">{isAnswer ? '✓ ' : '✗ '}{mark}</span> : null}
              </button>
            </li>
          )
        })}
      </ul>

      <div
        ref={feedbackRef}
        tabIndex={-1}
        role="status"
        aria-live="polite"
        className={`feedback ${!answered ? 'feedback--idle' : isCorrect ? 'feedback--correct' : 'feedback--wrong'}`}
      >
        {!answered ? null : (
          <>
            <p className="feedback-title">
              {isCorrect ? '¡Respuesta correcta!' : 'Todavía no es la respuesta correcta.'}
            </p>
            <p>{step.explanation}</p>
            {isCorrect ? (
              <button type="button" className="primary-action" onClick={onContinue}>
                Continuar
              </button>
            ) : (
              <>
                <p className="feedback-hint">
                  Lee la explicación y vuelve a intentarlo: ahí está el criterio de la respuesta.
                </p>
                <button type="button" className="secondary-action" onClick={retry}>
                  Reintentar
                </button>
              </>
            )}
          </>
        )}
      </div>
    </>
  )
}

export function StepScreen({
  module,
  stepIndex,
  progress,
  onBack,
  onContinue,
  onCompleteExercise,
}: Props) {
  const step = module.steps[stepIndex]

  if (!step) {
    return (
      <IonPage>
        <AppHeader title={module.title} onBack={onBack} />
        <IonContent>
          <main className="page">
            <h1 tabIndex={-1}>Este paso ya no existe.</h1>
            <p className="lead">Vuelve al módulo para continuar.</p>
            <button type="button" className="primary-action" onClick={onBack}>
              Volver al módulo
            </button>
          </main>
        </IonContent>
      </IonPage>
    )
  }

  return (
    <IonPage>
      <AppHeader title={module.title} onBack={onBack} />
      <IonContent>
        <main className="page">
          {step.kind === 'read' ? (
            <>
              <p className="eyebrow">{step.label ?? 'Explicación'}</p>
              <h1 tabIndex={-1}>{step.title}</h1>
              <div className="prose">
                {step.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              <button type="button" className="primary-action" onClick={onContinue}>
                Continuar
              </button>
            </>
          ) : (
            <ExerciseView
              key={step.id}
              step={step}
              number={exercisesOf(module).findIndex((exercise) => exercise.id === step.id) + 1}
              total={exercisesOf(module).length}
              alreadyDone={isExerciseDone(progress, module.id, step.id)}
              onContinue={onContinue}
              onComplete={() => onCompleteExercise(step.id)}
            />
          )}
          <p className="step-counter">
            Paso {stepIndex + 1} de {module.steps.length}
          </p>
        </main>
      </IonContent>
    </IonPage>
  )
}
