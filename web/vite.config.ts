import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Rutas relativas: así la web funciona en cualquier carpeta o servidor.
  base: './',
});
