// @ts-check
import { defineConfig } from "astro/config";
import tailwindcss from "@tailwindcss/vite";
import vue from "@astrojs/vue";
import sitemap from "@astrojs/sitemap";

// URL canónica del sitio: necesaria para que canonical, sitemap y og:image
// se generen con URLs absolutas. Sobrescríbela con SITE_URL si hace falta.
const site = process.env.SITE_URL ?? "https://numplate.senseikatana.com";

// El sitio es 100% estático: sin adapter (Cloudflare/Vercel), publica una
// carpeta de páginas que Vercel sirve directamente como sitio estático.
export default defineConfig({
  site,
  base: process.env.ASTRO_BASE ?? "/",
  output: "static",
  vite: {
    resolve: {
      tsconfigPaths: true,
    },
    plugins: [tailwindcss()],
  },
  integrations: [vue(), sitemap()],
});
