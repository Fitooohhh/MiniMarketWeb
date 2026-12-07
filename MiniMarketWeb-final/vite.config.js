import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import basicSsl from '@vitejs/plugin-basic-ssl'
import { loadEnv } from 'vite'
import { assistantApiPlugin } from './server/viteAssistantApi.js'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [react(), basicSsl(), assistantApiPlugin(env)],
  server: {
    // El entorno de pruebas usa un puerto fijo diferente para evitar confundir
    // sus datos con los del entorno real (.env.local).
    port: mode === 'test' ? 3010 : 3000,
    strictPort: true,
    open: '/login'
  },
  test: {
    globals: true,
    environment: 'jsdom',
    // 🟢 Quitamos setupFiles por completo para saltarnos el bug de Windows
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/main.jsx', 'src/index.css']
    }
  },
  }
})
