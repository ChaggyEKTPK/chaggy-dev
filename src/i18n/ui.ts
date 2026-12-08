export const languages = {
  es: "Español",
  en: "English",
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = "es";

const es = {
  "site.name": "Diego Aguilar",
  "site.skip": "Saltar al contenido",
  "site.description":
    "Portafolio de Diego Aguilar, desarrollador backend junior. APIs REST con TypeScript, Express y PostgreSQL.",

  "nav.primary": "Navegación principal",
  "nav.home": "Inicio",
  "nav.about": "Sobre mí",
  "nav.cv": "CV",
  "nav.langSwitch": "English",
  "nav.langSwitchLabel": "Ver la versión en inglés",

  "home.meta.title": "Diego Aguilar · Desarrollador Backend Junior",
  "home.meta.description":
    "Portafolio de Diego Aguilar: APIs REST con TypeScript, Express y PostgreSQL, proyectos y certificaciones.",

  "home.hero.eyebrow": "Portafolio · Backend",
  "home.hero.ctaCv": "Ver CV",
  "home.hero.ctaAbout": "Sobre mí",
  "home.hero.ctaGithub": "GitHub",
  "home.hero.location": "Estado de México, México",
  "home.hero.availability": "Disponible en remoto",

  "home.about.eyebrow": "Sobre mí",
  "home.about.title": "Backend, datos y APIs",
  "home.about.cta": "Leer la bio completa",

  "home.projects.eyebrow": "Proyectos",
  "home.projects.title": "Trabajo reciente",
  "home.projects.cta": "Ver todos los proyectos",
  "home.projects.repo": "Repositorio",
  "home.projects.demo": "Demo",

  "home.skills.eyebrow": "Habilidades",
  "home.skills.title": "Herramientas que uso",

  "home.certs.eyebrow": "Certificaciones",
  "home.certs.title": "Formación verificable",
  "home.certs.cta": "Ver certificados",

  "home.contact.eyebrow": "Contacto",
  "home.contact.title": "Hablemos",
  "home.contact.lead":
    "Puedes escribirme por email o encontrarme en GitHub y LinkedIn.",
  "home.contact.email": "Email",
  "home.contact.github": "GitHub",
  "home.contact.linkedin": "LinkedIn",

  "projects.featured": "Destacado",
  "projects.stack": "Stack",

  "cert.inProgress": "En curso",
  "cert.verify": "Ver certificado",

  "about.meta.title": "Sobre mí · Diego Aguilar",
  "about.meta.description":
    "Bio, proyectos, habilidades y certificaciones de Diego Aguilar, desarrollador backend junior.",
  "about.eyebrow": "Sobre mí",
  "about.projects.title": "Proyectos",
  "about.education.eyebrow": "Formación",
  "about.education.title": "Cursos en curso",
  "about.languages.title": "Idiomas",
  "about.details.location": "Ubicación",
  "about.details.availability": "Modalidad",
  "about.details.email": "Email",
  "about.details.links": "Enlaces",

  "cv.meta.title": "CV · Diego Aguilar",
  "cv.meta.description": "CV de Diego Aguilar, desarrollador backend junior.",
  "cv.print": "Imprimir o guardar como PDF",
  "cv.download": "Descargar PDF",
  "cv.note":
    "Si el PDF no está disponible, usa el botón de imprimir y guarda la página como PDF.",
  "cv.profile": "Perfil",
  "cv.skills": "Habilidades",
  "cv.projects": "Proyectos",
  "cv.other": "Otros proyectos",
  "cv.education": "Formación y certificaciones",
  "cv.languages": "Idiomas",

  "footer.rights": "Todos los derechos reservados.",

  "404.metaTitle": "404 · GAME OVER",
  "404.metaDescription": "Página no encontrada.",
  "404.title": "GAME OVER",
  "404.lead": "La página que buscas no existe o se movió.",
  "404.cta": "Volver al inicio",
} as const;

const en: Record<keyof typeof es, string> = {
  "site.name": "Diego Aguilar",
  "site.skip": "Skip to content",
  "site.description":
    "Portfolio of Diego Aguilar, junior backend developer. REST APIs with TypeScript, Express, and PostgreSQL.",

  "nav.primary": "Main navigation",
  "nav.home": "Home",
  "nav.about": "About",
  "nav.cv": "Résumé",
  "nav.langSwitch": "Español",
  "nav.langSwitchLabel": "View the Spanish version",

  "home.meta.title": "Diego Aguilar · Junior Backend Developer",
  "home.meta.description":
    "Portfolio of Diego Aguilar: REST APIs with TypeScript, Express, and PostgreSQL, projects, and certifications.",

  "home.hero.eyebrow": "Portfolio · Backend",
  "home.hero.ctaCv": "View résumé",
  "home.hero.ctaAbout": "About me",
  "home.hero.ctaGithub": "GitHub",
  "home.hero.location": "State of Mexico, Mexico",
  "home.hero.availability": "Available remotely",

  "home.about.eyebrow": "About me",
  "home.about.title": "Backend, data, and APIs",
  "home.about.cta": "Read the full bio",

  "home.projects.eyebrow": "Projects",
  "home.projects.title": "Recent work",
  "home.projects.cta": "View all projects",
  "home.projects.repo": "Repository",
  "home.projects.demo": "Demo",

  "home.skills.eyebrow": "Skills",
  "home.skills.title": "Tools I use",

  "home.certs.eyebrow": "Certifications",
  "home.certs.title": "Verifiable training",
  "home.certs.cta": "View certificates",

  "home.contact.eyebrow": "Contact",
  "home.contact.title": "Let's talk",
  "home.contact.lead":
    "You can email me or find me on GitHub and LinkedIn.",
  "home.contact.email": "Email",
  "home.contact.github": "GitHub",
  "home.contact.linkedin": "LinkedIn",

  "projects.featured": "Featured",
  "projects.stack": "Stack",

  "cert.inProgress": "In progress",
  "cert.verify": "View certificate",

  "about.meta.title": "About · Diego Aguilar",
  "about.meta.description":
    "Bio, projects, skills, and certifications of Diego Aguilar, junior backend developer.",
  "about.eyebrow": "About me",
  "about.projects.title": "Projects",
  "about.education.eyebrow": "Education",
  "about.education.title": "Ongoing courses",
  "about.languages.title": "Languages",
  "about.details.location": "Location",
  "about.details.availability": "Work mode",
  "about.details.email": "Email",
  "about.details.links": "Links",

  "cv.meta.title": "Résumé · Diego Aguilar",
  "cv.meta.description": "Résumé of Diego Aguilar, junior backend developer.",
  "cv.print": "Print or save as PDF",
  "cv.download": "Download PDF",
  "cv.note":
    "If the PDF is not available, use the print button and save the page as PDF.",
  "cv.profile": "Profile",
  "cv.skills": "Skills",
  "cv.projects": "Projects",
  "cv.other": "Other projects",
  "cv.education": "Education and certifications",
  "cv.languages": "Languages",

  "footer.rights": "All rights reserved.",

  "404.metaTitle": "404 · GAME OVER",
  "404.metaDescription": "Page not found.",
  "404.title": "GAME OVER",
  "404.lead": "The page you are looking for does not exist or has moved.",
  "404.cta": "Back to home",
};

export const ui = { es, en } as const;

export type UIKey = keyof typeof es;
