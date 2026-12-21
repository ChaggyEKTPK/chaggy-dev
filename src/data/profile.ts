import type { Lang } from "@/i18n/ui";

export type Localized = Record<Lang, string>;
export type LocalizedList = Record<Lang, string[]>;

export interface SkillGroup {
  label: Localized;
  /** Un array vale para los dos idiomas; un objeto se usa cuando el término se traduce. */
  items: string[] | LocalizedList;
  note?: Localized;
}

/** Devuelve los ítems de un grupo en el idioma pedido. */
export function skillItems(group: SkillGroup, lang: Lang): string[] {
  return Array.isArray(group.items) ? group.items : group.items[lang];
}

export interface Project {
  slug: string;
  name: string;
  summary: Localized;
  highlights?: LocalizedList;
  stack: string[];
  repo: string;
  demo?: string;
  /** Tiene página de caso de estudio interna enlazada desde la tarjeta. */
  caseStudy?: boolean;
  featured: boolean;
}

export interface Certification {
  slug: string;
  name: string;
  issuer: string;
  /** Fecha ISO (YYYY-MM-DD). Obligatoria solo para certificados completados. */
  date?: string;
  url?: string;
  status: "completed" | "in-progress";
}

export interface EducationItem {
  name: Localized;
  institution: string;
  status: Localized;
  url?: string;
}

export interface LanguageSkill {
  name: Localized;
  level: Localized;
}

export interface Profile {
  fullName: string;
  displayName: string;
  headline: Localized;
  location: Localized;
  availability: Localized;
  email: string;
  links: {
    github: string;
    linkedin: string;
  };
  summary: Localized;
  longBio: Localized;
  cvOther: Localized;
  aiUse: LocalizedList;
  skills: SkillGroup[];
  projects: Project[];
  certifications: Certification[];
  education: EducationItem[];
  languages: LanguageSkill[];
}

