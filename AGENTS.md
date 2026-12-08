# NumPlate — Guía para agentes

Calculadora numérica de matrículas españolas. Sitio **100 % estático** (Astro SSG + Vue 3 + Tailwind CSS 4), desplegado en Cloudflare Pages.

## Gestor de paquetes

Usa **Bun** (no npm ni pnpm). `packageManager` está fijado a `bun@1.4.5` y solo existe `bun.lock`. Instala con `bun install`.

## Comandos

| Comando             | Descripción                                    |
| ------------------- | ---------------------------------------------- |
| `bun run dev`       | Servidor de desarrollo (background: ver abajo) |
| `bun run build`     | Build estático → `dist/`                       |
| `bun run preview`   | Sirve `dist/` en local                         |
| `bun run typecheck` | `tsc --noEmit`                                 |

## Desarrollo

Para arrancar el dev server, usa modo background:

```
astro dev --background
```

Gestiona el servidor con `astro dev stop`, `astro dev status` y `astro dev logs`.

## Arquitectura y despliegue

- **Salida estática, sin adapter** (`output: "static"` en `astro.config.mjs`). No usa `@astrojs/cloudflare` ni `@astrojs/vercel`: se publica como carpeta de páginas.
- **URL canónica** (`site`) en `astro.config.mjs`, sobrescribible con `SITE_URL`.
- **SEO** centralizado en `src/layouts/Layout.astro`: `canonical`, Open Graph, Twitter Cards, `og:image` (`public/og.png`).
- `@astrojs/sitemap` genera el sitemap; `src/pages/robots.txt.ts` genera `robots.txt`.
- **Cloudflare Pages**: build `bun run build`, output `dist/`.

## Convenciones

- `src/domain/` → lógica de dominio (numerología, `Plate`).
- `src/application/` → casos de uso (orquestación).
- `src/adapters/` → puertos de infraestructura (OCR con tesseract.js).
- El OCR y todo el cálculo corren en el navegador; no hay backend en producción.

## Documentación

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using Tailwind](https://docs.astro.build/en/guides/styling/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
