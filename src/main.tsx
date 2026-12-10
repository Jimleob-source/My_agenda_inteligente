import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import { App } from './App'

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('No se encontró el contenedor raíz #root en index.html.')
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Ignorar fallos no bloqueantes al registrar el service worker
    })
  })
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
