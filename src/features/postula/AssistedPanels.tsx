import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { api, messageFromApiError } from "./client";
import { SubmitButton, TextField, inputClass, labelClass } from "./fields";
import type { components } from "./types";
import type { Lang, UIKey } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

type Translate = (key: UIKey) => string;
type DocumentItem = components["schemas"]["Document"];
type DocumentTipo = DocumentItem["tipo"];
type JobPosting = components["schemas"]["JobPosting"];

const retryButtonClass =
  "text-primary underline underline-offset-4 hover:text-accent";
const smallDangerClass =
  "rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent transition-colors hover:border-accent disabled:opacity-50";

/** Errores de la demo: 403 = límite de la cuenta demo; 422 = sin título legible. */
function apiErrorText(
  status: number | undefined,
  error: unknown,
  t: Translate,
): string {
  if (status === 403) return t("demo.panel.demoLimit");
  if (status === 422) return t("demo.panel.importNoTitle");
  return messageFromApiError(error) ?? t("demo.auth.genericError");
}

function QueryStates({
  isPending,
  isError,
  onRetry,
  t,
}: {
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  t: Translate;
}) {
  if (isPending) {
    return <p className="font-mono text-xs text-muted">{t("demo.coldStart")}</p>;
  }
  if (isError) {
    return (
      <p className="font-mono text-xs text-muted">
        {t("demo.auth.genericError")}{" "}
        <button type="button" onClick={onRetry} className={retryButtonClass}>
          {t("demo.retry")}
        </button>
      </p>
    );
  }
  return null;
}

/**
 * Checklist de una postulación: pasos con texto y marca de completado.
 * Los límites de la cuenta demo (máx. 20 por postulación) vienen del servidor.
 */
