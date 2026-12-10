// @ts-check
import { defineConfig } from "astro/config";
import { loadEnv } from "vite";

import react from "@astrojs/react";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// En astro.config no existe import.meta.env: las variables se cargan con loadEnv.
// Si no hay .env (por ejemplo en CI), se usa la URL pública de Cloudflare Pages
// como fallback. Cuando haya dominio propio, basta cambiar SITE_URL.
const mode = process.env.NODE_ENV ?? "development";
const { SITE_URL } = loadEnv(mode, process.cwd(), "");
const site = SITE_URL || "https://chaggy-dev.pages.dev";

// Pares de rutas con slug traducido, derivados de la fuente única de rutas
// (src/lib/routes-data.ts). astro.config.mjs no puede usar el alias "@/",
// así que se importa con ruta relativa; ese módulo no tiene imports en
// tiempo de ejecución, solo el tipo `Lang`.
import { localizedPairs } from "./src/lib/routes-data.ts";

// https://astro.build/config
export default defineConfig({
  site,
  i18n: {
    defaultLocale: "es",
    locales: ["es", "en"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  integrations: [
    react(),
    mdx(),
    sitemap({
      i18n: {
        defaultLocale: "es",
        // El schema de @astrojs/sitemap exige atributos de idioma válidos
        // (mín. 2 caracteres), no rutas: es -> "es", en -> "en".
        locales: { es: "es", en: "en" },
      },
      // El i18n del sitemap empareja por prefijo (/en/about ↔ /about), así que
      // no descubre /sobre-mi ↔ /en/about. Aquí se declaran los pares reales.
      serialize(item) {
        const path = new URL(item.url).pathname;
        const pair = localizedPairs.find((paths) => paths.includes(path));

        if (pair) {
          item.links = pair.map((href, index) => ({
            lang: index === 0 ? "es" : "en",
            url: new URL(href, site).href,
          }));
        }

        return item;
      },
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
