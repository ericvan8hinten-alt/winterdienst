import { resolve } from 'node:path'
import { defineConfig } from 'vite'

// GitHub Pages serviert die App unter /winterdienst/
export default defineConfig({
  base: process.env.VITE_BASE ?? '/winterdienst/',
  build: {
    rollupOptions: {
      input: {
        app: resolve(import.meta.dirname, 'index.html'),
        backoffice: resolve(import.meta.dirname, 'backoffice.html'),
      },
    },
  },
})
