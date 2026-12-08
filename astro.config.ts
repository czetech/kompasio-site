import solidJs from "@astrojs/solid-js";
import tailwindcss from "@tailwindcss/vite";
import yaml from "@rollup/plugin-yaml";
import { defineConfig } from "astro/config";

export default defineConfig({
  outDir: "dist-astro",
  trailingSlash: "never",
  // Astro 7 defaults to JSX-style whitespace stripping between inline
  // elements; keep the previous behaviour so rendering stays identical.
  compressHTML: true,
  integrations: [solidJs()],
  vite: {
    plugins: [tailwindcss(), yaml()],
  },
});
