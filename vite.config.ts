import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

const page = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Trois pages, une par public. Les chemins sont relatifs (`base: './'`) pour que
// le site marche aussi bien sur GitHub Pages (sous /portfolio/) qu'en local.
const pages = {
  main: page('./index.html'),
  recruteurs: page('./recruteurs/index.html'),
  clients: page('./clients/index.html'),
}

export default defineConfig({
  base: './',
  plugins: [react()],
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react/jsx-runtime',
      'react/jsx-dev-runtime',
      'three',
      'lucide-react',
      'qrcode-generator',
    ],
  },
  build: {
    rolldownOptions: { input: pages },
    chunkSizeWarningLimit: 900,
  },
})
