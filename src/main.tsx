import React from 'react'
import ReactDOM from 'react-dom/client'
import { App } from './app/App'
import { initSentry } from './shared/observability/sentry'
import './index.css'

initSentry()

const root = document.getElementById('root')
if (!root) {
  throw new Error('No se encontró el nodo #root')
}

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
