import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { precacheTotalBudget } from './src/offline/precacheBudget.js'

export const MAX_PRECACHE_FILE_SIZE_MB = 5
export const MAX_PRECACHE_TOTAL_MB = 50

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',

      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',

      injectManifest: {
        globPatterns: [
          '**/*.{js,css,html,ico,png,svg}',
          'audio/*.mp4',
          'images/*.{jpg,jpeg,png,webp}'
        ],
        maximumFileSizeToCacheInBytes: MAX_PRECACHE_FILE_SIZE_MB * 1024 * 1024,
        manifestTransforms: [precacheTotalBudget(MAX_PRECACHE_TOTAL_MB)]
      },
      manifest: false
    })
  ]
})
