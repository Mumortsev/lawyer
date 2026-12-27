import { defineConfig } from 'astro/config';
import demo from './astro.config.mjs';

export default defineConfig({
  ...demo,
  base: '/',
  site: process.env.JURIST_ORIGIN || 'https://jurist93.example',
  outDir: './dist/standalone',
});
