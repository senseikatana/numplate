// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

import cloudflare from "@astrojs/cloudflare";
import vue from "@astrojs/vue";

// STATIC_BUILD=1 -> salida 100% estática (GitHub Pages), sin adapter Cloudflare
const isStaticBuild = process.env.STATIC_BUILD === "1";

// Default base '/' -> el sitio vive en la raíz del subdominio (numplate.senseikatana.com)
// y en localhost:4321/. GitHub Pages sobrescribe con ASTRO_BASE=/plate-numerology/.
export default defineConfig({
  base: process.env.ASTRO_BASE ?? "/",
  output: isStaticBuild ? "static" : "server",
  vite: {
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [tailwindcss()],
  },
  ...(isStaticBuild ? {} : { adapter: cloudflare() }),
  integrations: [vue()],
});
