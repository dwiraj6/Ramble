import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { RambleProvider } from './context/RambleContext.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RambleProvider>
      <App />
    </RambleProvider>
  </React.StrictMode>,
)
