import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: false,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
      },
    },
  },
  optimizeDeps: {
    include: [
      'three',
      'p5',
      '@barba/core',
      '@theatre/core',
      'paper/dist/paper-core.js',
      'typed.js',
      'matter-js',
      'aos',
      'gsap',
      'lottie-web',
      'motion',
      'swiper',
    ],
  },
});
