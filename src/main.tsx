import React from 'react'
import ReactDOM from 'react-dom/client'

import '@fontsource/manrope/400.css'
import '@fontsource/manrope/500.css'
import '@fontsource/manrope/600.css'
import '@fontsource/manrope/700.css'
import '@fontsource/libre-caslon-text/400.css'
import '@fontsource/libre-caslon-text/700.css'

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
