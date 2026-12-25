import '@fontsource-variable/geist-mono/wght.css'
import '@fontsource-variable/host-grotesk/wght.css'
import '@fontsource-variable/red-hat-display/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
