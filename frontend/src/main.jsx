import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Apply the saved theme before the first paint to avoid a flash.
try {
  if (localStorage.getItem('apiwatch-theme') === 'dark') {
    document.documentElement.classList.add('dark')
  }
} catch {
  // Storage can be blocked; the light theme is used.
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)