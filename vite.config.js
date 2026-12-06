import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // Al publicar (npm run build), los datos de la planilla para importar (carpeta importacion/,
      // con montos personales) se reemplazan por una lista vacía: nunca quedan dentro de la app.
      ...(command === 'build'
        ? [{ find: '@/lib/datosImportacion', replacement: path.resolve(import.meta.dirname, './src/lib/datosImportacionVacio.js') }]
        : []),
      // "@/" apunta a src/ para no escribir rutas como "../../components"
      { find: '@', replacement: path.resolve(import.meta.dirname, './src') },
    ],
  },
}))
