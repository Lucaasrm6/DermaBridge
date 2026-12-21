import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource-variable/manrope'
import './styles/style.css'
import './styles/welcome.css'
import './styles/mobile.css'
import './styles/journal.css'
import './styles/polish.css'
import App from './App'
import {setupNative} from './native'

void setupNative()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
