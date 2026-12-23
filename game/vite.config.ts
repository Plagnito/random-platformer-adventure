import { defineConfig } from 'vite';

// base './' : la pièce est servie sous /a/<slug>/ — chemins relatifs obligatoires.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    outDir: '../dist', // à la racine du dépôt : c'est là que random.plagnito.com le cherche
    emptyOutDir: true,
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    allowedHosts: ['.e2b.app', 'localhost', '127.0.0.1'],
  },
});
