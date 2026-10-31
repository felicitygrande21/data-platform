import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      // ES module safe: no require('path') and no __dirname
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
