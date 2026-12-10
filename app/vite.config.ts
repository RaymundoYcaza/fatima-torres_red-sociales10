import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base: './'` mantiene las rutas relativas para que la WebView de Android
// cargue los recursos desde el APK sin depender de un servidor.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
