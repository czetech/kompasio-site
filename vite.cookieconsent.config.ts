import { defineConfig } from "vite";
import { resolve } from "node:path";
import yaml from "@rollup/plugin-yaml";
import cssInjectedByJsPlugin from "vite-plugin-css-injected-by-js";

/**
 * Builds `src/lib/cookieconsent.ts` as a self-contained IIFE for the PHP
 * places app (deployed as its `frontend/assets/js/cookieconsent.js`).
 */
export default defineConfig({
  plugins: [yaml(), cssInjectedByJsPlugin()],
  build: {
    outDir: "dist-cookieconsent",
    lib: {
      entry: resolve(import.meta.dirname, "src/lib/cookieconsent.ts"),
      name: "CookieConsent",
      formats: ["iife"],
      fileName: () => "cookieconsent.js",
    },
    copyPublicDir: false,
  },
});