export function ChecklistPanel({
  applicationId,
  lang,
}: {
  applicationId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const queryKey = ["postula", "checklist", applicationId] as const;
  const checklist = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/checklist",
        { params: { path: { id: applicationId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.checklistItems;
    },
  });

  const form = useForm<{ texto: string }>({
    resolver: zodResolver(
      z.object({
        texto: z.string().trim().min(1, t("demo.auth.invalidData")),
      }),
    ),
    defaultValues: { texto: "" },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey });

  const createItem = useMutation({
    mutationFn: (texto: string) =>
      api.POST("/applications/{id}/checklist", {
        params: { path: { id: applicationId } },
        body: { texto },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      form.reset();
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const toggleItem = useMutation({
    mutationFn: (item: { id: string; completado: boolean }) =>
      api.PATCH("/applications/{id}/checklist/{itemId}", {
        params: { path: { id: applicationId, itemId: item.id } },
        body: { completado: !item.completado },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const deleteItem = useMutation({
    mutationFn: (itemId: string) =>
      api.DELETE("/applications/{id}/checklist/{itemId}", {
        params: { path: { id: applicationId, itemId } },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const busy =
    createItem.isPending || toggleItem.isPending || deleteItem.isPending;

  return (
    <div>
      <QueryStates
        isPending={checklist.isPending}
        isError={checklist.isError}
        onRetry={() => checklist.refetch()}
        t={t}
      />

      {checklist.data && checklist.data.length === 0 && (
        <p className="text-sm text-muted">{t("demo.checklist.empty")}</p>
      )}

      {checklist.data && checklist.data.length > 0 && (
        <ul className="space-y-2">
          {checklist.data.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center gap-x-3 gap-y-2"
            >
              <label className="flex min-w-0 flex-1 items-center gap-2">
                <input
                  type="checkbox"
                  checked={item.completado}
                  disabled={busy}
                  onChange={() =>
                    toggleItem.mutate({ id: item.id, completado: item.completado })
                  }
                  className="h-4 w-4 shrink-0 accent-primary"
                />
                <span
                  className={
                    item.completado
                      ? "text-sm text-muted line-through"
                      : "text-sm text-text"
                  }
                >
                  {item.texto}
                </span>
              </label>
              <button
                type="button"
                className={smallDangerClass}
                disabled={busy}
                onClick={() => deleteItem.mutate(item.id)}
              >
                {t("demo.checklist.delete")}
              </button>
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={form.handleSubmit((values) => createItem.mutate(values.texto))}
      >
        <div className="min-w-0 flex-1">
          <TextField
            id={`demo-checklist-${applicationId}`}
            label={t("demo.checklist.text")}
            error={form.formState.errors.texto?.message}
            fieldProps={form.register("texto")}
          />
        </div>
        <SubmitButton disabled={form.formState.isSubmitting || busy}>
          {form.formState.isSubmitting
            ? t("demo.loading")
            : t("demo.checklist.add")}
        </SubmitButton>
      </form>

      {serverError && (
        <p className="mt-3 text-sm text-accent" role="alert">
          {serverError}
        </p>
      )}
    </div>
  );
}

const DOCUMENT_TYPE_KEYS: Record<DocumentTipo, UIKey> = {
  cv: "demo.documents.typeCv",
  carta: "demo.documents.typeCover",
  otro: "demo.documents.typeOther",
};

/**
 * Documentos de una postulación: al crearlos, el servidor genera el borrador
 * desde una plantilla con los datos guardados (sin IA). Se pueden ver el
 * contenido, editar título/contenido y borrar.
 */
export function DocumentsPanel({
  applicationId,
  lang,
}: {
  applicationId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");

  const queryKey = ["postula", "documents", applicationId] as const;
  const documents = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/documents",
        { params: { path: { id: applicationId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.documents;
    },
  });

  const form = useForm<{ tipo: DocumentTipo }>({
    resolver: zodResolver(
      z.object({ tipo: z.enum(["cv", "carta", "otro"]) }),
    ),
    defaultValues: { tipo: "cv" },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey });

  const createDocument = useMutation({
    mutationFn: (tipo: DocumentTipo) =>
      api.POST("/applications/{id}/documents", {
        params: { path: { id: applicationId } },
        body: { tipo },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const updateDocument = useMutation({
    mutationFn: (documentId: string) =>
      api.PATCH("/applications/{id}/documents/{documentId}", {
        params: { path: { id: applicationId, documentId } },
        body: { titulo: draftTitle, contenido: draftContent },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      setEditingId(null);
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const deleteDocument = useMutation({
    mutationFn: (documentId: string) =>
      api.DELETE("/applications/{id}/documents/{documentId}", {
        params: { path: { id: applicationId, documentId } },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      invalidate();
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const busy =
    createDocument.isPending ||
    updateDocument.isPending ||
    deleteDocument.isPending;

  const startEditing = (doc: DocumentItem) => {
    setEditingId(doc.id);
    setDraftTitle(doc.titulo);
    setDraftContent(doc.contenido);
    setServerError(null);
  };

  return (
    <div>
      <QueryStates
        isPending={documents.isPending}
        isError={documents.isError}
        onRetry={() => documents.refetch()}
        t={t}
      />

      {documents.data && documents.data.length === 0 && (
        <p className="text-sm text-muted">{t("demo.documents.empty")}</p>
      )}

      {documents.data && documents.data.length > 0 && (
        <ul className="space-y-3">
          {documents.data.map((doc) => (
            <li
              key={doc.id}
              className="rounded-md border border-border bg-bg p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="min-w-0 font-sans text-sm font-semibold text-text">
                  {doc.titulo}
                  <span className="ml-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                    {t(DOCUMENT_TYPE_KEYS[doc.tipo])}
                  </span>
                </p>
                <div className="flex gap-2">
                  {editingId !== doc.id && (
                    <button
                      type="button"
                      className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
                      disabled={busy}
                      onClick={() => startEditing(doc)}
                    >
                      {t("demo.documents.edit")}
                    </button>
                  )}
                  <button
                    type="button"
                    className={smallDangerClass}
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(t("demo.panel.deleteConfirm"))) {
                        deleteDocument.mutate(doc.id);
                      }
                    }}
                  >
                    {t("demo.documents.delete")}
                  </button>
                </div>
              </div>

              {editingId === doc.id ? (
                <form
                  className="mt-3 space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    updateDocument.mutate(doc.id);
                  }}
                >
                  <div>
                    <label htmlFor={`demo-doc-title-${doc.id}`} className={labelClass}>
                      {t("demo.documents.docTitle")}
                    </label>
                    <input
                      id={`demo-doc-title-${doc.id}`}
                      className={inputClass}
                      value={draftTitle}
                      onChange={(event) => setDraftTitle(event.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor={`demo-doc-content-${doc.id}`} className={labelClass}>
                      {t("demo.documents.content")}
                    </label>
                    <textarea
                      id={`demo-doc-content-${doc.id}`}
                      className={inputClass}
                      rows={8}
                      value={draftContent}
                      onChange={(event) => setDraftContent(event.target.value)}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton disabled={busy || updateDocument.isPending}>
                      {t("demo.documents.save")}
                    </SubmitButton>
                    <button
                      type="button"
                      className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-text transition-colors hover:border-primary hover:text-primary"
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                    >
                      {t("demo.documents.cancel")}
                    </button>
                  </div>
                </form>
              ) : (
                <details className="mt-2">
                  <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
                    {t("demo.documents.view")}
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-md border border-border bg-bg p-3 font-mono text-xs text-muted">
                    {doc.contenido}
                  </pre>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={form.handleSubmit((values) =>
          createDocument.mutate(values.tipo),
        )}
      >
        <div>
          <label htmlFor={`demo-doc-type-${applicationId}`} className={labelClass}>
            {t("demo.documents.type")}
          </label>
          <select
            id={`demo-doc-type-${applicationId}`}
            className={inputClass}
            {...form.register("tipo")}
          >
            {(Object.keys(DOCUMENT_TYPE_KEYS) as DocumentTipo[]).map((tipo) => (
              <option key={tipo} value={tipo}>
                {t(DOCUMENT_TYPE_KEYS[tipo])}
              </option>
            ))}
          </select>
        </div>
        <SubmitButton disabled={form.formState.isSubmitting || busy}>
          {form.formState.isSubmitting
            ? t("demo.loading")
            : t("demo.documents.create")}
        </SubmitButton>
      </form>

      {serverError && (
        <p className="mt-3 text-sm text-accent" role="alert">
          {serverError}
        </p>
      )}
    </div>
  );
}

const MODALITY_KEYS: Record<string, UIKey> = {
  remoto: "demo.modalidad.remoto",
  hibrido: "demo.modalidad.hibrido",
  presencial: "demo.modalidad.presencial",
};

/**
 * Vacantes importadas por URL: el servidor las descarga con protecciones
 * anti-SSRF y las parsea sin ejecutar JavaScript. Cada vacante se puede
 * convertir en postulación (la API responde 200 si ya lo estaba).
 */
export function JobPostingsPanel({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const queryKey = ["postula", "job-postings"] as const;
  const postings = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error, response } = await api.GET("/job-postings");
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.jobPostings;
    },
  });

  const form = useForm<{ url: string }>({
    resolver: zodResolver(
      z.object({ url: z.url(t("demo.auth.invalidData")) }),
    ),
    defaultValues: { url: "" },
  });

  const importPosting = useMutation({
    mutationFn: (url: string) =>
      api.POST("/job-postings/import-url", { body: { url } }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      form.reset();
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const convertPosting = useMutation({
    mutationFn: (postingId: string) =>
      api.POST("/job-postings/{id}/applications", {
        params: { path: { id: postingId } },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["postula", "applications"] });
      queryClient.invalidateQueries({ queryKey: ["postula", "stats"] });
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const busy = importPosting.isPending || convertPosting.isPending;
  const postingUrl = (posting: JobPosting) => posting.final_url ?? posting.url;

  return (
    <section aria-labelledby="demo-jobpostings-title">
      <h3
        id="demo-jobpostings-title"
        className="font-sans text-base font-semibold text-text"
      >
        {t("demo.jobpostings.title")}
      </h3>

      <div className="card-surface mt-4 rounded-xl p-5 sm:p-6">
        <QueryStates
          isPending={postings.isPending}
          isError={postings.isError}
          onRetry={() => postings.refetch()}
          t={t}
        />

        {postings.data && postings.data.length === 0 && (
          <p className="text-sm text-muted">{t("demo.jobpostings.empty")}</p>
        )}

        {postings.data && postings.data.length > 0 && (
          <ul className="space-y-3">
            {postings.data.map((posting) => (
              <li
                key={posting.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-bg p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-sans font-semibold text-text">
                    {posting.title}
                    {posting.company && (
                      <span className="font-normal text-muted">
                        {" "}
                        — {posting.company}
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-muted">
                    {posting.location ?? "—"}
                    {posting.modality
                      ? ` · ${t(MODALITY_KEYS[posting.modality])}`
                      : ""}
                    {posting.converted_at
                      ? ` · ${t("demo.jobpostings.converted")}`
                      : ""}
                  </p>
                </div>
                <a
                  href={postingUrl(posting)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-mono text-xs uppercase tracking-[0.14em] text-primary underline-offset-4 transition-colors hover:text-accent hover:underline"
                >
                  {t("demo.jobpostings.view")} <span aria-hidden="true">↗</span>
                </a>
                {!posting.converted_at && (
                  <button
                    type="button"
                    className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
                    disabled={busy}
                    onClick={() => convertPosting.mutate(posting.id)}
                  >
                    {t("demo.jobpostings.convert")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}

        <form
          className="mt-5 flex flex-wrap items-end gap-3"
          noValidate
          onSubmit={form.handleSubmit((values) =>
            importPosting.mutate(values.url),
          )}
        >
          <div className="min-w-0 flex-1">
            <TextField
              id="demo-jobposting-url"
              label={t("demo.jobpostings.url")}
              type="url"
              error={form.formState.errors.url?.message}
              fieldProps={form.register("url")}
            />
          </div>
          <SubmitButton disabled={form.formState.isSubmitting || busy}>
            {form.formState.isSubmitting
              ? t("demo.loading")
              : t("demo.jobpostings.import")}
          </SubmitButton>
        </form>

        {serverError && (
          <p className="mt-3 text-sm text-accent" role="alert">
            {serverError}
          </p>
        )}
      </div>
    </section>
  );
}
