import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, messageFromApiError } from "./client";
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

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text";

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
      <div className="card-surface flex flex-wrap items-center justify-between gap-3 rounded-xl px-5 py-4">
        <p className="font-mono text-sm text-muted">
          {t("demo.panel.session")}{" "}
          <span className="text-text">{me.data?.email ?? "…"}</span>
        </p>
        <button
          type="button"
          onClick={onLogout}
          className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary hover:text-accent"
        >
          {t("demo.panel.logout")}
        </button>
      </div>

      {stats.data && (
        <dl className="grid grid-cols-3 gap-4">
          {(
            [
              ["demo.panel.statsTotal", stats.data.resumen.total],
              ["demo.stats.interviews", stats.data.entrevistas.total],
              ["demo.panel.statsContacts", stats.data.contactos.total],
            ] as Array<[UIKey, number]>
          ).map(([labelKey, value]) => (
            <div key={labelKey} className="card-surface rounded-lg px-4 py-3">
              <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
                {t(labelKey)}
              </dt>
              <dd className="mt-1 font-display text-lg text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      )}

      <form
        className="card-surface rounded-xl p-6"
        noValidate
        onSubmit={createForm.handleSubmit(onCreate)}
      >
        <h3 className="font-sans text-base font-semibold text-text">
          {t("demo.panel.createTitle")}
        </h3>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="demo-empresa" className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
              {t("demo.panel.company")}
            </label>
            <input
              id="demo-empresa"
              className={inputClass}
              aria-invalid={!!createForm.formState.errors.empresa}
              {...createForm.register("empresa")}
            />
            {createForm.formState.errors.empresa && (
              <p className="mt-1 text-sm text-accent" role="alert">
                {createForm.formState.errors.empresa.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="demo-puesto" className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
              {t("demo.panel.role")}
            </label>
            <input
              id="demo-puesto"
              className={inputClass}
              aria-invalid={!!createForm.formState.errors.puesto}
              {...createForm.register("puesto")}
            />
            {createForm.formState.errors.puesto && (
              <p className="mt-1 text-sm text-accent" role="alert">
                {createForm.formState.errors.puesto.message}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="demo-modalidad" className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
              {t("demo.panel.modality")}
            </label>
            <select id="demo-modalidad" className={inputClass} {...createForm.register("modalidad")}>
              <option value="">{t("demo.panel.modalityNone")}</option>
              {MODALIDADES.map((modalidad) => (
                <option key={modalidad} value={modalidad}>
                  {t(modalidadLabelKey[modalidad])}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="demo-estado" className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
              {t("demo.panel.status")}
            </label>
            <select id="demo-estado" className={inputClass} {...createForm.register("estado")}>
              <option value="">{t("demo.panel.modalityNone")}</option>
              {ESTADOS.map((estado) => (
                <option key={estado} value={estado}>
                  {t(estadoLabelKey[estado])}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={createApplication.isPending}
          className="mt-5 rounded-lg bg-primary px-5 py-2.5 font-mono text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {createApplication.isPending ? t("demo.loading") : t("demo.panel.create")}
        </button>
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
            <li
              key={application.id}
              className="card-surface flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg p-4"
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

              <label className="sr-only" htmlFor={`demo-estado-${application.id}`}>
                {t("demo.panel.changeStatusPrefix")} {application.empresa}
              </label>
              <select
                id={`demo-estado-${application.id}`}
                className="rounded-md border border-border bg-bg px-2 py-1.5 font-mono text-xs text-text"
                value={application.estado}
                disabled={busyId === application.id}
                onChange={(event) =>
                  changeStatus.mutate({
                    id: application.id,
                    estado: event.target.value as Estado,
                  })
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
                disabled={busyId === application.id}
                aria-label={`${t("demo.panel.delete")} ${application.empresa}`}
                onClick={() => {
                  if (window.confirm(t("demo.panel.deleteConfirm"))) {
                    deleteApplication.mutate(application.id);
                  }
                }}
              >
                {t("demo.panel.delete")}
              </button>
            </li>
          ))}
        </ul>

        {(changeStatus.isError || deleteApplication.isError) && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {(changeStatus.error ?? deleteApplication.error)?.message}
          </p>
        )}
      </section>
    </div>
  );
}
