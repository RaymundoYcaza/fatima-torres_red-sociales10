import { useEffect, useRef, useState, type FormEvent } from 'react'
import { IonContent, IonPage } from '@ionic/react'
import { AppHeader } from '../components/AppHeader'
import { isValidStudentCode, normalizeStudentCode } from '../data/content'

type Props = {
  onEnter: (studentCode: string) => void
}

export function EntryScreen({ onEnter }: Props) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [])

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = normalizeStudentCode(value)

    if (!code) {
      setError('Escribe tu código de estudiante.')
      inputRef.current?.focus()
      return
    }
    if (!isValidStudentCode(code)) {
      setError('El código debe estar entre FHR-01 y FHR-40.')
      inputRef.current?.focus()
      return
    }

    setError(null)
    onEnter(code)
  }

  return (
    <IonPage>
      <AppHeader title="RED-Sociales 10" />
      <IonContent>
        <main className="page entry">
          <h1>Ingresa tu código</h1>
          <p className="lead">Tu docente te entregó un código, por ejemplo FHR-01.</p>

          <form onSubmit={submit} noValidate>
            <label htmlFor="student-code">Código de estudiante</label>
            <input
              ref={inputRef}
              id="student-code"
              name="student-code"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={10}
              placeholder="FHR-01"
              value={value}
              onChange={(event) => {
                setValue(event.target.value)
                if (error) setError(null)
              }}
              className={`text-input ${error ? 'text-input--error' : ''}`}
              aria-invalid={error ? true : undefined}
              aria-describedby={`student-code-help${error ? ' student-code-error' : ''}`}
            />
            <p id="student-code-help" className="field-help">
              Va del FHR-01 al FHR-40.
            </p>
            {error ? (
              <p id="student-code-error" className="field-error" role="alert">
                {error}
              </p>
            ) : null}

            <button type="submit" className="primary-action">
              Entrar
            </button>
          </form>

          <p className="privacy-note">
            Tu código y tu avance se guardan solo en este dispositivo. No se envían a internet ni a
            otra persona.
          </p>
        </main>
      </IonContent>
    </IonPage>
  )
}
