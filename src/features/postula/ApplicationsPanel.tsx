import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import AccountPanel from "./AccountPanel";
import { api, messageFromApiError } from "./client";
import { clearToken, isDemoAccountEmail } from "./session";
import {
  ApplicationDetailPanel,
  ChecklistPanel,
  ContactsPanel,
  DocumentsPanel,
  EditApplicationPanel,
  EventsPanel,
  InterviewsPanel,
  JobPostingsPanel,
  apiErrorText,
} from "./AssistedPanels";
import {
  SelectField,
  StatItem,
  SubmitButton,
  TextField,
  inputClass,
  isSalaryRangeInvalid,
  labelClass,
} from "./fields";
import type { components } from "./types";
import type { Lang, UIKey } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

interface Props {
  lang: Lang;
  onLogout: () => void;
}

type Estado = components["schemas"]["Estado"];
type Modalidad = components["schemas"]["Modalidad"];

const ESTADOS: Estado[] = [
  "guardada",
  "aplicado",
  "entrevista",
  "prueba",
  "oferta",
  "rechazo",
  "descartada",
];

const MODALIDADES: Modalidad[] = ["remoto", "hibrido", "presencial"];

const estadoLabelKey: Record<Estado, UIKey> = {
  guardada: "demo.estado.guardada",
  aplicado: "demo.estado.aplicado",
  entrevista: "demo.estado.entrevista",
  prueba: "demo.estado.prueba",
  oferta: "demo.estado.oferta",
  rechazo: "demo.estado.rechazo",
  descartada: "demo.estado.descartada",
};

const modalidadLabelKey: Record<Modalidad, UIKey> = {
  remoto: "demo.modalidad.remoto",
  hibrido: "demo.modalidad.hibrido",
  presencial: "demo.modalidad.presencial",
};

type Translate = (key: UIKey) => string;
type Application = components["schemas"]["Application"];
type Stats = components["schemas"]["Stats"];

function SessionBar({
  email,
  onLogout,
  onSettings,
  onDeleteAccount,
  t,
}: {
  email: string | undefined;
  onLogout: () => void;
  onSettings?: () => void;
  onDeleteAccount?: () => void;
  t: Translate;
}) {
  return (
    <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4">
      <p className="font-mono text-sm text-muted">
        {t("demo.panel.session")}{" "}
        <span className="text-text">{email ?? "…"}</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {onSettings && (
          <button
            type="button"
            onClick={onSettings}
            className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
          >
            {t("demo.account.settingsButton")}
          </button>
        )}
        {onDeleteAccount && (
          <button
            type="button"
            onClick={onDeleteAccount}
            className="rounded-md border border-accent px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent transition-colors hover:bg-accent hover:text-white"
          >
            {t("demo.account.deleteAccountButton")}
          </button>
        )}
        <button
          type="button"
          onClick={onLogout}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
        >
          {t("demo.panel.logout")}
        </button>
      </div>
    </div>
  );
}

