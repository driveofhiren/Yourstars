import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource/rozha-one/400.css'
import '@fontsource-variable/anek-latin'
import './styles/tokens.css'
import './styles/base.css'
import './styles/sky.css'
import './styles/pages.css'
import App from './App'
import { SessionProvider } from './lib/session'

createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
			<SessionProvider>
				<App />
			</SessionProvider>
		</BrowserRouter>
	</React.StrictMode>,
)
