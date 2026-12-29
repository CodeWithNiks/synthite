import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The production build is served from http://3.7.77.174/uws_synthite_fc/ (a sub-folder),
// so built files and routes must start with that path. Local `npm run dev` stays at "/".
export const APP_BASE = '/uws_synthite_fc/';

export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? APP_BASE : '/',
  plugins: [react()],
  server: {
    port: 8000,
    open: false,
  },
}));
