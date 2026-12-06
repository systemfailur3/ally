import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import electron from 'vite-plugin-electron/simple'

// `npm run dev:web` sets ALLY_WEB=1: the UI runs in a normal browser tab, no Electron.
const web = process.env.ALLY_WEB === '1'

export default defineConfig({
  plugins: [
    react(),
    ...(web
      ? []
      : [electron({
          main: { entry: 'electron/main.ts' },
          preload: { input: 'electron/preload.ts' },
          renderer: {},
        })]),
  ],
  server: {
    port: 5173,
    strictPort: true,
  },
  clearScreen: false,
})
