import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    // Windows can lock large recordings and packaged files while copying them.
    // Only the processed art under public/ is consumed by the running game.
    watch: {ignored: ['**/design/**', '**/releases/**', '**/output/**', '**/art-source/**', '**/*.zip', '**/心动阈值.html*']}
  },
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: {output:{inlineDynamicImports:true}}
  }
})
