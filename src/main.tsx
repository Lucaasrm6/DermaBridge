import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/manrope'
import './styles/tokens.css'
import './styles/layout.css'
import './styles/components.css'
import './styles/camera.css'
import App from './App'
import {setupNative} from './native'

void setupNative()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
