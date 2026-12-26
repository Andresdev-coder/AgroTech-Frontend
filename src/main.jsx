import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Aplica el tema antes de dibujar, para que el login también respete el modo oscuro.
try {
  const { theme } = JSON.parse(localStorage.getItem('agrotech:settings') || '{}')
  document.documentElement.classList.toggle('dark', theme === 'dark')
} catch {
  document.documentElement.classList.remove('dark')
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
