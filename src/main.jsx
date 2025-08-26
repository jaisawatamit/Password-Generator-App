import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App, { RecordsViewer } from './App.jsx'
// import react from "react"

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <div>
      <App />
      <RecordsViewer />
    </div>
  </StrictMode>,
)
