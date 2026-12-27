import { defineConfig } from 'astro/config';
import demo from './astro.config.mjs';

export default defineConfig({
  ...demo,
  base: '/',
  site: process.env.GAS_ORIGIN || 'https://gas-jurist93.example',
  outDir: './dist/standalone',
});
