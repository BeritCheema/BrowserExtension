import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig(() => {
  const isContent = process.env.BUILD_TARGET === 'content'
  // If we are building the content script we need to build it with IIFE b/c we need imports 
  if (isContent) {
    return {
      plugins: [react(), tailwindcss()],
      resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
      build: {
        outDir: 'build',
        emptyOutDir: false,
        rollupOptions: {
          input: path.resolve(__dirname, 'src/content/index.ts'),
          output: {
            format: 'iife',
            inlineDynamicImports: true,
            entryFileNames: 'content/index.js',
          },
        },
      },
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': path.resolve(__dirname, 'src') } },
    build: {
      outDir: 'build',
      emptyOutDir: true,
      rollupOptions: {
        input: {
          popup: 'index.html',
          background: 'src/background/index.ts',
          offscreen: 'src/offscreen/index.ts',
        },
        output: {
          format: 'es',
          entryFileNames: (chunk) => {
            if (chunk.name === 'background') return 'background/index.js'
            if (chunk.name === 'offscreen') return 'offscreen/index.js'
            return 'assets/[name]-[hash].js'
          },
          chunkFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },
    },
  }
})
