import { defineConfig } from '@vite-pwa/assets-generator/config'

// Genera los íconos de la app instalable a partir de public/icono.svg (el "$" blanco sobre verde).
// Para regenerarlos: npx pwa-assets-generator
// El dibujo ya llena todo el cuadrado de verde, así que el relleno extra también es verde.
const VERDE = '#1E5E3A'

export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    transparent: { sizes: [64, 192, 512], favicons: [[48, 'favicon.ico']], padding: 0 },
    maskable: { sizes: [512], padding: 0.3, resizeOptions: { background: VERDE } },
    apple: { sizes: [180], padding: 0.3, resizeOptions: { background: VERDE } },
  },
  images: ['public/icono.svg'],
})