function StatsCards({ stats, t }: { stats: Stats; t: Translate }) {
  const porMesMax = Math.max(1, ...stats.por_mes.map((row) => row.postulaciones));
  const funnel: Array<[UIKey, number]> = [
    ["demo.dashboard.funnelApplied", stats.conversion.aplicadas],
    ["demo.dashboard.funnelResponse", stats.conversion.con_respuesta],
    ["demo.dashboard.funnelInterview", stats.conversion.con_entrevista],
    ["demo.dashboard.funnelOffer", stats.conversion.con_oferta],
  ];
  const rates: Array<[UIKey, number]> = [
    ["demo.dashboard.responseRate", stats.conversion.tasa_respuesta],
    ["demo.dashboard.interviewRate", stats.conversion.tasa_entrevista],
    ["demo.dashboard.offerRate", stats.conversion.tasa_oferta],
  ];
  const modalityRows: Array<[UIKey, number]> = [
    ["demo.modalidad.remoto", stats.resumen.por_modalidad.remoto],
    ["demo.modalidad.hibrido", stats.resumen.por_modalidad.hibrido],
    ["demo.modalidad.presencial", stats.resumen.por_modalidad.presencial],
    ["demo.dashboard.unspecified", stats.resumen.por_modalidad.sin_especificar],
  ];
  const resultRows: Array<[UIKey, number]> = [
    ["demo.interviews.result.pendiente", stats.entrevistas.por_resultado.pendiente],
    ["demo.interviews.result.paso", stats.entrevistas.por_resultado.paso],
    ["demo.interviews.result.no_paso", stats.entrevistas.por_resultado.no_paso],
  ];

  return (
    <div className="card-surface rounded-xl p-5">
      <h3 className="font-sans text-base font-semibold text-text">
        {t("demo.dashboard.title")}
      </h3>

      <dl className="mt-4 grid grid-cols-3 gap-4">
        {(
          [
            ["demo.panel.statsTotal", stats.resumen.total],
            ["demo.stats.interviews", stats.entrevistas.total],
            ["demo.panel.statsContacts", stats.contactos.total],
          ] as Array<[UIKey, number]>
        ).map(([labelKey, value]) => (
          <div key={labelKey} className="rounded-lg border border-border bg-bg px-4 py-3">
            <StatItem label={t(labelKey)} value={value} />
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h4 className={labelClass}>{t("demo.dashboard.byStatus")}</h4>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {ESTADOS.map((estado) => (
              <li key={estado} className="flex items-center justify-between gap-3">
                <span>{t(estadoLabelKey[estado])}</span>
                <strong className="font-mono text-xs text-text">
                  {stats.resumen.por_estado[estado]}
                </strong>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className={labelClass}>{t("demo.dashboard.byModality")}</h4>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {modalityRows.map(([labelKey, value]) => (
              <li key={labelKey} className="flex items-center justify-between gap-3">
                <span>{t(labelKey)}</span>
                <strong className="font-mono text-xs text-text">{value}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className={labelClass}>{t("demo.dashboard.funnel")}</h4>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {funnel.map(([labelKey, value]) => (
              <li key={labelKey} className="flex items-center justify-between gap-3">
                <span>{t(labelKey)}</span>
                <strong className="font-mono text-xs text-text">{value}</strong>
              </li>
            ))}
            {rates.map(([labelKey, value]) => (
              <li key={labelKey} className="flex items-center justify-between gap-3">
                <span>{t(labelKey)}</span>
                <strong className="font-mono text-xs text-primary">
                  {Math.round(value * 100)}%
                </strong>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className={labelClass}>{t("demo.interviews.title")}</h4>
          <dl className="mt-2 grid grid-cols-2 gap-3">
            <StatItem
              label={t("demo.dashboard.upcomingInterviews")}
              value={stats.entrevistas.proximas}
            />
            <StatItem
              label={t("demo.dashboard.pastInterviews")}
              value={stats.entrevistas.pasadas}
            />
          </dl>
          <h5 className={`${labelClass} mt-4`}>{t("demo.dashboard.byResult")}</h5>
          <ul className="mt-2 space-y-1 text-sm text-muted">
            {resultRows.map(([labelKey, value]) => (
              <li key={labelKey} className="flex items-center justify-between gap-3">
                <span>{t(labelKey)}</span>
                <strong className="font-mono text-xs text-text">{value}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className={labelClass}>{t("demo.dashboard.last6Months")}</h4>
          <div className="mt-3 flex h-24 items-end gap-2" aria-hidden="true">
            {stats.por_mes.map((row) => (
              <div
                key={row.mes}
                className="flex-1 rounded-t-sm bg-primary/70"
                style={{ height: `${Math.max(4, Math.round((row.postulaciones / porMesMax) * 100))}%` }}
                title={`${row.mes}: ${row.postulaciones}`}
              />
            ))}
          </div>
          <div className="mt-1 flex gap-2">
            {stats.por_mes.map((row) => (
              <p key={row.mes} className="flex-1 text-center font-mono text-[10px] text-muted">
                {row.mes}
              </p>
            ))}
          </div>
        </div>

        <div>
          <h4 className={labelClass}>{t("demo.dashboard.avgDaysToApply")}</h4>
          <p className="mt-2 font-display text-2xl text-primary">
            {Math.round(stats.tiempos.dias_hasta_aplicar)}
          </p>
        </div>
      </div>
    </div>
  );
}

function ApplicationRow({
  application,
  busy,
  highlight,
  onStatusChange,
  onDelete,
  t,
  lang,
}: {
  application: Application;
  busy: boolean;
  highlight?: boolean;
  onStatusChange: (id: string, estado: Estado, nota?: string) => void;
  onDelete: (id: string) => void;
  t: Translate;
  lang: Lang;
}) {
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");

  return (
    <li
      id={`demo-app-${application.id}`}
      className={`card-surface flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg p-4${highlight ? " ring-2 ring-primary" : ""}`}
    >
      <div className="min-w-0 flex-1">
        <p className="truncate font-sans font-semibold text-text">
          {application.empresa}
          <span className="font-normal text-muted"> — {application.puesto}</span>
        </p>
        <p className="mt-0.5 font-mono text-xs text-muted">
          {application.modalidad
            ? `${t(modalidadLabelKey[application.modalidad])} · `
            : ""}
          {t(estadoLabelKey[application.estado])}
        </p>
      </div>

      <div>
        <label className="sr-only" htmlFor={`demo-nota-${application.id}`}>
          {t("demo.panel.statusNote")}
        </label>
        <input
          id={`demo-nota-${application.id}`}
          className="w-44 rounded-md border border-border bg-bg px-2 py-1.5 font-mono text-xs text-text placeholder:text-muted"
          placeholder={t("demo.panel.statusNote")}
          value={statusNote}
          disabled={busy}
          onChange={(event) => setStatusNote(event.target.value)}
        />
      </div>

      <label className="sr-only" htmlFor={`demo-estado-${application.id}`}>
        {t("demo.panel.changeStatusPrefix")} {application.empresa}
      </label>
      <select
        id={`demo-estado-${application.id}`}
        className="rounded-md border border-border bg-bg px-2 py-1.5 font-mono text-xs text-text"
        value={application.estado}
        disabled={busy}
        onChange={(event) => {
          const next = event.target.value as Estado;
          const nota = statusNote.trim();
          if (
            nota &&
            !window.confirm(
              `${t("demo.panel.statusChangeConfirm")}: ${t(estadoLabelKey[next])} — ${nota}`,
            )
          ) {
            return;
          }
          onStatusChange(application.id, next, nota || undefined);
          setStatusNote("");
        }}
      >
        {ESTADOS.map((estado) => (
          <option key={estado} value={estado}>
            {t(estadoLabelKey[estado])}
          </option>
        ))}
      </select>

      <button
        type="button"
        className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent transition-colors hover:border-accent disabled:opacity-50"
        disabled={busy}
        aria-label={`${t("demo.panel.delete")} ${application.empresa}`}
        onClick={() => {
          if (window.confirm(t("demo.panel.deleteConfirm"))) {
            onDelete(application.id);
          }
        }}
      >
        {t("demo.panel.delete")}
      </button>

      <div className="w-full space-y-4 border-t border-border pt-4">
        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "checklist" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.checklist.title")}
          </summary>
          <div className="mt-3">
            {openSection === "checklist" && (
              <ChecklistPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "documents" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.documents.title")}
          </summary>
          <div className="mt-3">
            {openSection === "documents" && (
              <DocumentsPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "contacts" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.contacts.title")}
          </summary>
          <div className="mt-3">
            {openSection === "contacts" && (
              <ContactsPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "interviews" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.interviews.title")}
          </summary>
          <div className="mt-3">
            {openSection === "interviews" && (
              <InterviewsPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "events" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.events.title")}
          </summary>
          <div className="mt-3">
            {openSection === "events" && (
              <EventsPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "edit" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.panel.editTitle")}
          </summary>
          <div className="mt-3">
            {openSection === "edit" && (
              <EditApplicationPanel application={application} lang={lang} />
            )}
          </div>
        </details>

        <details
          onToggle={(event) =>
            setOpenSection(event.currentTarget.open ? "detail" : null)
          }
        >
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.detail.title")}
          </summary>
          <div className="mt-3">
            {openSection === "detail" && (
              <ApplicationDetailPanel applicationId={application.id} lang={lang} />
            )}
          </div>
        </details>
      </div>
    </li>
  );
}


export default function ApplicationsPanel({ lang, onLogout }: Props) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();

  // Espejo de las reglas del servidor (applications/schemas): URL solo
  // http/https, fecha de calendario real YYYY-MM-DD y salario entero acotado.
  const isHttpUrlValue = (v: string): boolean => {
    if (v === "") return true;
    try {
      const u = new URL(v);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch {
      return false;
    }
  };
  const isCalendarDateValue = (v: string): boolean => {
    if (v === "") return true;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (!match) return false;
    const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  };
  const isValidSalaryValue = (v: string): boolean => {
    if (v === "") return true;
    const n = Number(v);
    return Number.isInteger(n) && n >= 0 && n <= 1_000_000_000;
  };

  const createSchema = z
    .object({
      empresa: z.string().trim().min(1, t("demo.auth.invalidData")).max(200),
      puesto: z.string().trim().min(1, t("demo.auth.invalidData")).max(200),
      modalidad: z
        .union([z.literal(""), z.enum(["remoto", "hibrido", "presencial"])])
        .optional(),
      estado: z
        .union([
          z.literal(""),
          z.enum([
            "guardada",
            "aplicado",
            "entrevista",
            "prueba",
            "oferta",
            "rechazo",
            "descartada",
          ]),
        ])
        .optional(),
      url: z
        .string()
        .trim()
        .max(2048, t("demo.auth.invalidData"))
        .refine(isHttpUrlValue, t("demo.auth.invalidData"))
        .optional(),
      ubicacion: z
        .string()
        .trim()
        .max(200, t("demo.auth.invalidData"))
        .optional(),
      salario_min: z
        .string()
        .trim()
        .refine(isValidSalaryValue, t("demo.auth.invalidData"))
        .optional(),
      salario_max: z
        .string()
        .trim()
        .refine(isValidSalaryValue, t("demo.auth.invalidData"))
        .optional(),
      moneda: z
        .string()
        .trim()
        .refine((v) => /^[A-Za-z]{3}$/.test(v), t("demo.auth.invalidData")),
      fuente: z
        .string()
        .trim()
        .max(100, t("demo.auth.invalidData"))
        .optional(),
      notas: z
        .string()
        .trim()
        .max(2000, t("demo.auth.invalidData"))
        .optional(),
      aplicado_en: z
        .string()
        .trim()
        .refine(isCalendarDateValue, t("demo.auth.invalidData"))
        .optional(),
    })
    .superRefine((values, ctx) => {
      const min = values.salario_min ? Number(values.salario_min) : null;
      const max = values.salario_max ? Number(values.salario_max) : null;
      if (isSalaryRangeInvalid(min, max)) {
        ctx.addIssue({
          code: "custom",
          path: ["salario_max"],
          message: t("demo.panel.salaryRangeError"),
        });
      }
    });
  type CreateValues = z.infer<typeof createSchema>;

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: {
      empresa: "",
      puesto: "",
      modalidad: "",
      estado: "",
      url: "",
      ubicacion: "",
      salario_min: "",
      salario_max: "",
      moneda: "MXN",
      fuente: "",
      notas: "",
      aplicado_en: "",
    },
  });

  const emptyFilters = { q: "", empresa: "", estado: "", desde: "", hasta: "" };
  const [filterDraft, setFilterDraft] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const me = useQuery({
    queryKey: ["postula", "me"],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await api.GET("/me");
      if (error || !data) {
        throw new Error(messageFromApiError(error) ?? "me");
      }
      return data.user;
    },
  });

  const stats = useQuery({
    queryKey: ["postula", "stats"],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await api.GET("/stats");
      if (error || !data) {
        throw new Error(messageFromApiError(error) ?? "stats");
      }
      return data;
    },
  });

  const applications = useInfiniteQuery({
    queryKey: ["postula", "applications", appliedFilters],
    retry: 1,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await api.GET("/applications", {
        params: {
          query: {
            limit: 20,
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(appliedFilters.q ? { q: appliedFilters.q } : {}),
            ...(appliedFilters.empresa ? { empresa: appliedFilters.empresa } : {}),
            ...(appliedFilters.estado
              ? { estado: appliedFilters.estado as Estado }
              : {}),
            ...(appliedFilters.desde ? { desde: appliedFilters.desde } : {}),
            ...(appliedFilters.hasta ? { hasta: appliedFilters.hasta } : {}),
          },
        },
      });
      if (error || !data) {
        throw new Error(messageFromApiError(error) ?? "applications");
      }
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const applicationItems =
    applications.data?.pages.flatMap((page) => page.applications) ?? [];

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["postula", "applications"] });
    void queryClient.invalidateQueries({ queryKey: ["postula", "stats"] });
  };

  // Llave de idempotencia estable por intento de alta: si la respuesta se
  // pierde y se reenvía el mismo formulario, la API devuelve la postulación
  // ya creada (200) sin duplicar. Se regenera tras cada alta exitosa.
  const createIdempotencyKey = useRef(crypto.randomUUID());

  const createApplication = useMutation({
    mutationFn: async (values: CreateValues) => {
      const { data, error, response } = await api.POST("/applications", {
        body: {
          empresa: values.empresa,
          puesto: values.puesto,
          moneda: (values.moneda || "MXN").toUpperCase(),
          ...(values.modalidad ? { modalidad: values.modalidad } : {}),
          ...(values.estado ? { estado: values.estado } : {}),
          ...(values.url ? { url: values.url } : {}),
          ...(values.ubicacion ? { ubicacion: values.ubicacion } : {}),
          ...(values.salario_min
            ? { salario_min: Number(values.salario_min) }
            : {}),
          ...(values.salario_max
            ? { salario_max: Number(values.salario_max) }
            : {}),
          ...(values.fuente ? { fuente: values.fuente } : {}),
          ...(values.notas ? { notas: values.notas } : {}),
          ...(values.aplicado_en ? { aplicado_en: values.aplicado_en } : {}),
        },
        headers: { "Idempotency-Key": createIdempotencyKey.current },
      });
      if (error || !data) {
        throw new Error(apiErrorText(response?.status, error, t));
      }
      return data.application;
    },
    onSuccess: () => {
      createIdempotencyKey.current = crypto.randomUUID();
      createForm.reset();
      invalidate();
    },
  });

  const changeStatus = useMutation({
    mutationFn: async ({
      id,
      estado,
      nota,
    }: {
      id: string;
      estado: Estado;
      nota?: string;
    }) => {
      const { data, error, response } = await api.PATCH(
        "/applications/{id}/estado",
        {
          params: { path: { id } },
          body: { estado, ...(nota ? { nota } : {}) },
        },
      );
      if (error || !data) {
        throw new Error(apiErrorText(response?.status, error, t));
      }
      return data.application;
    },
    onSuccess: invalidate,
  });

  const deleteApplication = useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.DELETE("/applications/{id}", {
        params: { path: { id } },
      });
      if (error) {
        throw new Error(apiErrorText(response?.status, error, t));
      }
    },
    onSuccess: invalidate,
  });

  const onCreate = (values: CreateValues) =>
    createApplication.mutate(values);

  const handleConverted = (id: string) => {
    setSistemaTab("realizadas");
    setFilterDraft(emptyFilters);
    setAppliedFilters(emptyFilters);
    setHighlightedId(id);
    window.setTimeout(() => {
      document
        .getElementById(`demo-app-${id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 800);
  };

  // Solo las mutaciones en curso bloquean la fila: TanStack conserva
  // `variables` tras terminar, y usarlas sin `isPending` dejaba el botón
  // de borrar deshabilitado para siempre en esa postulación.
  const busyId = changeStatus.isPending
    ? changeStatus.variables?.id
    : deleteApplication.isPending
      ? deleteApplication.variables
      : undefined;

  const [sessionOpen, setSessionOpen] = useState(true);
  const [profileComplete, setProfileComplete] = useState(false);
  const [sistemaTab, setSistemaTab] = useState<"crear" | "realizadas">(
    "crear",
  );
  const [createTab, setCreateTab] = useState<"new" | "postings">("new");
  const [showDeleteConfig, setShowDeleteConfig] = useState(false);
  const [deleteConfirmWord, setDeleteConfirmWord] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const expectedDeleteWord = lang === "es" ? "ELIMINAR" : "DELETE";
  const isDemoAccount = isDemoAccountEmail(me.data?.email);

  const deleteAccountMutation = useMutation({
    // La API exige la contraseña actual en el cuerpo (contrato 1.8.0 vigente):
    // sin ella responde 400 y la cuenta no se borra.
    mutationFn: (password: string) =>
      api.DELETE("/me", { body: { password } }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setDeleteError(apiErrorText(response.status, error, t));
        return;
      }
      clearToken();
      onLogout();
    },
    onError: () => setDeleteError(t("demo.auth.genericError")),
  });

  return (
    <div className="space-y-6">
      <SessionBar
        email={me.data?.email}
        onLogout={onLogout}
        onSettings={() => setSessionOpen((open) => !open)}
        onDeleteAccount={
          !isDemoAccount && me.data
            ? () => {
                setDeleteError(null);
                setShowDeleteConfig(true);
              }
            : undefined
        }
        t={t}
      />

      {showDeleteConfig && (
        <section
          className="card-surface rounded-xl p-5 sm:p-6"
          aria-labelledby="demo-delete-title"
        >
          <h3
            id="demo-delete-title"
            className="font-sans text-base font-semibold text-accent"
          >
            {t("demo.account.deleteConfigTitle")}
          </h3>
          <p className="mt-2 text-sm text-muted">
            {t("demo.account.deleteConfigWarning")}
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <div className="min-w-0 flex-1">
              <label htmlFor="demo-cuenta-delete-confirm" className={labelClass}>
                {t("demo.account.typeToConfirm")}
              </label>
              <input
                id="demo-cuenta-delete-confirm"
                className={inputClass}
                value={deleteConfirmWord}
                onChange={(event) => setDeleteConfirmWord(event.target.value)}
                autoComplete="off"
              />
            </div>
            <div className="min-w-0 flex-1">
              <label htmlFor="demo-cuenta-delete-password" className={labelClass}>
                {t("demo.account.deletePassword")}
              </label>
              <input
                id="demo-cuenta-delete-password"
                type="password"
                className={inputClass}
                value={deletePassword}
                onChange={(event) => setDeletePassword(event.target.value)}
                autoComplete="current-password"
              />
              <p className="mt-1 text-xs text-muted">
                {t("demo.account.deletePasswordHint")}
              </p>
            </div>
            <button
              type="button"
              className="rounded-md border border-accent px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent transition-colors hover:bg-accent hover:text-white disabled:opacity-50"
              disabled={
                deleteConfirmWord.trim().toUpperCase() !== expectedDeleteWord ||
                deletePassword.length === 0 ||
                deleteAccountMutation.isPending
              }
              onClick={() => deleteAccountMutation.mutate(deletePassword)}
            >
              {t("demo.account.deleteAccountButton")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setShowDeleteConfig(false);
              setDeleteConfirmWord("");
              setDeletePassword("");
              setDeleteError(null);
            }}
            className="mt-4 rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
          >
            {t("demo.account.backToPanel")}
          </button>
          {deleteError && (
            <p className="mt-3 text-sm text-accent" role="alert">
              {deleteError}
            </p>
          )}
        </section>
      )}

      {sessionOpen && !showDeleteConfig && (
        <AccountPanel
          email={me.data?.email}
          userName={me.data?.nombre}
          lang={lang}
          onLogout={onLogout}
          onProfileComplete={setProfileComplete}
          onProfileSaved={() => setSessionOpen(false)}
        />
      )}

      {!profileComplete && !showDeleteConfig && (
        <p
          className="rounded-lg border border-accent-2 bg-surface-2 px-4 py-3 text-sm text-text"
          role="note"
        >
          {t("demo.account.completeProfileFirst")}
        </p>
      )}

      {profileComplete && !showDeleteConfig && (
      <div>
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label={t("demo.tabs.create")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={sistemaTab === "crear"}
            onClick={() => setSistemaTab("crear")}
            className={
              sistemaTab === "crear"
                ? "rounded-md bg-primary px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white"
                : "rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary"
            }
          >
            {t("demo.tabs.create")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={sistemaTab === "realizadas"}
            onClick={() => setSistemaTab("realizadas")}
            className={
              sistemaTab === "realizadas"
                ? "rounded-md bg-primary px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white"
                : "rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary"
            }
          >
            {t("demo.tabs.done")}
          </button>
        </div>

        {sistemaTab === "crear" ? (
          <>

      <section
        className="card-surface rounded-xl p-6"
        aria-label={t("demo.panel.createTitle")}
      >
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label={t("demo.panel.createTitle")}
        >
          <button
            type="button"
            role="tab"
            aria-selected={createTab === "new"}
            onClick={() => setCreateTab("new")}
            className={
              createTab === "new"
                ? "rounded-md bg-primary px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white"
                : "rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary"
            }
          >
            {t("demo.panel.createTitle")}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={createTab === "postings"}
            onClick={() => setCreateTab("postings")}
            className={
              createTab === "postings"
                ? "rounded-md bg-primary px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-white"
                : "rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary"
            }
          >
            {t("demo.jobpostings.title")}
          </button>
        </div>

        {createTab === "new" ? (
        <form
          className="mt-5"
          noValidate
          onSubmit={createForm.handleSubmit(onCreate)}
        >

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField
            id="demo-empresa"
            label={t("demo.panel.company")}
            error={createForm.formState.errors.empresa?.message}
            fieldProps={createForm.register("empresa")}
          />

          <TextField
            id="demo-puesto"
            label={t("demo.panel.role")}
            error={createForm.formState.errors.puesto?.message}
            fieldProps={createForm.register("puesto")}
          />

          <SelectField
            id="demo-modalidad"
            label={t("demo.panel.modality")}
            fieldProps={createForm.register("modalidad")}
          >
            <option value="">{t("demo.panel.modalityNone")}</option>
            {MODALIDADES.map((modalidad) => (
              <option key={modalidad} value={modalidad}>
                {t(modalidadLabelKey[modalidad])}
              </option>
            ))}
          </SelectField>

          <SelectField
            id="demo-estado"
            label={t("demo.panel.status")}
            fieldProps={createForm.register("estado")}
          >
            <option value="">{t("demo.panel.modalityNone")}</option>
            {ESTADOS.map((estado) => (
              <option key={estado} value={estado}>
                {t(estadoLabelKey[estado])}
              </option>
            ))}
          </SelectField>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <TextField
            id="demo-url"
            label={t("demo.panel.url")}
            type="url"
            error={createForm.formState.errors.url?.message}
            fieldProps={createForm.register("url")}
          />
          <TextField
            id="demo-ubicacion"
            label={t("demo.panel.location")}
            error={createForm.formState.errors.ubicacion?.message}
            fieldProps={createForm.register("ubicacion")}
          />
          <TextField
            id="demo-salario-min"
            label={t("demo.panel.salaryMin")}
            type="number"
            error={createForm.formState.errors.salario_min?.message}
            fieldProps={createForm.register("salario_min")}
          />
          <TextField
            id="demo-salario-max"
            label={t("demo.panel.salaryMax")}
            type="number"
            error={createForm.formState.errors.salario_max?.message}
            fieldProps={createForm.register("salario_max")}
          />
          <TextField
            id="demo-moneda"
            label={t("demo.panel.currency")}
            error={createForm.formState.errors.moneda?.message}
            fieldProps={createForm.register("moneda")}
          />
          <TextField
            id="demo-fuente"
            label={t("demo.panel.source")}
            error={createForm.formState.errors.fuente?.message}
            fieldProps={createForm.register("fuente")}
          />
          <TextField
            id="demo-aplicado-en"
            label={t("demo.panel.appliedOn")}
            type="date"
            error={createForm.formState.errors.aplicado_en?.message}
            fieldProps={createForm.register("aplicado_en")}
          />
          <div>
            <label htmlFor="demo-notas" className={labelClass}>
              {t("demo.panel.notes")}
            </label>
            <textarea
              id="demo-notas"
              className={inputClass}
              rows={3}
              {...createForm.register("notas")}
            />
            {createForm.formState.errors.notas && (
              <p className="mt-1 text-sm text-accent" role="alert">
                {createForm.formState.errors.notas.message}
              </p>
            )}
          </div>
        </div>

        <SubmitButton className="mt-5" disabled={createApplication.isPending}>
          {createApplication.isPending ? t("demo.loading") : t("demo.panel.create")}
        </SubmitButton>
        {createApplication.isError && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {createApplication.error.message}
          </p>
        )}
      </form>
        ) : (
          <JobPostingsPanel lang={lang} onConverted={handleConverted} />
        )}
      </section>
          </>
        ) : (
          <>
      <details className="card-surface rounded-xl p-6">
        <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
          {t("demo.filters.title")}
        </summary>

        <form
          className="mt-5"
          noValidate
          onSubmit={(event) => {
          event.preventDefault();
          setAppliedFilters(filterDraft);
        }}
      >
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="demo-filtro-q" className={labelClass}>
              {t("demo.filters.search")}
            </label>
            <input
              id="demo-filtro-q"
              className={inputClass}
              value={filterDraft.q}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, q: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-filtro-empresa" className={labelClass}>
              {t("demo.panel.company")}
            </label>
            <input
              id="demo-filtro-empresa"
              className={inputClass}
              value={filterDraft.empresa}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, empresa: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-filtro-estado" className={labelClass}>
              {t("demo.filters.status")}
            </label>
            <select
              id="demo-filtro-estado"
              className={inputClass}
              value={filterDraft.estado}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, estado: event.target.value })
              }
            >
              <option value="">{t("demo.panel.modalityNone")}</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {t(estadoLabelKey[estado])}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="demo-filtro-desde" className={labelClass}>
              {t("demo.filters.from")}
            </label>
            <input
              id="demo-filtro-desde"
              type="date"
              className={inputClass}
              value={filterDraft.desde}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, desde: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-filtro-hasta" className={labelClass}>
              {t("demo.filters.to")}
            </label>
            <input
              id="demo-filtro-hasta"
              type="date"
              className={inputClass}
              value={filterDraft.hasta}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, hasta: event.target.value })
              }
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <SubmitButton>{t("demo.filters.apply")}</SubmitButton>
          <button
            type="button"
            className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
            onClick={() => {
              setFilterDraft(emptyFilters);
              setAppliedFilters(emptyFilters);
            }}
          >
            {t("demo.filters.clear")}
          </button>
        </div>
        </form>
      </details>

      <section aria-labelledby="demo-list-title">
        <h3 id="demo-list-title" className="font-sans text-base font-semibold text-text">
          {t("demo.panel.listTitle")}
        </h3>

        {applications.isPending && (
          <p className="mt-3 font-mono text-sm text-muted">
            {t("demo.loading")} {t("demo.coldStart")}
          </p>
        )}
        {applications.isError && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {t("demo.auth.genericError")}{" "}
            <button
              type="button"
              onClick={() => applications.refetch()}
              className="text-primary underline underline-offset-4 hover:text-accent"
            >
              {t("demo.retry")}
            </button>
          </p>
        )}
        {applications.data && applicationItems.length === 0 && (
          <p className="mt-3 text-muted">{t("demo.panel.empty")}</p>
        )}

        <ul className="mt-4 space-y-3">
          {applicationItems.map((application) => (
            <ApplicationRow
              key={application.id}
              application={application}
              busy={busyId === application.id}
              highlight={highlightedId === application.id}
              onStatusChange={(id, estado, nota) =>
                changeStatus.mutate({ id, estado, nota })
              }
              onDelete={(id) => deleteApplication.mutate(id)}
              t={t}
              lang={lang}
            />
          ))}
        </ul>

        {applications.hasNextPage && (
          <button
            type="button"
            className="mt-4 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
            disabled={applications.isFetchingNextPage}
            onClick={() => applications.fetchNextPage()}
          >
            {t("demo.loadMore")}
          </button>
        )}

        {(changeStatus.isError || deleteApplication.isError) && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {(changeStatus.error ?? deleteApplication.error)?.message}
          </p>
        )}
      </section>

      {stats.data && <StatsCards stats={stats.data} t={t} />}
          </>
        )}
      </div>
      )}
    </div>
  );
}
