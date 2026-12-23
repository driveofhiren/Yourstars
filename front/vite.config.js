import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
	plugins: [react()],
	// Capacitor (Android) and Vercel both read the site from build/.
	build: { outDir: 'build', chunkSizeWarningLimit: 700 },
	server: { port: 3006 },
})
