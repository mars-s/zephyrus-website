// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  server: { host: true }, // expose dev server on the LAN for phone testing
});
