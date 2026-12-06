import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    tailwindcss(),
    // App instalable (PWA): la "ficha" de la app (manifest) y un service worker que guarda
    // los archivos en el celular, así abre aunque no haya señal. Al publicar una versión
    // nueva se actualiza sola (autoUpdate) la próxima vez que se abre.
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Gastos de Pepe',
        short_name: 'Gastos',
        description: 'Planificar y controlar los gastos de cada mes',
        lang: 'es-AR',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#1E5E3A',
        background_color: '#F6F5F1',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Se guardan todos los archivos de la app, también la fuente Inter y los íconos
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2}'],
        // Cualquier dirección de la app (ej. /fijos) abre index.html, también sin conexión.
        // Las de /__/ son de Firebase (login): esas no se tocan.
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/__\//],
      },
    }),
  ],
  build: {
    // Firebase solo ya pesa ~650 kB (no se puede achicar más): el aviso de "más de 500 kB" no ayuda
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Las librerías van en archivos aparte de nuestro código. Casi nunca cambian, así que
        // al publicar una versión nueva el celular solo descarga de nuevo lo que sí cambió.
        codeSplitting: {
          groups: [
            // [\\/]: la barra de las carpetas, "/" o "\" (Windows)
            { name: 'firebase', test: /node_modules[\\/](@firebase|firebase|re2js)[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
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