export const profile: Profile = {
  fullName: "Diego Alejandro Aguilar López",
  displayName: "Diego Aguilar",
  headline: {
    es: "Desarrollador Backend Junior · Node.js · TypeScript · PostgreSQL",
    en: "Junior Backend Developer · Node.js · TypeScript · PostgreSQL",
  },
  location: {
    es: "Estado de México, México",
    en: "State of Mexico, Mexico",
  },
  availability: {
    es: "Disponible en remoto",
    en: "Available remotely",
  },
  email: "aguilarlpzdiego@gmail.com",
  links: {
    github: "https://github.com/ChaggyEKTPK",
    linkedin:
      "https://www.linkedin.com/in/diego-alejandro-aguilar-l%C3%B3pez-a47a01445/",
  },
  summary: {
    es: "Desarrollador backend junior con formación autodidacta y certificaciones de freeCodeCamp en desarrollo web, JavaScript, Python y bases de datos relacionales. Construí APIs REST con TypeScript, Express y PostgreSQL, con autenticación JWT, validación con Zod, documentación OpenAPI y pruebas automatizadas. Enfocado en servicios mantenibles y datos bien modelados.",
    en: "Junior backend developer with self-taught training and freeCodeCamp certifications in web development, JavaScript, Python, and relational databases. I built REST APIs with TypeScript, Express, and PostgreSQL, including JWT authentication, Zod validation, OpenAPI documentation, and automated tests. Focused on maintainable services and well-modeled data.",
  },
  longBio: {
    es: "Mi formación en desarrollo ha sido autodidacta. Empecé con los certificados de freeCodeCamp —diseño web responsive, JavaScript, Python y bases de datos relacionales— y los complementé con proyectos propios. Postula, mi proyecto principal, es una API REST en TypeScript y Express sobre PostgreSQL para organizar postulaciones de empleo: incluye autenticación JWT, validación con Zod, documentación OpenAPI, rate limiting y despliegue en Render. También he construido un chat en tiempo real con WebSockets, microservicios con tests y varios proyectos de bases de datos con PostgreSQL y Bash. En diciembre de 2026 aprobé la certificación AWS Certified Cloud Practitioner y sigo profundizando en la nube.\n\nMi enfoque está en el diseño de APIs mantenibles, el modelado de datos y las pruebas automatizadas. Este portafolio reúne los proyectos que he construido mientras aprendo, con el código y la documentación disponibles en GitHub.",
    en: "My training has been self-taught. I started with freeCodeCamp certifications in responsive web design, JavaScript, Python, and relational databases, and complemented them with personal projects. Postula, my main project, is a REST API built with TypeScript and Express on PostgreSQL to track job applications: it includes JWT authentication, Zod validation, OpenAPI documentation, rate limiting, and deployment on Render. I have also built a real-time chat with WebSockets, microservices with tests, and several PostgreSQL and Bash database projects. I earned the AWS Certified Cloud Practitioner certification in December 2026 and keep deepening my cloud knowledge.\n\nMy focus is on maintainable API design, data modeling, and automated testing. This portfolio collects the projects I have built while learning, with code and documentation available on GitHub.",
  },
  cvOther: {
    es: "También: Prime Number Checker (Node.js), cinco proyectos de PostgreSQL y Bash, y siete laboratorios de Python.",
    en: "Also: Prime Number Checker (Node.js), five PostgreSQL and Bash projects, and seven Python labs.",
  },
  aiUse: {
    es: [
      "Trabajo con asistentes de IA integrados en el editor/terminal mediante MCP (Model Context Protocol) y un harness de agentes, siguiendo instrucciones por proyecto definidas en documentos como AGENTS.md.",
      "Los uso para entender documentación y APIs, depurar errores, revisar mi propio código y preparar casos de prueba. El código siempre se revisa y se ejecuta antes de publicarlo; nunca pego secretos ni datos sensibles en herramientas externas.",
    ],
    en: [
      "I work with AI assistants integrated in my editor/terminal via MCP (Model Context Protocol) and an agent harness, following per-project instructions defined in documents such as AGENTS.md.",
      "I use them to understand documentation and APIs, debug errors, review my own code and prepare test cases. All code is reviewed and run before being published; I never paste secrets or sensitive data into external tools.",
    ],
  },
  skills: [
    {
      label: { es: "Lenguajes", en: "Languages" },
      items: ["TypeScript", "JavaScript", "SQL", "Python", "Bash"],
    },
    {
      label: { es: "Backend", en: "Backend" },
      items: [
        "Node.js",
        "Express 5",
        "REST",
        "JWT",
        "bcrypt",
        "Zod",
        "WebSockets",
        "OpenAPI",
      ],
    },
    {
      label: { es: "Datos", en: "Data" },
      items: {
        es: ["PostgreSQL", "Modelado relacional", "SQL", "Docker Compose"],
        en: ["PostgreSQL", "Relational modeling", "SQL", "Docker Compose"],
      },
    },
    {
      label: { es: "Testing y CI", en: "Testing & CI" },
      items: ["Vitest", "GitHub Actions"],
    },
    {
      label: { es: "Frontend", en: "Frontend" },
      items: ["HTML", "CSS", "React", "Astro"],
      note: {
        es: "React y Astro a nivel básico.",
        en: "React and Astro at a basic level.",
      },
    },
    {
      label: { es: "Cloud", en: "Cloud" },
      items: ["AWS Certified Cloud Practitioner", "Render"],
      note: {
        es: "Certificación aprobada el 16 de diciembre de 2026.",
        en: "Certification earned on December 16, 2026.",
      },
    },
  ],
  projects: [
    {
      slug: "postula",
      name: "Postula",
      summary: {
        es: "API REST para registrar y dar seguimiento a postulaciones de empleo: empresas, puestos, estados, contactos, entrevistas y estadísticas.",
        en: "REST API to track job applications: companies, roles, statuses, contacts, interviews, and statistics.",
      },
      highlights: {
        es: [
          "43 operaciones: postulaciones, contactos, entrevistas, documentos, checklist y vacantes.",
          "JWT, Zod, OpenAPI 3.1, rate limiting, tests y CI.",
          "Desplegada en Render.",
        ],
        en: [
          "43 operations: applications, contacts, interviews, documents, checklist, and job postings.",
          "JWT, Zod, OpenAPI 3.1, rate limiting, tests, and CI.",
          "Deployed on Render.",
        ],
      },
      stack: ["TypeScript", "Express 5", "PostgreSQL", "JWT", "Zod", "OpenAPI"],
      repo: "https://github.com/ChaggyEKTPK/postula",
      demo: "https://postula-gnrq.onrender.com/docs",
      caseStudy: true,
      featured: true,
    },
    {
      slug: "chat-app",
      name: "Build a Chat App",
      summary: {
        es: "Chat multiusuario en tiempo real con Node.js y WebSockets; servidor HTTP y WebSocket en el mismo puerto y validación de JSON.",
        en: "Real-time multi-user chat with Node.js and WebSockets; HTTP and WebSocket server on the same port with JSON validation.",
      },
      highlights: {
        es: [
          "Servidor HTTP y WebSocket en el mismo puerto, con difusión a todos los clientes.",
          "Validación de JSON para que un mensaje malformado no tumbe el proceso.",
        ],
        en: [
          "HTTP and WebSocket server on the same port, broadcasting to every client.",
          "JSON validation so a malformed message cannot crash the process.",
        ],
      },
      stack: ["Node.js", "WebSockets", "JavaScript"],
      repo: "https://github.com/ChaggyEKTPK/build-a-chat-app",
      featured: true,
    },
    {
      slug: "timestamp-microservice",
      name: "Timestamp Microservice",
      summary: {
        es: "API REST que convierte fechas a Unix y UTC, con Express 5, manejo de errores y tests en CI.",
        en: "REST API that converts dates to Unix and UTC, with Express 5, error handling, and CI tests.",
      },
      highlights: {
        es: [
          "Conversión de fechas ISO, RFC 2822 y timestamps Unix.",
          "Manejo de fechas inválidas y tests automatizados en CI.",
        ],
        en: [
          "Converts ISO, RFC 2822 dates, and Unix timestamps.",
          "Invalid-date handling and automated tests in CI.",
        ],
      },
      stack: ["Node.js", "Express 5", "JavaScript"],
      repo: "https://github.com/ChaggyEKTPK/timestamp-microservice",
      featured: true,
    },
    {
      slug: "prime-number-checker",
      name: "Prime Number Checker",
      summary: {
        es: "Módulo de Node.js que determina si un número es primo, con tests y CI.",
        en: "Node.js module that checks whether a number is prime, with tests and CI.",
      },
      stack: ["Node.js", "JavaScript", "Testing"],
      repo: "https://github.com/ChaggyEKTPK/Build-A-Prime-Number-Checker-Module",
      featured: false,
    },
    {
      slug: "periodic-table-database",
      name: "Periodic Table Database",
      summary: {
        es: "Base de datos PostgreSQL de la tabla periódica con CLI en Bash para consultar por número atómico, símbolo o nombre.",
        en: "PostgreSQL periodic table database with a Bash CLI to query by atomic number, symbol, or name.",
      },
      stack: ["PostgreSQL", "Bash"],
      repo: "https://github.com/ChaggyEKTPK/periodic-table-database",
      featured: false,
    },
    {
      slug: "salon-database",
      name: "Salon Appointment Scheduler",
      summary: {
        es: "Sistema de citas de salón en PostgreSQL con flujo interactivo en Bash.",
        en: "Salon appointment system on PostgreSQL with an interactive Bash flow.",
      },
      stack: ["PostgreSQL", "Bash"],
      repo: "https://github.com/ChaggyEKTPK/salon-database",
      featured: false,
    },
    {
      slug: "worldcup-database",
      name: "World Cup Database",
      summary: {
        es: "Base de datos PostgreSQL del Mundial con esquema, carga de CSV y consultas estadísticas.",
        en: "PostgreSQL World Cup database with schema, CSV loading, and statistical queries.",
      },
      stack: ["PostgreSQL", "Bash"],
      repo: "https://github.com/ChaggyEKTPK/worldcup-database",
      featured: false,
    },
    {
      slug: "universe-database",
      name: "Universe Database",
      summary: {
        es: "Base de datos PostgreSQL de cuerpos celestes con relaciones galaxy → star → planet → moon.",
        en: "PostgreSQL celestial bodies database with galaxy → star → planet → moon relationships.",
      },
      stack: ["PostgreSQL", "SQL"],
      repo: "https://github.com/ChaggyEKTPK/UNIVERSE",
      featured: false,
    },
    {
      slug: "number-guessing-game",
      name: "Number Guessing Game",
      summary: {
        es: "Juego de adivinanza en Bash y PostgreSQL con historial de partidas por usuario.",
        en: "Bash and PostgreSQL guessing game with per-user game history.",
      },
      stack: ["PostgreSQL", "Bash"],
      repo: "https://github.com/ChaggyEKTPK/Number_Guessing_Game",
      featured: false,
    },
    {
      slug: "python-labs",
      name: "Python Labs",
      summary: {
        es: "Siete laboratorios de Python: recursión, POO, hash tables y presupuesto.",
        en: "Seven Python labs: recursion, OOP, hash tables, and budgeting.",
      },
      stack: ["Python"],
      repo: "https://github.com/ChaggyEKTPK/Python",
      featured: false,
    },
    {
      slug: "chaggy-dev",
      name: "chaggy-dev",
      summary: {
        es: "Portafolio bilingüe con Astro 7, React 19 y Tailwind 4; i18n, tests y CI.",
        en: "Bilingual portfolio built with Astro 7, React 19, and Tailwind 4; i18n, tests, and CI.",
      },
      stack: ["Astro", "React", "Tailwind CSS", "TypeScript"],
      repo: "https://github.com/ChaggyEKTPK/chaggy-dev",
      featured: false,
    },
  ],
  certifications: [
    {
      slug: "responsive-web-design",
      name: "Responsive Web Design",
      issuer: "freeCodeCamp",
      date: "2025-12-20",
      url: "https://www.freecodecamp.org/certification/chaggy/responsive-web-design-v9",
      status: "completed",
    },
    {
      slug: "javascript-algorithms",
      name: "JavaScript Algorithms and Data Structures",
      issuer: "freeCodeCamp",
      date: "2026-02-09",
      url: "https://www.freecodecamp.org/certification/chaggy/javascript-v9",
      status: "completed",
    },
    {
      slug: "scientific-computing-python",
      name: "Scientific Computing with Python",
      issuer: "freeCodeCamp",
      date: "2026-06-23",
      url: "https://www.freecodecamp.org/certification/chaggy/python-v9",
      status: "completed",
    },
    {
      slug: "relational-databases",
      name: "Relational Databases",
      issuer: "freeCodeCamp",
      date: "2026-10-13",
      url: "https://www.freecodecamp.org/certification/chaggy/relational-databases-v9",
      status: "completed",
    },
    {
      slug: "aws-cloud-practitioner-essentials",
      name: "AWS Certified Cloud Practitioner",
      issuer: "Amazon Web Services",
      date: "2026-12-16",
      url: "https://www.credly.com/badges/a4b9ef3d-f564-4fbf-a4d7-61160085a466/public_url",
      status: "completed",
    },
  ],
  education: [],
  languages: [
    {
      name: { es: "Español", en: "Spanish" },
      level: { es: "Nativo", en: "Native" },
    },
    {
      name: { es: "Inglés", en: "English" },
      level: { es: "B2", en: "B2" },
    },
  ],
};
