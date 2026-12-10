import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { IonApp, setupIonicReact } from '@ionic/react'

import '@ionic/react/css/core.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'

import './styles.css'
import App from './App'

setupIonicReact()

const container = document.getElementById('root')
if (!container) throw new Error('No se encontró el contenedor #root.')

createRoot(container).render(
  <StrictMode>
    <IonApp>
      <App />
    </IonApp>
  </StrictMode>,
)
