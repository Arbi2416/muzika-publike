import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  // `../perbashket` rri jashtë kësaj dosjeje dhe importohet drejtpërdrejt.
  server: { fs: { allow: ['..'] } },
});
