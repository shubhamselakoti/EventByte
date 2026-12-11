import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Dates are shown in the viewer's time zone, so tests must run in a known one
process.env.TZ = 'UTC';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
  },
  test: {
    environment: 'jsdom', // a simulated browser for rendering components
    setupFiles: './src/test/setup.js',
    css: false, // styling does not matter to behaviour tests
        coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx}'],
      // Tests themselves, test helpers and the two start-up files are not part of the product's logic
      exclude: ['src/**/*.test.{js,jsx}', 'src/test/**', 'src/main.jsx'],
      reporter: ['text', 'html'],
    },
  },
});