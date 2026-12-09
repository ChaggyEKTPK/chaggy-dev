export const languages = {
  es: "Español",
  en: "English",
} as const;

export type Lang = keyof typeof languages;

export const defaultLang: Lang = "es";

const es = {
  "site.name": "Diego Aguilar",
  "site.skip": "Saltar al contenido",

  "nav.primary": "Navegación principal",
  "nav.about": "Sobre mí",
  "nav.projects": "Proyectos",
  "nav.education": "Formación",
  "nav.contact": "Contacto",
  "nav.cv": "CV",
  "nav.langSwitch": "English",
  "nav.langSwitchLabel": "Ver la versión en inglés",

  "theme.toLight": "Cambiar al tema claro",
  "theme.toDark": "Cambiar al tema oscuro",

  "menu.nav": "Menú principal",
  "menu.pressStart": "PRESS START DEV",
  "menu.cv.kicker": "Logro desbloqueado",
  "menu.cv.title": "Ver CV",
  "menu.cv.meta": "PDF · A4",

  "home.meta.title": "Diego Aguilar · Desarrollador Backend Junior",
  "home.meta.description":
    "Portafolio de Diego Aguilar: APIs REST con TypeScript, Express y PostgreSQL, proyectos y certificaciones.",

  "projects.meta.title": "Proyectos · Diego Aguilar",
  "projects.meta.description":
    "Proyectos de Diego Aguilar: APIs REST, WebSockets, microservicios y bases de datos PostgreSQL.",
  "projects.eyebrow": "Proyectos",
  "projects.title": "Todos los proyectos",
  "projects.lead":
    "Once proyectos entre APIs, servicios en tiempo real y bases de datos. Los destacados van primero.",
  "projects.featured": "Destacado",
  "projects.stack": "Stack",
  "projects.repo": "Repositorio",
  "projects.demo": "Demo",
  "projects.caseStudy": "Caso de estudio",

  "postula.meta.title": "Caso de estudio de Postula · Diego Aguilar",
  "postula.meta.description":
    "Arquitectura, modelo de datos y decisiones de Postula, API REST desplegada en Render.",
  "postula.eyebrow": "Caso de estudio",
  "postula.version": "Versión desplegada: 1.0.0",
  "postula.context.title": "Contexto",
  "postula.architecture.title": "Arquitectura",
  "postula.data.title": "Modelo de datos",
  "postula.contract.title": "Contrato",
  "postula.decisions.title": "Decisiones",
  "postula.ops.title": "Operación",
  "postula.next.title": "Estado y próximos pasos",
  "postula.back": "Volver a proyectos",
  "postula.spec": "Especificación OpenAPI",

  "certs.eyebrow": "Certificaciones",
  "certs.title": "Formación verificable",
  "cert.inProgress": "En curso",
  "cert.verify": "Ver certificado",

  "education.meta.title": "Formación · Diego Aguilar",
  "education.meta.description":
    "Certificaciones de freeCodeCamp, cursos en curso e idiomas de Diego Aguilar.",
  "education.eyebrow": "Formación",
  "education.title": "Formación y certificaciones",
  "education.lead":
    "Cuatro certificados de freeCodeCamp completados, AWS Cloud Practitioner Essentials en curso y FullstackOpen como formación continua.",
  "education.certs.title": "Certificaciones",
  "education.courses.title": "Cursos en curso",
  "education.languages.title": "Idiomas",

  "about.meta.title": "Sobre mí · Diego Aguilar",
  "about.meta.description":
    "Bio, habilidades y contacto de Diego Aguilar, desarrollador backend junior.",
  "about.eyebrow": "Sobre mí",
  "about.details.location": "Ubicación",
  "about.details.availability": "Modalidad",
  "about.details.email": "Email",
  "about.details.links": "Enlaces",
  "about.cta.projects": "Ver los proyectos",
  "about.cta.education": "Ver formación y certificados",

  "skills.eyebrow": "Habilidades",
  "skills.title": "Herramientas que uso",

  "contact.eyebrow": "Contacto",
  "contact.title": "Hablemos",
  "contact.lead":
    "Puedes escribirme por email o encontrarme en GitHub y LinkedIn.",
  "contact.email": "Email",
  "contact.github": "GitHub",
  "contact.linkedin": "LinkedIn",

  "cv.meta.title": "CV · Diego Aguilar",
  "cv.meta.description": "CV de Diego Aguilar, desarrollador backend junior.",
  "cv.print": "Imprimir o guardar como PDF",
  "cv.download": "Descargar PDF",
  "cv.note":
    "Si el PDF no está disponible, usa el botón de imprimir y guarda la página como PDF.",
  "cv.profile": "Perfil",
  "cv.skills": "Habilidades",
  "cv.projects": "Proyectos",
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

  "nav.primary": "Main navigation",
  "nav.about": "About Me",
  "nav.projects": "Projects",
  "nav.education": "Education",
  "nav.contact": "Contact",
  "nav.cv": "Resume",
  "nav.langSwitch": "Español",
  "nav.langSwitchLabel": "View the Spanish version",

  "theme.toLight": "Switch to light theme",
  "theme.toDark": "Switch to dark theme",

  "menu.nav": "Main menu",
  "menu.pressStart": "PRESS START DEV",
  "menu.cv.kicker": "Achievement unlocked",
  "menu.cv.title": "View resume",
  "menu.cv.meta": "PDF · A4",

  "home.meta.title": "Diego Aguilar · Junior Backend Developer",
  "home.meta.description":
    "Portfolio of Diego Aguilar: REST APIs with TypeScript, Express, and PostgreSQL, projects, and certifications.",

  "projects.meta.title": "Projects · Diego Aguilar",
  "projects.meta.description":
    "Projects by Diego Aguilar: REST APIs, WebSockets, microservices, and PostgreSQL databases.",
  "projects.eyebrow": "Projects",
  "projects.title": "All projects",
  "projects.lead":
    "Eleven projects across APIs, real-time services, and databases. Featured ones come first.",
  "projects.featured": "Featured",
  "projects.stack": "Stack",
  "projects.repo": "Repository",
  "projects.demo": "Demo",
  "projects.caseStudy": "Case study",

  "postula.meta.title": "Postula case study · Diego Aguilar",
  "postula.meta.description":
    "Architecture, data model, and decisions of Postula, a REST API deployed on Render.",
  "postula.eyebrow": "Case study",
  "postula.version": "Deployed version: 1.0.0",
  "postula.context.title": "Context",
  "postula.architecture.title": "Architecture",
  "postula.data.title": "Data model",
  "postula.contract.title": "Contract",
  "postula.decisions.title": "Decisions",
  "postula.ops.title": "Operations",
  "postula.next.title": "Status and next steps",
  "postula.back": "Back to projects",
  "postula.spec": "OpenAPI specification",

  "certs.eyebrow": "Certifications",
  "certs.title": "Verifiable training",
  "cert.inProgress": "In progress",
  "cert.verify": "View certificate",

  "education.meta.title": "Education · Diego Aguilar",
  "education.meta.description":
    "freeCodeCamp certifications, ongoing courses, and languages of Diego Aguilar.",
  "education.eyebrow": "Education",
  "education.title": "Education and certifications",
  "education.lead":
    "Four completed freeCodeCamp certificates, AWS Cloud Practitioner Essentials in progress, and FullstackOpen as ongoing training.",
  "education.certs.title": "Certifications",
  "education.courses.title": "Ongoing courses",
  "education.languages.title": "Languages",

  "about.meta.title": "About Me · Diego Aguilar",
  "about.meta.description":
    "Bio, skills, and contact details of Diego Aguilar, junior backend developer.",
  "about.eyebrow": "About Me",
  "about.details.location": "Location",
  "about.details.availability": "Work mode",
  "about.details.email": "Email",
  "about.details.links": "Links",
  "about.cta.projects": "View projects",
  "about.cta.education": "View education and certificates",

  "skills.eyebrow": "Skills",
  "skills.title": "Tools I use",

  "contact.eyebrow": "Contact",
  "contact.title": "Let's talk",
  "contact.lead": "You can email me or find me on GitHub and LinkedIn.",
  "contact.email": "Email",
  "contact.github": "GitHub",
  "contact.linkedin": "LinkedIn",

  "cv.meta.title": "Resume · Diego Aguilar",
  "cv.meta.description": "Resume of Diego Aguilar, junior backend developer.",
  "cv.print": "Print or save as PDF",
  "cv.download": "Download PDF",
  "cv.note":
    "If the PDF is not available, use the print button and save the page as PDF.",
  "cv.profile": "Profile",
  "cv.skills": "Skills",
  "cv.projects": "Projects",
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
