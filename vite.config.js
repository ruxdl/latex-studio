import { defineConfig } from 'vite';

export default defineConfig({
  root: 'src',
  build: {
    outDir: '../public',
    emptyOutDir: true,
  },
  server: {
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3456',
        ws: true,
      },
      '/pdf': 'http://localhost:3456',
      '/upload-image': 'http://localhost:3456',
      '/api': 'http://localhost:3456',
      '/login': 'http://localhost:3456',
    },
  },
});
