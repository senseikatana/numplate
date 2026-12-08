// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";

import cloudflare from "@astrojs/cloudflare";
import vue from "@astrojs/vue";

// STATIC_BUILD=true -> salida 100% estática (GitHub Pages), sin adapter Cloudflare.
// process.env siempre devuelve strings, así que se parsea a booleano.
const isStaticBuild = ["true", "1", "yes", "on"].includes(
  (process.env.STATIC_BUILD ?? "").trim().toLowerCase(),
);

// Default base '/' -> el sitio vive en la raíz del subdominio (numplate.senseikatana.com)
// y en localhost:4321/. GitHub Pages sobrescribe con ASTRO_BASE=/plate-numerology/.
export default defineConfig({
  base: process.env.ASTRO_BASE ?? "/",
  output: isStaticBuild ? "static" : "server",
  // El sitio no usa imágenes (astro:assets) ni sesiones. Sin esto, @astrojs/cloudflare
  // genera automáticamente los bindings "IMAGES" (Cloudflare Images) y "SESSION" (KV),
  // que requieren aprovisionamiento en la cuenta y rompen el deploy.
  session: false,
  vite: {
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [tailwindcss()],
  },
  ...(isStaticBuild
    ? {}
    : { adapter: cloudflare({ imageService: "compile" }) }),
  integrations: [vue()],
});
