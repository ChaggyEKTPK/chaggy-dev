// @ts-check
import { defineConfig } from "astro/config";
import { loadEnv } from "vite";

import react from "@astrojs/react";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// En astro.config no existe import.meta.env: las variables se cargan con loadEnv.
// Si no hay .env (por ejemplo en CI), se usa el dominio de producción como fallback.
const mode = process.env.NODE_ENV ?? "development";
const { SITE_URL } = loadEnv(mode, process.cwd(), "");
const site = SITE_URL || "https://chaggy.dev";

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
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
});
