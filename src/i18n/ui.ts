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

  "theme.toLight": "Cambiar al tema claro",
  "theme.toDark": "Cambiar al tema oscuro",

  "menu.nav": "Menú principal",
  "menu.pressStart": "PRESS START DEV",
  "menu.cv.kicker": "Logro desbloqueado",
  "menu.cv.title": "Ver CV",
  "menu.cv.meta": "PDF · A4",
  "menu.score.label": "Postulaciones",
  "menu.score.aria": "Número de postulaciones registradas con Postula",
  "menu.demo.kicker": "Pruébala en vivo",
  "menu.demo.title": "Demo Postula",
  "menu.demo.meta": "API real · Render",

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
  "postula.version": "Versión desplegada: 1.6.0",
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
    "Cuatro certificados de freeCodeCamp completados y AWS Cloud Practitioner Essentials en curso.",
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
  "cv.ai": "Uso de IA en el desarrollo",
  "cv.certification": "Certificación",
  "cv.education": "Formación y certificaciones",
  "cv.languages": "Idiomas",

  "demo.meta.title": "Demo de Postula · Diego Aguilar",
  "demo.meta.description":
    "Demo interactiva de la API de Postula: registro, login y panel de postulaciones contra la API real.",
  "demo.eyebrow": "Demo interactiva",
  "demo.title": "Demo de Postula",
  "demo.lead":
    "Registro, login y panel de postulaciones contra la API real de Postula, servida en Render. No hay backend propio: tu navegador llama directamente a la API con tu token de sesión.",
  "demo.warning":
    "Aviso: esto usa la API real en producción y los datos persisten en su base de datos. Crea una cuenta exclusiva para esta demo, sin contraseñas reutilizadas ni información sensible de terceros.",
  "demo.coldStart":
    "Si la primera respuesta tarda, es el arranque en frío del servidor gratuito: espera unos segundos.",
  "demo.retry": "Reintentar",
  "demo.loading": "Cargando…",
  "demo.rateLimited": "Demasiados intentos seguidos. Espera unos minutos y vuelve a intentarlo.",
  "demo.back": "Volver al caso de estudio",

  "demo.auth.signIn": "Iniciar sesión",
  "demo.auth.signUp": "Crear cuenta",
  "demo.auth.name": "Nombre",
  "demo.auth.email": "Correo electrónico",
  "demo.auth.password": "Contraseña",
  "demo.auth.submitSignIn": "Entrar",
  "demo.auth.submitSignUp": "Registrarme",
  "demo.auth.registered": "Cuenta creada. Ahora inicia sesión.",
  "demo.auth.emailInvalid": "Escribe un correo válido.",
  "demo.auth.passwordRequired": "La contraseña es obligatoria.",
  "demo.auth.passwordShort": "La contraseña necesita al menos 8 caracteres.",
  "demo.auth.nameRequired": "El nombre es obligatorio.",
  "demo.auth.invalidCredentials": "Correo o contraseña incorrectos.",
  "demo.auth.emailTaken": "Ese correo ya tiene una cuenta.",
  "demo.auth.invalidData": "Datos inválidos. Revisa el formulario.",
  "demo.auth.genericError": "Algo salió mal. Inténtalo de nuevo.",

  "demo.stats.applications": "Postulaciones",
  "demo.stats.interviews": "Entrevistas",
  "demo.stats.offers": "Ofertas",
  "demo.stats.companies": "Empresas",

  "demo.panel.logout": "Cerrar sesión",
  "demo.panel.session": "Sesión:",
  "demo.panel.createTitle": "Nueva postulación",
  "demo.panel.company": "Empresa",
  "demo.panel.role": "Puesto",
  "demo.panel.modality": "Modalidad",
  "demo.panel.modalityNone": "Sin especificar",
  "demo.panel.status": "Estado",
  "demo.panel.create": "Añadir",
  "demo.panel.listTitle": "Mis postulaciones",
  "demo.panel.empty": "Todavía no tienes postulaciones. Añade la primera con el formulario.",
  "demo.panel.delete": "Borrar",
  "demo.panel.deleteConfirm": "¿Seguro que quieres borrar esta postulación?",
  "demo.panel.changeStatusPrefix": "Cambiar estado de",
  "demo.panel.statsTotal": "Total",
  "demo.panel.statsContacts": "Contactos",

  "demo.estado.guardada": "Guardada",
  "demo.estado.aplicado": "Aplicado",
  "demo.estado.entrevista": "Entrevista",
  "demo.estado.prueba": "Prueba técnica",
  "demo.estado.oferta": "Oferta",
  "demo.estado.rechazo": "Rechazo",
  "demo.estado.descartada": "Descartada",

  "demo.modalidad.remoto": "Remoto",
  "demo.modalidad.hibrido": "Híbrido",
  "demo.modalidad.presencial": "Presencial",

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

  "theme.toLight": "Switch to light theme",
  "theme.toDark": "Switch to dark theme",

  "menu.nav": "Main menu",
  "menu.pressStart": "PRESS START DEV",
  "menu.cv.kicker": "Achievement unlocked",
  "menu.cv.title": "View resume",
  "menu.cv.meta": "PDF · A4",
  "menu.score.label": "Applications",
  "menu.score.aria": "Number of applications tracked with Postula",
  "menu.demo.kicker": "Try it live",
  "menu.demo.title": "Postula Demo",
  "menu.demo.meta": "Real API · Render",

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
  "postula.version": "Deployed version: 1.6.0",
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
    "Four completed freeCodeCamp certificates and AWS Cloud Practitioner Essentials in progress.",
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
  "cv.ai": "AI-assisted development",
  "cv.certification": "Certification",
  "cv.education": "Education and certifications",
  "cv.languages": "Languages",

  "demo.meta.title": "Postula demo · Diego Aguilar",
  "demo.meta.description":
    "Interactive demo of the Postula API: registration, login, and applications panel against the real API.",
  "demo.eyebrow": "Interactive demo",
  "demo.title": "Postula demo",
  "demo.lead":
    "Registration, login, and applications panel against the real Postula API, served from Render. There is no custom backend: your browser calls the API directly with your session token.",
  "demo.warning":
    "Heads up: this uses the real production API and data persists in its database. Create an account just for this demo, with no reused passwords or sensitive third-party information.",
  "demo.coldStart":
    "If the first response is slow, the free server is cold-starting: wait a few seconds.",
  "demo.retry": "Retry",
  "demo.loading": "Loading…",
  "demo.rateLimited": "Too many attempts in a row. Wait a few minutes and try again.",
  "demo.back": "Back to the case study",

  "demo.auth.signIn": "Sign in",
  "demo.auth.signUp": "Create account",
  "demo.auth.name": "Name",
  "demo.auth.email": "Email",
  "demo.auth.password": "Password",
  "demo.auth.submitSignIn": "Sign in",
  "demo.auth.submitSignUp": "Register",
  "demo.auth.registered": "Account created. Now sign in.",
  "demo.auth.emailInvalid": "Enter a valid email.",
  "demo.auth.passwordRequired": "Password is required.",
  "demo.auth.passwordShort": "Password needs at least 8 characters.",
  "demo.auth.nameRequired": "Name is required.",
  "demo.auth.invalidCredentials": "Incorrect email or password.",
  "demo.auth.emailTaken": "That email already has an account.",
  "demo.auth.invalidData": "Invalid data. Check the form.",
  "demo.auth.genericError": "Something went wrong. Try again.",

  "demo.stats.applications": "Applications",
  "demo.stats.interviews": "Interviews",
  "demo.stats.offers": "Offers",
  "demo.stats.companies": "Companies",

  "demo.panel.logout": "Sign out",
  "demo.panel.session": "Session:",
  "demo.panel.createTitle": "New application",
  "demo.panel.company": "Company",
  "demo.panel.role": "Role",
  "demo.panel.modality": "Modality",
  "demo.panel.modalityNone": "Not specified",
  "demo.panel.status": "Status",
  "demo.panel.create": "Add",
  "demo.panel.listTitle": "My applications",
  "demo.panel.empty": "You have no applications yet. Add your first one with the form.",
  "demo.panel.delete": "Delete",
  "demo.panel.deleteConfirm": "Delete this application?",
  "demo.panel.changeStatusPrefix": "Change status of",
  "demo.panel.statsTotal": "Total",
  "demo.panel.statsContacts": "Contacts",

  "demo.estado.guardada": "Saved",
  "demo.estado.aplicado": "Applied",
  "demo.estado.entrevista": "Interview",
  "demo.estado.prueba": "Technical test",
  "demo.estado.oferta": "Offer",
  "demo.estado.rechazo": "Rejected",
  "demo.estado.descartada": "Discarded",

  "demo.modalidad.remoto": "Remote",
  "demo.modalidad.hibrido": "Hybrid",
  "demo.modalidad.presencial": "On-site",

  "footer.rights": "All rights reserved.",

  "404.metaTitle": "404 · GAME OVER",
  "404.metaDescription": "Page not found.",
  "404.title": "GAME OVER",
  "404.lead": "The page you are looking for does not exist or has moved.",
  "404.cta": "Back to home",
};

export const ui = { es, en } as const;

export type UIKey = keyof typeof es;
