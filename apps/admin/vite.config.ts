import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const { VITE_API_ORIGIN } = loadEnv(mode, process.cwd(), 'VITE_')
  return {
    plugins: [react(), tailwindcss()],
    preview: {
      proxy: {
        '/api/v1': {
          target: VITE_API_ORIGIN || 'http://127.0.0.1:4000',
          changeOrigin: true,
        },
      },
    },
  }
})
