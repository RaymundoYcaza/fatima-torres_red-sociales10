import { IonButton, IonButtons, IonHeader, IonTitle, IonToolbar } from '@ionic/react'

type Props = {
  title: string
  onBack?: () => void
}

/** Encabezado común. Cuando hay `onBack`, muestra un botón "Atrás" de 44 px mínimo. */
export function AppHeader({ title, onBack }: Props) {
  return (
    <IonHeader className="app-header">
      <IonToolbar>
        {onBack ? (
          <IonButtons slot="start">
            <IonButton
              fill="clear"
              color="light"
              className="header-back"
              onClick={onBack}
              aria-label="Volver a la pantalla anterior"
            >
              <span aria-hidden="true">←</span> Atrás
            </IonButton>
          </IonButtons>
        ) : null}
        <IonTitle>{title}</IonTitle>
      </IonToolbar>
    </IonHeader>
  )
}
