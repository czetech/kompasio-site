/// <reference types="vitest/config" />
import { getViteConfig } from "astro/config";

// Astro's Vite setup, so tests resolve `~/` and compile Solid components the way
// the site does.
export default getViteConfig({
  test: {
    include: ["test/**/*.test.ts"],
  },
});
