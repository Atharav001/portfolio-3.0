import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { startLoader } from './lib/loader.js'

// tells theme.js the app booted, so its safety timer stands down
document.documentElement.dataset.app = 'on'
startLoader()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
