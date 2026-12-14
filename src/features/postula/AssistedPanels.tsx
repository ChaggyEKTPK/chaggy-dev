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

type ContactItem = components["schemas"]["Contact"];
type InterviewItem = components["schemas"]["Interview"];
type ApplicationEventItem = components["schemas"]["ApplicationEvent"];
type ModalidadEntrevista = NonNullable<InterviewItem["modalidad"]>;
type ResultadoEntrevista = InterviewItem["resultado"];
type ApplicationItem = components["schemas"]["Application"];
type Modalidad = NonNullable<ApplicationItem["modalidad"]>;

const editButtonClass =
  "rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50";
const cancelButtonClass =
  "rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-text transition-colors hover:border-primary hover:text-primary";

/** Contactos de una postulación: nombre obligatorio; rol, email, LinkedIn y notas opcionales. */
export function ContactsPanel({
  applicationId,
  lang,
  enabled = true,
}: {
  applicationId: string;
  lang: Lang;
  enabled?: boolean;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    nombre: "",
    rol: "",
    email: "",
    linkedin: "",
    notas: "",
  });

  const queryKey = ["postula", "contacts", applicationId] as const;
  const contacts = useQuery({
    queryKey,
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/contacts",
        { params: { path: { id: applicationId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.contacts;
    },
  });

  const form = useForm<{
    nombre: string;
    rol: string;
    email: string;
    linkedin: string;
    notas: string;
  }>({
    resolver: zodResolver(
      z.object({
        nombre: z.string().trim().min(1, t("demo.auth.invalidData")),
        rol: z.string().trim(),
        email: z.string().trim(),
        linkedin: z.string().trim(),
        notas: z.string().trim(),
      }),
    ),
    defaultValues: { nombre: "", rol: "", email: "", linkedin: "", notas: "" },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createContact = useMutation({
    mutationFn: (values: {
      nombre: string;
      rol: string;
      email: string;
      linkedin: string;
      notas: string;
    }) =>
      api.POST("/applications/{id}/contacts", {
        params: { path: { id: applicationId } },
        body: {
          nombre: values.nombre,
          ...(values.rol ? { rol: values.rol } : {}),
          ...(values.email ? { email: values.email } : {}),
          ...(values.linkedin ? { linkedin: values.linkedin } : {}),
          ...(values.notas ? { notas: values.notas } : {}),
        },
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

  const updateContact = useMutation({
    mutationFn: (contactId: string) =>
      api.PATCH("/applications/{id}/contacts/{contactId}", {
        params: { path: { id: applicationId, contactId } },
        body: {
          nombre: draft.nombre,
          ...(draft.rol ? { rol: draft.rol } : {}),
          ...(draft.email ? { email: draft.email } : {}),
          ...(draft.linkedin ? { linkedin: draft.linkedin } : {}),
          ...(draft.notas ? { notas: draft.notas } : {}),
        },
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

  const deleteContact = useMutation({
    mutationFn: (contactId: string) =>
      api.DELETE("/applications/{id}/contacts/{contactId}", {
        params: { path: { id: applicationId, contactId } },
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
    createContact.isPending || updateContact.isPending || deleteContact.isPending;

  const startEditing = (contact: ContactItem) => {
    setEditingId(contact.id);
    setDraft({
      nombre: contact.nombre,
      rol: contact.rol ?? "",
      email: contact.email ?? "",
      linkedin: contact.linkedin ?? "",
      notas: contact.notas ?? "",
    });
    setServerError(null);
  };

  const setField =
    (field: keyof typeof draft) =>
    (event: React.ChangeEvent<HTMLInputElement>) =>
      setDraft((prev) => ({ ...prev, [field]: event.target.value }));

  return (
    <div>
      <QueryStates
        isPending={enabled && contacts.isPending}
        isError={contacts.isError}
        onRetry={() => contacts.refetch()}
        t={t}
      />

      {contacts.data && contacts.data.length === 0 && (
        <p className="text-sm text-muted">{t("demo.contacts.empty")}</p>
      )}

      {contacts.data && contacts.data.length > 0 && (
        <ul className="space-y-3">
          {contacts.data.map((contact) => (
            <li
              key={contact.id}
              className="rounded-md border border-border bg-bg p-3"
            >
              {editingId === contact.id ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (draft.nombre.trim()) updateContact.mutate(contact.id);
                  }}
                >
                  <div>
                    <label htmlFor={`demo-contact-name-${contact.id}`} className={labelClass}>
                      {t("demo.contacts.name")}
                    </label>
                    <input
                      id={`demo-contact-name-${contact.id}`}
                      className={inputClass}
                      value={draft.nombre}
                      onChange={setField("nombre")}
                    />
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`demo-contact-role-${contact.id}`} className={labelClass}>
                        {t("demo.contacts.role")}
                      </label>
                      <input
                        id={`demo-contact-role-${contact.id}`}
                        className={inputClass}
                        value={draft.rol}
                        onChange={setField("rol")}
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-contact-email-${contact.id}`} className={labelClass}>
                        {t("demo.contacts.email")}
                      </label>
                      <input
                        id={`demo-contact-email-${contact.id}`}
                        type="email"
                        className={inputClass}
                        value={draft.email}
                        onChange={setField("email")}
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-contact-linkedin-${contact.id}`} className={labelClass}>
                        {t("demo.contacts.linkedin")}
                      </label>
                      <input
                        id={`demo-contact-linkedin-${contact.id}`}
                        className={inputClass}
                        value={draft.linkedin}
                        onChange={setField("linkedin")}
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-contact-notes-${contact.id}`} className={labelClass}>
                        {t("demo.contacts.notes")}
                      </label>
                      <input
                        id={`demo-contact-notes-${contact.id}`}
                        className={inputClass}
                        value={draft.notas}
                        onChange={setField("notas")}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton disabled={busy || !draft.nombre.trim()}>
                      {t("demo.contacts.save")}
                    </SubmitButton>
                    <button
                      type="button"
                      className={cancelButtonClass}
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                    >
                      {t("demo.contacts.cancel")}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 font-sans text-sm font-semibold text-text">
                      {contact.nombre}
                      {contact.rol && (
                        <span className="ml-2 font-normal text-muted">
                          — {contact.rol}
                        </span>
                      )}
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={editButtonClass}
                        disabled={busy}
                        onClick={() => startEditing(contact)}
                      >
                        {t("demo.contacts.edit")}
                      </button>
                      <button
                        type="button"
                        className={smallDangerClass}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(t("demo.panel.deleteItemConfirm"))) {
                            deleteContact.mutate(contact.id);
                          }
                        }}
                      >
                        {t("demo.contacts.delete")}
                      </button>
                    </div>
                  </div>
                  {contact.email && (
                    <p className="mt-1 font-mono text-xs text-muted">{contact.email}</p>
                  )}
                  {contact.linkedin && (
                    <p className="mt-0.5 font-mono text-xs text-muted">
                      <a
                        href={contact.linkedin}
                        target="_blank"
                        rel="noreferrer"
                        className="underline-offset-4 hover:text-primary hover:underline"
                      >
                        {t("demo.contacts.linkedin")} <span aria-hidden="true">↗</span>
                      </a>
                    </p>
                  )}
                  {contact.notas && (
                    <p className="mt-1 text-sm text-muted">{contact.notas}</p>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-4 space-y-3"
        noValidate
        onSubmit={form.handleSubmit((values) => createContact.mutate(values))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            id={`demo-contact-new-name-${applicationId}`}
            label={t("demo.contacts.name")}
            error={form.formState.errors.nombre?.message}
            fieldProps={form.register("nombre")}
          />
          <TextField
            id={`demo-contact-new-role-${applicationId}`}
            label={t("demo.contacts.role")}
            error={form.formState.errors.rol?.message}
            fieldProps={form.register("rol")}
          />
          <TextField
            id={`demo-contact-new-email-${applicationId}`}
            label={t("demo.contacts.email")}
            type="email"
            error={form.formState.errors.email?.message}
            fieldProps={form.register("email")}
          />
          <TextField
            id={`demo-contact-new-linkedin-${applicationId}`}
            label={t("demo.contacts.linkedin")}
            error={form.formState.errors.linkedin?.message}
            fieldProps={form.register("linkedin")}
          />
        </div>
        <TextField
          id={`demo-contact-new-notes-${applicationId}`}
          label={t("demo.contacts.notes")}
          error={form.formState.errors.notas?.message}
          fieldProps={form.register("notas")}
        />
        <SubmitButton disabled={form.formState.isSubmitting || busy}>
          {form.formState.isSubmitting
            ? t("demo.loading")
            : t("demo.contacts.add")}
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

const INTERVIEW_MODALITY_KEYS: Record<ModalidadEntrevista, UIKey> = {
  presencial: "demo.interviews.modality.presencial",
  videollamada: "demo.interviews.modality.videollamada",
  telefonica: "demo.interviews.modality.telefonica",
  otra: "demo.interviews.modality.otra",
};

const INTERVIEW_RESULT_KEYS: Record<ResultadoEntrevista, UIKey> = {
  pendiente: "demo.interviews.result.pendiente",
  paso: "demo.interviews.result.paso",
  no_paso: "demo.interviews.result.no_paso",
};

const MODALIDADES_ENTREVISTA = Object.keys(
  INTERVIEW_MODALITY_KEYS,
) as ModalidadEntrevista[];
const RESULTADOS_ENTREVISTA = Object.keys(
  INTERVIEW_RESULT_KEYS,
) as ResultadoEntrevista[];

function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDateTime(iso: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "es" ? "es-ES" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));
}

/** Entrevistas de una postulación: etapa y fecha obligatorias; modalidad y resultado con texto localizado. */
export function InterviewsPanel({
  applicationId,
  lang,
  enabled = true,
}: {
  applicationId: string;
  lang: Lang;
  enabled?: boolean;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState({
    etapa: "",
    fecha: "",
    modalidad: "" as ModalidadEntrevista | "",
    entrevistador: "",
    notas: "",
    resultado: "pendiente" as ResultadoEntrevista,
  });

  const queryKey = ["postula", "interviews", applicationId] as const;
  const interviews = useQuery({
    queryKey,
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/interviews",
        { params: { path: { id: applicationId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.interviews;
    },
  });

  const form = useForm<{
    etapa: string;
    fecha: string;
    modalidad: ModalidadEntrevista | "";
    entrevistador: string;
    notas: string;
    resultado: ResultadoEntrevista;
  }>({
    resolver: zodResolver(
      z.object({
        etapa: z.string().trim().min(1, t("demo.auth.invalidData")),
        fecha: z.string().min(1, t("demo.auth.invalidData")),
        modalidad: z.enum(["presencial", "videollamada", "telefonica", "otra", ""]),
        entrevistador: z.string().trim(),
        notas: z.string().trim(),
        resultado: z.enum(["pendiente", "paso", "no_paso"]),
      }),
    ),
    defaultValues: {
      etapa: "",
      fecha: "",
      modalidad: "",
      entrevistador: "",
      notas: "",
      resultado: "pendiente",
    },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createInterview = useMutation({
    mutationFn: (values: {
      etapa: string;
      fecha: string;
      modalidad: ModalidadEntrevista | "";
      entrevistador: string;
      notas: string;
      resultado: ResultadoEntrevista;
    }) =>
      api.POST("/applications/{id}/interviews", {
        params: { path: { id: applicationId } },
        body: {
          etapa: values.etapa,
          fecha: new Date(values.fecha).toISOString(),
          ...(values.modalidad ? { modalidad: values.modalidad } : {}),
          ...(values.entrevistador ? { entrevistador: values.entrevistador } : {}),
          ...(values.notas ? { notas: values.notas } : {}),
          resultado: values.resultado,
        },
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

  const updateInterview = useMutation({
    mutationFn: (interviewId: string) =>
      api.PATCH("/applications/{id}/interviews/{interviewId}", {
        params: { path: { id: applicationId, interviewId } },
        body: {
          etapa: draft.etapa,
          fecha: new Date(draft.fecha).toISOString(),
          ...(draft.modalidad ? { modalidad: draft.modalidad } : {}),
          ...(draft.entrevistador ? { entrevistador: draft.entrevistador } : {}),
          ...(draft.notas ? { notas: draft.notas } : {}),
          resultado: draft.resultado,
        },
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

  const deleteInterview = useMutation({
    mutationFn: (interviewId: string) =>
      api.DELETE("/applications/{id}/interviews/{interviewId}", {
        params: { path: { id: applicationId, interviewId } },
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
    createInterview.isPending ||
    updateInterview.isPending ||
    deleteInterview.isPending;

  const startEditing = (interview: InterviewItem) => {
    setEditingId(interview.id);
    setDraft({
      etapa: interview.etapa,
      fecha: toLocalInputValue(interview.fecha),
      modalidad: interview.modalidad ?? "",
      entrevistador: interview.entrevistador ?? "",
      notas: interview.notas ?? "",
      resultado: interview.resultado,
    });
    setServerError(null);
  };

  return (
    <div>
      <QueryStates
        isPending={enabled && interviews.isPending}
        isError={interviews.isError}
        onRetry={() => interviews.refetch()}
        t={t}
      />

      {interviews.data && interviews.data.length === 0 && (
        <p className="text-sm text-muted">{t("demo.interviews.empty")}</p>
      )}

      {interviews.data && interviews.data.length > 0 && (
        <ul className="space-y-3">
          {interviews.data.map((interview) => (
            <li
              key={interview.id}
              className="rounded-md border border-border bg-bg p-3"
            >
              {editingId === interview.id ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (draft.etapa.trim() && draft.fecha) {
                      updateInterview.mutate(interview.id);
                    }
                  }}
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor={`demo-int-stage-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.stage")}
                      </label>
                      <input
                        id={`demo-int-stage-${interview.id}`}
                        className={inputClass}
                        value={draft.etapa}
                        onChange={(e) => setDraft((p) => ({ ...p, etapa: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-int-when-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.when")}
                      </label>
                      <input
                        id={`demo-int-when-${interview.id}`}
                        type="datetime-local"
                        className={inputClass}
                        value={draft.fecha}
                        onChange={(e) => setDraft((p) => ({ ...p, fecha: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-int-mod-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.modality")}
                      </label>
                      <select
                        id={`demo-int-mod-${interview.id}`}
                        className={inputClass}
                        value={draft.modalidad}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            modalidad: e.target.value as ModalidadEntrevista | "",
                          }))
                        }
                      >
                        <option value="">{t("demo.panel.modalityNone")}</option>
                        {MODALIDADES_ENTREVISTA.map((mod) => (
                          <option key={mod} value={mod}>
                            {t(INTERVIEW_MODALITY_KEYS[mod])}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`demo-int-res-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.result")}
                      </label>
                      <select
                        id={`demo-int-res-${interview.id}`}
                        className={inputClass}
                        value={draft.resultado}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            resultado: e.target.value as ResultadoEntrevista,
                          }))
                        }
                      >
                        {RESULTADOS_ENTREVISTA.map((res) => (
                          <option key={res} value={res}>
                            {t(INTERVIEW_RESULT_KEYS[res])}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`demo-int-by-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.interviewer")}
                      </label>
                      <input
                        id={`demo-int-by-${interview.id}`}
                        className={inputClass}
                        value={draft.entrevistador}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, entrevistador: e.target.value }))
                        }
                      />
                    </div>
                    <div>
                      <label htmlFor={`demo-int-notes-${interview.id}`} className={labelClass}>
                        {t("demo.interviews.notes")}
                      </label>
                      <input
                        id={`demo-int-notes-${interview.id}`}
                        className={inputClass}
                        value={draft.notas}
                        onChange={(e) => setDraft((p) => ({ ...p, notas: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <SubmitButton
                      disabled={busy || !draft.etapa.trim() || !draft.fecha}
                    >
                      {t("demo.interviews.save")}
                    </SubmitButton>
                    <button
                      type="button"
                      className={cancelButtonClass}
                      disabled={busy}
                      onClick={() => setEditingId(null)}
                    >
                      {t("demo.interviews.cancel")}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="min-w-0 font-sans text-sm font-semibold text-text">
                      {interview.etapa}
                      <span className="ml-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
                        {t(INTERVIEW_RESULT_KEYS[interview.resultado])}
                      </span>
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={editButtonClass}
                        disabled={busy}
                        onClick={() => startEditing(interview)}
                      >
                        {t("demo.interviews.edit")}
                      </button>
                      <button
                        type="button"
                        className={smallDangerClass}
                        disabled={busy}
                        onClick={() => {
                          if (window.confirm(t("demo.panel.deleteItemConfirm"))) {
                            deleteInterview.mutate(interview.id);
                          }
                        }}
                      >
                        {t("demo.interviews.delete")}
                      </button>
                    </div>
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted">
                    {formatDateTime(interview.fecha, lang)}
                    {interview.modalidad
                      ? ` · ${t(INTERVIEW_MODALITY_KEYS[interview.modalidad])}`
                      : ""}
                    {interview.entrevistador ? ` · ${interview.entrevistador}` : ""}
                  </p>
                  {interview.notas && (
                    <p className="mt-1 text-sm text-muted">{interview.notas}</p>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <form
        className="mt-4 space-y-3"
        noValidate
        onSubmit={form.handleSubmit((values) => createInterview.mutate(values))}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField
            id={`demo-int-new-stage-${applicationId}`}
            label={t("demo.interviews.stage")}
            error={form.formState.errors.etapa?.message}
            fieldProps={form.register("etapa")}
          />
          <TextField
            id={`demo-int-new-when-${applicationId}`}
            label={t("demo.interviews.when")}
            type="datetime-local"
            error={form.formState.errors.fecha?.message}
            fieldProps={form.register("fecha")}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`demo-int-new-mod-${applicationId}`} className={labelClass}>
              {t("demo.interviews.modality")}
            </label>
            <select
              id={`demo-int-new-mod-${applicationId}`}
              className={inputClass}
              {...form.register("modalidad")}
            >
              <option value="">{t("demo.panel.modalityNone")}</option>
              {MODALIDADES_ENTREVISTA.map((mod) => (
                <option key={mod} value={mod}>
                  {t(INTERVIEW_MODALITY_KEYS[mod])}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor={`demo-int-new-res-${applicationId}`} className={labelClass}>
              {t("demo.interviews.result")}
            </label>
            <select
              id={`demo-int-new-res-${applicationId}`}
              className={inputClass}
              {...form.register("resultado")}
            >
              {RESULTADOS_ENTREVISTA.map((res) => (
                <option key={res} value={res}>
                  {t(INTERVIEW_RESULT_KEYS[res])}
                </option>
              ))}
            </select>
          </div>
          <TextField
            id={`demo-int-new-by-${applicationId}`}
            label={t("demo.interviews.interviewer")}
            error={form.formState.errors.entrevistador?.message}
            fieldProps={form.register("entrevistador")}
          />
          <TextField
            id={`demo-int-new-notes-${applicationId}`}
            label={t("demo.interviews.notes")}
            error={form.formState.errors.notas?.message}
            fieldProps={form.register("notas")}
          />
        </div>
        <SubmitButton disabled={form.formState.isSubmitting || busy}>
          {form.formState.isSubmitting
            ? t("demo.loading")
            : t("demo.interviews.add")}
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

const ESTADO_LABEL_KEYS: Record<string, UIKey> = {
  guardada: "demo.estado.guardada",
  aplicado: "demo.estado.aplicado",
  entrevista: "demo.estado.entrevista",
  prueba: "demo.estado.prueba",
  oferta: "demo.estado.oferta",
  rechazo: "demo.estado.rechazo",
  descartada: "demo.estado.descartada",
};

/** Historial de cambios de estado de una postulación, en solo lectura. */
export function EventsPanel({
  applicationId,
  lang,
  enabled = true,
}: {
  applicationId: string;
  lang: Lang;
  enabled?: boolean;
}) {
  const t = useTranslations(lang);

  const events = useQuery({
    queryKey: ["postula", "events", applicationId],
    enabled,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/events",
        { params: { path: { id: applicationId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.events;
    },
  });

  const estadoLabel = (estado: ApplicationEventItem["estado_nuevo"]) =>
    t(ESTADO_LABEL_KEYS[estado] ?? "demo.estado.guardada");

  return (
    <div>
      <QueryStates
        isPending={enabled && events.isPending}
        isError={events.isError}
        onRetry={() => events.refetch()}
        t={t}
      />

      {events.data && events.data.length === 0 && (
        <p className="text-sm text-muted">{t("demo.events.empty")}</p>
      )}

      {events.data && events.data.length > 0 && (
        <ol className="space-y-2">
          {events.data.map((event) => (
            <li key={event.id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="font-mono text-xs text-muted">
                {event.estado_anterior
                  ? t(ESTADO_LABEL_KEYS[event.estado_anterior])
                  : t("demo.events.initial")}
                <span aria-hidden="true"> → </span>
              </span>
              <span className="font-semibold text-text">
                {estadoLabel(event.estado_nuevo)}
              </span>
              <span className="font-mono text-xs text-muted">
                {formatDateTime(event.created_at, lang)}
              </span>
              {event.nota && (
                <span className="w-full text-muted">{event.nota}</span>
              )}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

const MODALIDADES_EDIT: Modalidad[] = ["remoto", "hibrido", "presencial"];
const MODALITY_LABEL_KEYS: Record<Modalidad, UIKey> = {
  remoto: "demo.modalidad.remoto",
  hibrido: "demo.modalidad.hibrido",
  presencial: "demo.modalidad.presencial",
};

/**
 * Edición completa de una postulación (PATCH sin `estado`: el estado se
 * sigue cambiando con el selector de la fila). Los opcionales vacíos se
 * envían como `null` para poder limpiarlos.
 */
export function EditApplicationPanel({
  application,
  lang,
}: {
  application: ApplicationItem;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<{
    empresa: string;
    puesto: string;
    modalidad: Modalidad | "";
    ubicacion: string;
    url: string;
    notas: string;
  }>({
    resolver: zodResolver(
      z.object({
        empresa: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(200, t("demo.auth.invalidData")),
        puesto: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(200, t("demo.auth.invalidData")),
        modalidad: z.enum(["remoto", "hibrido", "presencial", ""]),
        ubicacion: z.string().trim(),
        url: z.string().trim(),
        notas: z.string().trim(),
      }),
    ),
    defaultValues: {
      empresa: application.empresa,
      puesto: application.puesto,
      modalidad: application.modalidad ?? "",
      ubicacion: application.ubicacion ?? "",
      url: application.url ?? "",
      notas: application.notas ?? "",
    },
  });

  const updateApplication = useMutation({
    mutationFn: (values: {
      empresa: string;
      puesto: string;
      modalidad: Modalidad | "";
      ubicacion: string;
      url: string;
      notas: string;
    }) =>
      api.PATCH("/applications/{id}", {
        params: { path: { id: application.id } },
        body: {
          empresa: values.empresa,
          puesto: values.puesto,
          modalidad: values.modalidad === "" ? null : values.modalidad,
          ubicacion: values.ubicacion === "" ? null : values.ubicacion,
          url: values.url === "" ? null : values.url,
          notas: values.notas === "" ? null : values.notas,
        },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      queryClient.invalidateQueries({ queryKey: ["postula", "applications"] });
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={form.handleSubmit((values) => updateApplication.mutate(values))}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          id={`demo-edit-empresa-${application.id}`}
          label={t("demo.panel.company")}
          error={form.formState.errors.empresa?.message}
          fieldProps={form.register("empresa")}
        />
        <TextField
          id={`demo-edit-puesto-${application.id}`}
          label={t("demo.panel.role")}
          error={form.formState.errors.puesto?.message}
          fieldProps={form.register("puesto")}
        />
        <div>
          <label htmlFor={`demo-edit-modalidad-${application.id}`} className={labelClass}>
            {t("demo.panel.modality")}
          </label>
          <select
            id={`demo-edit-modalidad-${application.id}`}
            className={inputClass}
            {...form.register("modalidad")}
          >
            <option value="">{t("demo.panel.modalityNone")}</option>
            {MODALIDADES_EDIT.map((mod) => (
              <option key={mod} value={mod}>
                {t(MODALITY_LABEL_KEYS[mod])}
              </option>
            ))}
          </select>
        </div>
        <TextField
          id={`demo-edit-ubicacion-${application.id}`}
          label={t("demo.panel.location")}
          error={form.formState.errors.ubicacion?.message}
          fieldProps={form.register("ubicacion")}
        />
      </div>
      <TextField
        id={`demo-edit-url-${application.id}`}
        label={t("demo.panel.url")}
        type="url"
        error={form.formState.errors.url?.message}
        fieldProps={form.register("url")}
      />
      <div>
        <label htmlFor={`demo-edit-notas-${application.id}`} className={labelClass}>
          {t("demo.contacts.notes")}
        </label>
        <textarea
          id={`demo-edit-notas-${application.id}`}
          className={inputClass}
          rows={3}
          {...form.register("notas")}
        />
      </div>
      <SubmitButton
        disabled={form.formState.isSubmitting || updateApplication.isPending}
      >
        {form.formState.isSubmitting || updateApplication.isPending
          ? t("demo.loading")
          : t("demo.panel.editSave")}
      </SubmitButton>

      {serverError && (
        <p className="mt-3 text-sm text-accent" role="alert">
          {serverError}
        </p>
      )}
    </form>
  );
}
