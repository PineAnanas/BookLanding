// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://pineananas.github.io',
  // GitHub Pages serves the site under /BookLanding/ — the deploy
  // workflow sets DEPLOY_BASE; local dev stays at /
  base: process.env.DEPLOY_BASE ?? '/',
});
