import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  outDir: './dist/demo',
  site: 'https://mumortsev.github.io',
  base: '/lawyer/gas/',
  devToolbar: { enabled: false },
  vite: {
    build: {
      rolldownOptions: {
        output: {
          comments: { legal: true },
        },
      },
    },
  },
});
