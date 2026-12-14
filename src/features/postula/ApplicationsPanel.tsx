import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, messageFromApiError } from "./client";
import {
  ChecklistPanel,
  ContactsPanel,
  DocumentsPanel,
  EditApplicationPanel,
  EventsPanel,
  InterviewsPanel,
  JobPostingsPanel,
} from "./AssistedPanels";
import { SelectField, StatItem, SubmitButton, TextField } from "./fields";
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
  t,
}: {
  email: string | undefined;
  onLogout: () => void;
  t: Translate;
}) {
  return (
    <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4">
      <p className="font-mono text-sm text-muted">
        {t("demo.panel.session")}{" "}
        <span className="text-text">{email ?? "…"}</span>
      </p>
      <button
        type="button"
        onClick={onLogout}
        className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
      >
        {t("demo.panel.logout")}
      </button>
    </div>
  );
}

function StatsCards({ stats, t }: { stats: Stats; t: Translate }) {
  return (
    <dl className="grid grid-cols-3 gap-4">
      {(
        [
          ["demo.panel.statsTotal", stats.resumen.total],
          ["demo.stats.interviews", stats.entrevistas.total],
          ["demo.panel.statsContacts", stats.contactos.total],
        ] as Array<[UIKey, number]>
      ).map(([labelKey, value]) => (
        <div key={labelKey} className="card-surface rounded-lg px-4 py-3">
          <StatItem label={t(labelKey)} value={value} />
        </div>
      ))}
    </dl>
  );
}

function ApplicationRow({
  application,
  busy,
  onStatusChange,
  onDelete,
  t,
  lang,
}: {
  application: Application;
  busy: boolean;
  onStatusChange: (id: string, estado: Estado) => void;
  onDelete: (id: string) => void;
  t: Translate;
  lang: Lang;
}) {
  const [openSection, setOpenSection] = useState<string | null>(null);

  return (
    <li className="card-surface flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg p-4">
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

      <label className="sr-only" htmlFor={`demo-estado-${application.id}`}>
        {t("demo.panel.changeStatusPrefix")} {application.empresa}
      </label>
      <select
        id={`demo-estado-${application.id}`}
        className="rounded-md border border-border bg-bg px-2 py-1.5 font-mono text-xs text-text"
        value={application.estado}
        disabled={busy}
        onChange={(event) =>
          onStatusChange(application.id, event.target.value as Estado)
        }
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
        <details>
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.checklist.title")}
          </summary>
          <div className="mt-3">
            <ChecklistPanel applicationId={application.id} lang={lang} />
          </div>
        </details>

        <details>
          <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.documents.title")}
          </summary>
          <div className="mt-3">
            <DocumentsPanel applicationId={application.id} lang={lang} />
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
      </div>
    </li>
  );
}

export default function ApplicationsPanel({ lang, onLogout }: Props) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();

  const createSchema = z.object({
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
  });
  type CreateValues = z.infer<typeof createSchema>;

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { empresa: "", puesto: "", modalidad: "", estado: "" },
  });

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

  const applications = useQuery({
    queryKey: ["postula", "applications"],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await api.GET("/applications", {
        params: { query: { limit: 20 } },
      });
      if (error || !data) {
        throw new Error(messageFromApiError(error) ?? "applications");
      }
      return data.applications;
    },
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["postula", "applications"] });
    void queryClient.invalidateQueries({ queryKey: ["postula", "stats"] });
  };

  const createApplication = useMutation({
    mutationFn: async (values: CreateValues) => {
      const { data, error, response } = await api.POST("/applications", {
        body: {
          empresa: values.empresa,
          puesto: values.puesto,
          moneda: "MXN",
          ...(values.modalidad ? { modalidad: values.modalidad } : {}),
          ...(values.estado ? { estado: values.estado } : {}),
        },
      });
      if (error || !data) {
        throw new Error(
          response?.status === 429
            ? t("demo.rateLimited")
            : (messageFromApiError(error) ?? t("demo.auth.genericError")),
        );
      }
      return data.application;
    },
    onSuccess: () => {
      createForm.reset();
      invalidate();
    },
  });

  const changeStatus = useMutation({
    mutationFn: async ({ id, estado }: { id: string; estado: Estado }) => {
      const { data, error, response } = await api.PATCH(
        "/applications/{id}/estado",
        { params: { path: { id } }, body: { estado } },
      );
      if (error || !data) {
        throw new Error(
          response?.status === 429
            ? t("demo.rateLimited")
            : (messageFromApiError(error) ?? t("demo.auth.genericError")),
        );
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
        throw new Error(
          response?.status === 429
            ? t("demo.rateLimited")
            : (messageFromApiError(error) ?? t("demo.auth.genericError")),
        );
      }
    },
    onSuccess: invalidate,
  });

  const onCreate = (values: CreateValues) =>
    createApplication.mutate(values);

  // Solo las mutaciones en curso bloquean la fila: TanStack conserva
  // `variables` tras terminar, y usarlas sin `isPending` dejaba el botón
  // de borrar deshabilitado para siempre en esa postulación.
  const busyId = changeStatus.isPending
    ? changeStatus.variables?.id
    : deleteApplication.isPending
      ? deleteApplication.variables
      : undefined;

  return (
    <div className="space-y-6">
      <SessionBar email={me.data?.email} onLogout={onLogout} t={t} />

      {stats.data && <StatsCards stats={stats.data} t={t} />}

      <form
        className="card-surface rounded-xl p-6"
        noValidate
        onSubmit={createForm.handleSubmit(onCreate)}
      >
        <h3 className="font-sans text-base font-semibold text-text">
          {t("demo.panel.createTitle")}
        </h3>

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

        <SubmitButton className="mt-5" disabled={createApplication.isPending}>
          {createApplication.isPending ? t("demo.loading") : t("demo.panel.create")}
        </SubmitButton>
        {createApplication.isError && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {createApplication.error.message}
          </p>
        )}
      </form>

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
        {applications.data && applications.data.length === 0 && (
          <p className="mt-3 text-muted">{t("demo.panel.empty")}</p>
        )}

        <ul className="mt-4 space-y-3">
          {applications.data?.map((application) => (
            <ApplicationRow
              key={application.id}
              application={application}
              busy={busyId === application.id}
              onStatusChange={(id, estado) =>
                changeStatus.mutate({ id, estado })
              }
              onDelete={(id) => deleteApplication.mutate(id)}
              t={t}
              lang={lang}
            />
          ))}
        </ul>

        {(changeStatus.isError || deleteApplication.isError) && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {(changeStatus.error ?? deleteApplication.error)?.message}
          </p>
        )}
      </section>

      <JobPostingsPanel lang={lang} />
    </div>
  );
}
