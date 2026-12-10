import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base: './'` mantiene las rutas relativas para que la WebView de Android
// cargue los recursos desde el APK sin depender de un servidor.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    host: true,
    port: 5173,
    // Vite rechaza peticiones cuyo Host no reconoce (protección contra DNS
    // rebinding). El túnel de Cloudflare llega con el dominio público, así que
    // hay que autorizarlo explícitamente. Solo afecta al servidor de desarrollo.
    allowedHosts: ['redsociales10.bisstox.com', '.bisstox.com'],
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: ['redsociales10.bisstox.com', '.bisstox.com'],
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
