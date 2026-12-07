export const languages = {
  es: "Español",
  en: "English",
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = "es";

// Solo etiquetas de interfaz: el contenido personal sigue pendiente (ver README).
const es = {
  "site.name": "Chaggy",
  "site.skip": "Saltar al contenido",
  "site.description":
    "Portafolio de proyectos y experimentos. Sitio en construcción (Fase 0).",

  "nav.home": "Inicio",
  "nav.langSwitch": "English",
  "nav.langSwitchLabel": "Ver la versión en inglés",

  "home.meta.title": "Chaggy · Sitio en construcción",
  "home.meta.description":
    "Portafolio de proyectos y experimentos. Sitio en construcción (Fase 0).",

  "home.hero.eyebrow": "Etapa 00 · En construcción",
  "home.hero.title": "Sitio en construcción",
  "home.hero.lead":
    "Portafolio de proyectos y experimentos. El contenido se publicará cuando esté verificado.",
  "home.hero.ctaDesign": "Ver el sistema de diseño",
  "home.hero.footnote": "Fase 0: base técnica, i18n y documentación.",

  "design.eyebrow": "STAGE 01",
  "design.title": "Sistema de diseño",
  "design.intro":
    "Tokens y componentes base que usarán las siguientes etapas.",
  "design.colors": "Paleta",
  "design.typography": "Tipografía",
  "design.components": "Componentes",
  "design.typeDisplay": "Press Start 2P · display",
  "design.typeSans": "Space Grotesk · texto",
  "design.typeMono": "JetBrains Mono · código",
  "design.sampleButton": "Botón primario",
  "design.sampleSecondary": "Secundario",
  "design.sampleGhost": "Fantasma",
  "design.sampleBadge": "Etiqueta",
  "design.sampleCardTitle": "Tarjeta de ejemplo",
  "design.sampleCardBody":
    "Contenedor base con borde, superficie y espaciado.",
  "design.status":
    "Todos los componentes respetan foco visible, contraste AA y prefers-reduced-motion.",

  "404.metaTitle": "404 · GAME OVER",
  "404.metaDescription": "Página no encontrada.",
  "404.title": "GAME OVER",
  "404.lead": "La página que buscas no existe o se movió.",
  "404.cta": "Volver al inicio",
} as const;

const en: Record<keyof typeof es, string> = {
  "site.name": "Chaggy",
  "site.skip": "Skip to content",
  "site.description":
    "Portfolio of projects and experiments. Site under construction (Phase 0).",

  "nav.home": "Home",
  "nav.langSwitch": "Español",
  "nav.langSwitchLabel": "View the Spanish version",

  "home.meta.title": "Chaggy · Site under construction",
  "home.meta.description":
    "Portfolio of projects and experiments. Site under construction (Phase 0).",

  "home.hero.eyebrow": "Stage 00 · Under construction",
  "home.hero.title": "Site under construction",
  "home.hero.lead":
    "Portfolio of projects and experiments. Content will be published once it is verified.",
  "home.hero.ctaDesign": "View the design system",
  "home.hero.footnote": "Phase 0: technical foundation, i18n and documentation.",

  "design.eyebrow": "STAGE 01",
  "design.title": "Design system",
  "design.intro": "Base tokens and components that the next stages will use.",
  "design.colors": "Palette",
  "design.typography": "Typography",
  "design.components": "Components",
  "design.typeDisplay": "Press Start 2P · display",
  "design.typeSans": "Space Grotesk · body",
  "design.typeMono": "JetBrains Mono · code",
  "design.sampleButton": "Primary button",
  "design.sampleSecondary": "Secondary",
  "design.sampleGhost": "Ghost",
  "design.sampleBadge": "Badge",
  "design.sampleCardTitle": "Example card",
  "design.sampleCardBody": "Base container with border, surface and spacing.",
  "design.status":
    "Every component respects visible focus, AA contrast and prefers-reduced-motion.",

  "404.metaTitle": "404 · GAME OVER",
  "404.metaDescription": "Page not found.",
  "404.title": "GAME OVER",
  "404.lead": "The page you are looking for does not exist or has moved.",
  "404.cta": "Back to home",
};

export const ui = { es, en } as const;

export type UIKey = keyof typeof es;
