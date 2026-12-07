import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import { App } from './App'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('No se encontró el contenedor raíz #root en index.html.')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
