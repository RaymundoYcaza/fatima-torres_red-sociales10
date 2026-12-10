import { useEffect, useRef, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App as CapacitorApp } from '@capacitor/app'
import { IonAlert, IonContent, IonPage, IonSpinner, IonToast } from '@ionic/react'
import { AppHeader } from './components/AppHeader'
import { moduleById, type Progress } from './data/content'
import { EntryScreen } from './screens/EntryScreen'
import { HomeScreen } from './screens/HomeScreen'
import { ModuleScreen } from './screens/ModuleScreen'
import { StepScreen } from './screens/StepScreen'
import { clearSession, loadSession, saveSession, type Session } from './storage'

type Screen =
  | { name: 'home' }
  | { name: 'module'; moduleId: string }
  | { name: 'step'; moduleId: string; stepIndex: number }

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [stack, setStack] = useState<Screen[]>([{ name: 'home' }])
  const [ready, setReady] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [confirmChange, setConfirmChange] = useState(false)

  useEffect(() => {
    let cancelled = false
    void loadSession().then((stored) => {
      if (cancelled) return
      setSession(stored)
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
  const hasSession = session !== null

  // Al cambiar de pantalla, el foco pasa al título para lectores de pantalla.
  // Se hace en un frame aparte porque al desmontar el botón pulsado el
  // navegador devuelve el foco al body después del commit de React.
  const screenKey = JSON.stringify(screen)
  useEffect(() => {
    if (!ready || !hasSession) return
    const frame = requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('.page h1')
      heading?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [screenKey, ready, hasSession])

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

  function persist(next: Session) {
    setSession(next)
    void saveSession(next).then((ok) => {
      if (!ok) setSaveError(true)
    })
  }

  function enterSession(studentCode: string) {
    persist({ studentCode, progress: {} })
    setStack([{ name: 'home' }])
  }

  function completeExercise(moduleId: string, exerciseId: string) {
    if (!session) return
    const done = session.progress[moduleId] ?? []
    if (done.includes(exerciseId)) return

    persist({
      ...session,
      progress: { ...session.progress, [moduleId]: [...done, exerciseId] },
    })
  }

  async function resetProgress() {
    if (!session) return
    // Se conserva el código y se borran solo los ejercicios completados.
    persist({ studentCode: session.studentCode, progress: {} })
  }

  async function changeStudent() {
    try {
      await clearSession()
    } catch (error) {
      console.warn('No se pudo cerrar la sesión.', error)
    }
    setSession(null)
    setStack([{ name: 'home' }])
  }

  if (!ready) {
    return (
      <IonPage>
        <AppHeader title="RED-Sociales 10" />
        <IonContent>
          <div className="page loading" role="status" aria-live="polite">
            <IonSpinner name="crescent" aria-hidden="true" />
            <p>Cargando…</p>
          </div>
        </IonContent>
      </IonPage>
    )
  }

  if (!session) {
    return (
      <>
        <EntryScreen onEnter={enterSession} />
        <IonToast
          isOpen={saveError}
          onDidDismiss={() => setSaveError(false)}
          duration={5000}
          color="danger"
          message="No se pudo guardar tu código en este dispositivo."
        />
      </>
    )
  }

  const activeModule = screen.name === 'home' ? undefined : moduleById(screen.moduleId)
  const progress: Progress = session.progress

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
          studentCode={session.studentCode}
          onOpenModule={openModule}
          onRequestReset={() => setConfirmReset(true)}
          onRequestChangeStudent={() => setConfirmChange(true)}
        />
      )}

      <IonAlert
        isOpen={confirmReset}
        header="¿Reiniciar el progreso?"
        message={`Se borrarán los ejercicios completados de ${session.studentCode} en este dispositivo. Esta acción no se puede deshacer.`}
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

      <IonAlert
        isOpen={confirmChange}
        header="¿Cambiar de estudiante?"
        message={`Se cerrará la sesión de ${session.studentCode} y se borrará su avance de este dispositivo. Esta acción no se puede deshacer.`}
        buttons={[
          { text: 'Cancelar', role: 'cancel' },
          {
            text: 'Cambiar',
            role: 'destructive',
            handler: () => {
              void changeStudent()
            },
          },
        ]}
        onDidDismiss={() => setConfirmChange(false)}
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
