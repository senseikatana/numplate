# NumPlate

> Numerology calculator for Spanish license plates — **4 digits + 3 letters**, computed entirely in the browser.

**NumPlate** turns a Spanish vehicle registration plate (format `1234 ABC`) into a single numerological _number_. Both the manual entry and the photo/OCR path run 100% client-side: no plate data ever leaves the device.

---

## Table of contents

1. [Features](#features)
2. [How the number is calculated](#how-the-number-is-calculated)
3. [Tech stack](#tech-stack)
4. [Architecture](#architecture)
5. [Project structure](#project-structure)
6. [Getting started](#getting-started)
7. [Deployment — Cloudflare Pages](#deployment--cloudflare-pages)
8. [SEO & metadata](#seo--metadata)
9. [Configuration](#configuration)
10. [License](#license)

---

## Features

- **Manual entry** — type a plate (`9932AZG`) and compute its number instantly.
- **Random plate** — generate a valid plate with one click.
- **Photo / OCR** — upload or capture a photo of a plate; [tesseract.js](https://tesseract.projectnaptha.com) recognizes it on-device (Spanish model) and extracts the plate automatically.
- **Live result** — big number, EU-style plate rendering, and the analyzed plate text.
- **SEO-ready** — canonical URLs, Open Graph & Twitter Cards, sitemap, `robots.txt`, custom 404.
- **Zero backend** — static site, no server, no database in production.

---

## How the number is calculated

The numerology pipeline lives in `src/domain/calculation` and runs in three steps:

1. **Validate & normalize** (`PlateFactory`) — strip spaces, uppercase, and require exactly `4 digits + 3 letters` (`^\d{4}[A-Z]{3}$`). Invalid input raises `PlateFormatError`.

2. **Sum the digits** (`SumStrategy`) — only the **4 digits** are summed (letters are ignored).

   A **Rule of 9** decorator (`NineExclusionSumDecorator`) is applied first:
   - if the plate contains **more than one** `9`, _all_ nines are excluded from the sum;
   - if it contains **exactly one** `9`, that nine is summed normally.

3. **Reduce to a single digit** (`ReductionStrategy`) — the total is reduced to its **digital root** via repeated digit-summing until it is `< 10`.

> **Example** — plate `9932AZG`: digits `9, 9, 3, 2` → two nines are dropped → `3 + 2 = 5` → digital root `5`.

The final result is a `PlateReading { plate, sum, value }` where `sum` is the pre-reduction total and `value` is the final number.

---

## Tech stack

| Layer           | Technology                                                            |
| --------------- | --------------------------------------------------------------------- |
| Framework       | [Astro 7](https://astro.build) — SSG, 100% static output (no adapter) |
| UI islands      | [Vue 3](https://vuejs.org) (`<script setup>`)                         |
| Styling         | [Tailwind CSS 4](https://tailwindcss.com) via `@tailwindcss/vite`     |
| OCR             | [tesseract.js](https://tesseract.projectnaptha.com) (lazy-loaded)     |
| Sitemap         | `@astrojs/sitemap`                                                    |
| Package manager | [Bun](https://bun.sh) (`bun@1.4.5`)                                   |

---

## Architecture

The codebase follows a lightweight **Clean Architecture / hexagonal** style, with dependencies pointing inward:

```
┌──────────────────────────────────────────────┐
│  UI — Astro + Vue                             │
│  src/components · src/layouts · src/pages     │
│  (AppIsland.vue is the interactive island)    │
└─────────────────────┬────────────────────────┘
                      │  imports the composition root
┌─────────────────────▼────────────────────────┐
│  Application — src/application                │
│  Use cases · ports · composition root (DI)    │
└─────────┬──────────────────────┬─────────────┘
          │                      │  output port (OcrReader interface)
┌─────────▼──────────┐  ┌────────▼─────────────┐
│  Domain            │  │  Adapters            │
│  src/domain        │  │  src/adapters        │
│  Plate · Numerology│  │  TesseractOcrReader  │
└────────────────────┘  └──────────────────────┘
```

- **Domain** (`src/domain`) — pure business rules with no framework or I/O dependencies. Uses classic patterns: _Value Object_ (`Plate`), _Factory_ (`PlateFactory`), _Strategy_ (`SumStrategy`, `ReductionStrategy`), _Decorator_ (`NineExclusionSumDecorator`), _Facade_ (`NumerologyFacade`), and _Observer_ (`ResultBroadcaster`).
- **Application** (`src/application`) — use cases orchestrate the domain and broadcast results. The **composition root** (`container.ts`) wires singletons together (manual dependency injection).
- **Adapters** (`src/adapters`) — implement output ports. `TesseractOcrReader` adapts tesseract.js to the `OcrReader` port, so the domain never knows about tesseract or the DOM.
- **UI** — thin presentation layer that calls use cases and subscribes to `resultEvents`.

### Domain details

| Symbol                                       | Kind         | Responsibility                                                           |
| -------------------------------------------- | ------------ | ------------------------------------------------------------------------ |
| `Plate`                                      | Value object | Immutable 4-digit + 3-letter plate (`digits`, `letters`, `value`)        |
| `PlateFactory`                               | Factory      | Creates `Plate` from raw input; validates format; `random()`             |
| `PlateFormatError`                           | Error        | Thrown on invalid plate input                                            |
| `SumStrategy` / `DirectSumStrategy`          | Strategy     | Sums the plate digits                                                    |
| `NineExclusionSumDecorator`                  | Decorator    | Applies the Rule of 9 on top of any `SumStrategy`                        |
| `ReductionStrategy` / `DigitalRootReduction` | Strategy     | Reduces a number to its digital root                                     |
| `NumerologyFacade`                           | Facade       | One-call entry: `calculate(rawPlate) → PlateReading`                     |
| `ResultBroadcaster`                          | Observer     | Pub/sub of `CalculationEvent` (`calculated` · `failed` · `ocr-progress`) |

### Application details

| Symbol                    | Responsibility                                                               |
| ------------------------- | ---------------------------------------------------------------------------- |
| `CalculatePlateUseCase`   | Compute a plate's number and broadcast the result (`PlateReading             | null`) |
| `ScanPlateUseCase`        | OCR an image → extract plate candidate → delegate to `CalculatePlateUseCase` |
| `extractPlateCandidate()` | Finds the first `\d{4}[A-Z]{3}` substring in OCR text                        |
| `OcrReader` (port)        | Output-port interface for OCR with progress callbacks                        |
| `container.ts`            | Composition root exporting `calculatePlate`, `scanPlate`, `resultEvents`     |

---

## Project structure

```
numplate/
├── astro.config.mjs        # static output, site URL, sitemap + Vue + Tailwind
├── package.json            # Bun, scripts, dependencies
├── public/
│   ├── og.png              # social preview image (1200×630)
│   ├── favicon.ico / .svg
├── src/
│   ├── domain/
│   │   ├── plate/          # Plate, PlateFactory
│   │   ├── calculation/    # strategies, decorator, facade
│   │   ├── events/         # ResultBroadcaster (observer)
│   │   └── errors.ts
│   ├── application/
│   │   ├── CalculatePlateUseCase.ts
│   │   ├── ScanPlateUseCase.ts
│   │   ├── container.ts    # composition root
│   │   └── ports/          # OcrReader interface
│   ├── adapters/
│   │   └── TesseractOcrReader.ts
│   ├── components/
│   │   ├── AppIsland.vue   # main interactive island (manual + photo)
│   │   ├── Header.astro
│   │   └── Footer.astro
│   ├── layouts/
│   │   └── Layout.astro    # canonical, OG, Twitter, Google meta
│   └── pages/
│       ├── index.astro
│       ├── terms.astro
│       ├── privacy-policy.astro
│       ├── cookies-policy.astro
│       ├── 404.astro
│       └── robots.txt.ts
```

---

## Getting started

### Prerequisites

- [Bun](https://bun.sh) ≥ 1.4 (the only supported package manager — `packageManager` is pinned).

### Install

```bash
bun install
```

### Develop

```bash
bun run dev        # dev server → http://localhost:4321
```

> When scripting the dev server, prefer background mode: `astro dev --background`, then manage it with `astro dev stop | status | logs`.

### Build & preview

```bash
bun run build      # static build → dist/
bun run preview    # serve dist/ locally
bun run typecheck  # tsc --noEmit
```

---

## Deployment — Cloudflare Pages

The site is **static** (`output: "static"`, no adapter), so it deploys as a folder of pages.

1. Build: `bun run build` → `dist/`.
2. Connect this repository to a Cloudflare Pages project:
   - **Build command** — `bun run build`
   - **Output directory** — `dist`
   - **Package manager** — Bun (auto-detected from `bun.lock` / `packageManager`)

Production domain: **https://numplate.senseikatana.com**

---

## SEO & metadata

- **Canonical URL** — generated from `site` in `astro.config.mjs` (override with `SITE_URL`).
- **Open Graph / Twitter Cards** — emitted by `src/layouts/Layout.astro`, with an absolute `og:image` pointing to `public/og.png`.
- **Sitemap** — `@astrojs/sitemap` generates `sitemap-index.xml` at build time.
- **robots.txt** — generated by `src/pages/robots.txt.ts`, referencing the sitemap.
- **404** — `src/pages/404.astro` renders a branded not-found page.
- **Google Search Console** — optional `GOOGLE_SITE_VERIFICATION` env var renders the verification `<meta>` tag.

---

## Configuration

Environment variables:

| Variable                   | Purpose                                                     | Default                             |
| -------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| `SITE_URL`                 | Canonical base URL (used by canonical, sitemap, `og:image`) | `https://numplate.senseikatana.com` |
| `ASTRO_BASE`               | Base path (sub-directory deployments)                       | `/`                                 |
| `GOOGLE_SITE_VERIFICATION` | Google Search Console verification token                    | —                                   |

---

## License

[MIT](./LICENSE) © 2026 senseikatana - Sergio Jurado
