import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { IonAlert, IonContent, IonPage, IonSpinner, IonToast } from '@ionic/react'
import { AppHeader } from './components/AppHeader'
import { moduleById, type Progress } from './data/content'
import { HomeScreen } from './screens/HomeScreen'
import { ModuleScreen } from './screens/ModuleScreen'
import { StepScreen } from './screens/StepScreen'
import { clearProgress, loadProgress, saveProgress } from './storage'

type Screen =
  | { name: 'home' }
  | { name: 'module'; moduleId: string }
  | { name: 'step'; moduleId: string; stepIndex: number }

export default function App() {
  const [stack, setStack] = useState<Screen[]>([{ name: 'home' }])
  const [progress, setProgress] = useState<Progress>({})
  const [ready, setReady] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)

  useEffect(() => {
    let cancelled = false
    void loadProgress().then((stored) => {
      if (cancelled) return
      setProgress(stored)
      setReady(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // Botón físico "Atrás" de Android: recorre el historial y solo sale al inicio.
  const stackRef = useRef(stack)
  stackRef.current = stack

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const listener = CapacitorApp.addListener('backButton', () => {
      if (stackRef.current.length > 1) {
        setStack((prev) => prev.slice(0, -1))
      } else {
        void CapacitorApp.exitApp()
      }
    })
    return () => {
      void listener.then((handle) => handle.remove())
    }
  }, [])

  const screen = stack[stack.length - 1]

  // Al cambiar de pantalla, el foco pasa al título para lectores de pantalla.
  // Se hace en un frame aparte porque al desmontar el botón pulsado el
  // navegador devuelve el foco al body después del commit de React.
  const screenKey = JSON.stringify(screen)
  useEffect(() => {
    if (!ready) return
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('.page h1')
      heading?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [screenKey, ready])

  function goBack() {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
  }

  function openModule(moduleId: string) {
    setStack((prev) => [...prev, { name: 'module', moduleId }])
  }

  function openStep(moduleId: string, stepIndex: number) {
    setStack((prev) => [...prev, { name: 'step', moduleId, stepIndex }])
  }

  function nextStep() {
    if (screen.name !== 'step') return
    const module = moduleById(screen.moduleId)
    if (!module) {
      setStack([{ name: 'home' }])
      return
    }
    if (screen.stepIndex + 1 < module.steps.length) {
      setStack((prev) => [
        ...prev.slice(0, -1),
        { name: 'step', moduleId: screen.moduleId, stepIndex: screen.stepIndex + 1 },
      ])
    } else {
      goBack()
    }
  }

  function completeExercise(moduleId: string, exerciseId: string) {
    const done = progress[moduleId] ?? []
    if (done.includes(exerciseId)) return

    const next: Progress = { ...progress, [moduleId]: [...done, exerciseId] }
    setProgress(next)
    void saveProgress(next).then((ok) => {
      if (!ok) setSaveError(true)
    })
  }

  async function resetProgress() {
    try {
      await clearProgress()
    } catch (error) {
      console.warn('No se pudo borrar el progreso guardado.', error)
    }
    setProgress({})
  }

  if (!ready) {
    return (
      <IonPage>
        <AppHeader title="RED-Sociales 10" />
        <IonContent>
          <div className="page loading" role="status" aria-live="polite">
            <IonSpinner name="crescent" aria-hidden="true" />
            <p>Cargando tu avance…</p>
          </div>
        </IonContent>
      </IonPage>
    )
  }

  const activeModule = screen.name === 'home' ? undefined : moduleById(screen.moduleId)

  return (
    <>
      {screen.name === 'module' && activeModule ? (
        <ModuleScreen
          module={activeModule}
          progress={progress}
          onOpenStep={(stepIndex) => openStep(activeModule.id, stepIndex)}
          onBack={goBack}
        />
      ) : screen.name === 'step' && activeModule ? (
        <StepScreen
          module={activeModule}
          stepIndex={screen.stepIndex}
          progress={progress}
          onBack={goBack}
          onContinue={nextStep}
          onCompleteExercise={(exerciseId) => completeExercise(activeModule.id, exerciseId)}
        />
      ) : (
        <HomeScreen
          progress={progress}
          onOpenModule={openModule}
          onRequestReset={() => setConfirmReset(true)}
        />
      )}

      <IonAlert
        isOpen={confirmReset}
        header="¿Reiniciar el progreso?"
        message="Se borrarán los ejercicios completados de los dos módulos. Esta acción no se puede deshacer."
        buttons={[
          { text: 'Cancelar', role: 'cancel' },
          {
            text: 'Reiniciar',
            role: 'destructive',
            handler: () => {
              void resetProgress()
            },
          },
        ]}
        onDidDismiss={() => setConfirmReset(false)}
      />

      <IonToast
        isOpen={saveError}
        onDidDismiss={() => setSaveError(false)}
        duration={5000}
        color="danger"
        message="No se pudo guardar tu avance en este dispositivo."
      />
    </>
  )
}
