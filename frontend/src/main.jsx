import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { ExplainModeProvider } from './utils/explainMode.jsx'
import { ThemeProvider } from './utils/theme.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ExplainModeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </ExplainModeProvider>
    </ThemeProvider>
  </StrictMode>,
)
