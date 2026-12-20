import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { z } from "zod";

import {
  POSTULA_API_URL,
  api,
  fetchWithTimeout,
  messageFromApiError,
} from "./client";
import {
  SelectField,
  SubmitButton,
  TextField,
  errorClass,
  inputClass,
  isSalaryRangeInvalid,
  labelClass,
} from "./fields";
import {
  SESSION_EXPIRED_EVENT,
  clearToken,
  getToken,
} from "./session";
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

/**
 * Errores de la demo por estado HTTP. La API responde en español (o con
 * detalle de validación por campo): para la UI inglesa hay que mapear por
 * estado y no mostrar ese texto crudo. El mensaje del servidor queda solo
 * como respaldo cuando el estado no tiene traducción propia.
 * - 403 = límite de la cuenta demo; 422 = sin título legible.
 * - 400 = datos inválidos; 404 = no existe; 409 = conflicto/idempotencia.
 * - 429 = rate limit; 502 = fallo al importar desde la URL externa.
 */
export function apiErrorText(
  status: number | undefined,
  error: unknown,
  t: Translate,
): string {
  if (status === 403) return t("demo.panel.demoLimit");
  if (status === 422) return t("demo.panel.importNoTitle");
  if (status === 400) return t("demo.auth.invalidData");
  if (status === 404) return t("demo.error.notFound");
  if (status === 409) return t("demo.error.conflict");
  if (status === 429) return t("demo.rateLimited");
  if (status === 502) return t("demo.error.importFailed");
  return messageFromApiError(error) ?? t("demo.auth.genericError");
}

/** URL vacía o http/https (espejo de `httpUrlSchema` del servidor). */
function isHttpUrlValue(v: string): boolean {
  if (v === "") return true;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/** Fecha de calendario real YYYY-MM-DD (espejo de `fechaCalendarioSchema`). */
function isCalendarDateValue(v: string): boolean {
  if (v === "") return true;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** Salario entero en el rango que acepta el servidor (0..1_000_000_000). */
function isValidSalaryValue(v: string): boolean {
  if (v === "") return true;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 1_000_000_000;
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
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTexto, setDraftTexto] = useState("");
  const [draftOrden, setDraftOrden] = useState("");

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
        texto: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(200, t("demo.auth.invalidData")),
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

  const updateItem = useMutation({
    mutationFn: (values: { id: string; texto: string; orden: number }) =>
      api.PATCH("/applications/{id}/checklist/{itemId}", {
        params: { path: { id: applicationId, itemId: values.id } },
        body: { texto: values.texto, orden: values.orden },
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

  const busy =
    createItem.isPending ||
    toggleItem.isPending ||
    deleteItem.isPending ||
    updateItem.isPending;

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
              {editingId === item.id && (
                <div className="flex w-full flex-wrap items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <label
                      htmlFor={`demo-checklist-edit-${item.id}`}
                      className={labelClass}
                    >
                      {t("demo.checklist.text")}
                    </label>
                    <input
                      id={`demo-checklist-edit-${item.id}`}
                      className={inputClass}
                      value={draftTexto}
                      onChange={(event) => setDraftTexto(event.target.value)}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`demo-checklist-orden-${item.id}`}
                      className={labelClass}
                    >
                      {t("demo.checklist.order")}
                    </label>
                    <input
                      id={`demo-checklist-orden-${item.id}`}
                      type="number"
                      className={inputClass}
                      value={draftOrden}
                      onChange={(event) => setDraftOrden(event.target.value)}
                    />
                  </div>
                  <button
                    type="button"
                    className={editButtonClass}
                    disabled={busy || updateItem.isPending}
                    onClick={() =>
                      updateItem.mutate({
                        id: item.id,
                        texto: draftTexto.trim(),
                        orden: Number(draftOrden) || 0,
                      })
                    }
                  >
                    {t("demo.checklist.save")}
                  </button>
                  <button
                    type="button"
                    className={cancelButtonClass}
                    disabled={busy}
                    onClick={() => setEditingId(null)}
                  >
                    {t("demo.checklist.cancel")}
                  </button>
                </div>
              )}
              {editingId !== item.id && (
                <button
                  type="button"
                  className={editButtonClass}
                  disabled={busy}
                  onClick={() => {
                    setEditingId(item.id);
                    setDraftTexto(item.texto);
                    setDraftOrden(String(item.orden));
                    setServerError(null);
                  }}
                >
                  {t("demo.checklist.edit")}
                </button>
              )}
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
/**
 * Versiones anteriores de un documento (Fase 7): cada edición guarda una
 * copia; restaurar una versión reemplaza el contenido actual (la API crea
 * a su vez una versión nueva con el contenido sustituido).
 */
function DocumentVersions({
  applicationId,
  documentId,
  lang,
}: {
  applicationId: string;
  documentId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const queryKey = ["postula", "document-versions", applicationId, documentId] as const;
  const versions = useQuery({
    queryKey,
    enabled: open,
    queryFn: async () => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/documents/{documentId}/versions",
        { params: { path: { id: applicationId, documentId } } },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.versions;
    },
  });

  const restore = useMutation({
    mutationFn: (versionId: string) =>
      api.POST(
        "/applications/{id}/documents/{documentId}/versions/{versionId}/restore",
        { params: { path: { id: applicationId, documentId, versionId } } },
      ),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      queryClient.invalidateQueries({
        queryKey: ["postula", "documents", applicationId],
      });
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  return (
    <details
      className="mt-2"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
        {t("demo.documents.versions")}
      </summary>
      {open && (
        <div className="mt-2">
          <QueryStates
            isPending={versions.isPending}
            isError={versions.isError}
            onRetry={() => versions.refetch()}
            t={t}
          />
          {versions.data && versions.data.length === 0 && (
            <p className="text-sm text-muted">
              {t("demo.documents.versionsEmpty")}
            </p>
          )}
          {versions.data && versions.data.length > 0 && (
            <ul className="space-y-2">
              {versions.data.map((version) => (
                <li
                  key={version.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-2"
                >
                  <span className="min-w-0 text-sm text-text">
                    <span className="truncate font-semibold">{version.titulo}</span>{" "}
                    <span className="font-mono text-xs text-muted">
                      {formatDateTime(version.created_at, lang)}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
                    disabled={restore.isPending}
                    onClick={() => {
                      if (window.confirm(t("demo.documents.restoreConfirm"))) {
                        restore.mutate(version.id);
                      }
                    }}
                  >
                    {t("demo.documents.restore")}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {serverError && (
            <p className="mt-2 text-sm text-accent" role="alert">
              {serverError}
            </p>
          )}
        </div>
      )}
    </details>
  );
}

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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [ownTitle, setOwnTitle] = useState("");
  const [ownContent, setOwnContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftContent, setDraftContent] = useState("");

  const queryKey = ["postula", "documents", applicationId] as const;
  const documents = useInfiniteQuery({
    queryKey,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/documents",
        {
          params: {
            path: { id: applicationId },
            query: {
              limit: 20,
              ...(pageParam ? { cursor: pageParam } : {}),
            },
          },
        },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const documentItems =
    documents.data?.pages.flatMap((page) => page.documents) ?? [];

  const form = useForm<{ tipo: DocumentTipo }>({
    resolver: zodResolver(
      z.object({ tipo: z.enum(["cv", "carta", "otro"]) }),
    ),
    defaultValues: { tipo: "cv" },
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey });

  const createDocument = useMutation({
    mutationFn: (values: {
      tipo: DocumentTipo;
      titulo?: string;
      contenido?: string;
    }) =>
      api.POST("/applications/{id}/documents", {
        params: { path: { id: applicationId } },
        body: {
          tipo: values.tipo,
          ...(values.titulo ? { titulo: values.titulo } : {}),
          ...(values.contenido ? { contenido: values.contenido } : {}),
        },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      setOwnTitle("");
      setOwnContent("");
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

      {documents.data && documentItems.length === 0 && (
        <p className="text-sm text-muted">{t("demo.documents.empty")}</p>
      )}

      {documents.data && documentItems.length > 0 && (
        <ul className="space-y-3">
          {documentItems.map((doc) => (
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
                  <button
                    type="button"
                    className={editButtonClass}
                    disabled={busy}
                    onClick={() => {
                      void navigator.clipboard
                        ?.writeText(doc.contenido)
                        .then(() => setCopiedId(doc.id));
                    }}
                  >
                    {copiedId === doc.id
                      ? t("demo.documents.copied")
                      : t("demo.documents.copy")}
                  </button>
                  <button
                    type="button"
                    className={editButtonClass}
                    disabled={busy}
                    onClick={() => {
                      const blob = new Blob([doc.contenido], {
                        type: "text/plain;charset=utf-8",
                      });
                      const url = URL.createObjectURL(blob);
                      const link = document.createElement("a");
                      link.href = url;
                      link.download = `${doc.titulo || doc.tipo}.txt`;
                      link.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    {t("demo.documents.download")}
                  </button>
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
                    if (
                      draftTitle.trim().length > 200 ||
                      draftContent.trim().length > 20000 ||
                      (draftTitle.trim() === "" && draftContent.trim() === "")
                    ) {
                      setServerError(t("demo.auth.invalidData"));
                      return;
                    }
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
              <DocumentVersions
                applicationId={applicationId}
                documentId={doc.id}
                lang={lang}
              />
            </li>
          ))}
        </ul>
      )}

      {documents.hasNextPage && (
        <button
          type="button"
          className="mt-3 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
          disabled={documents.isFetchingNextPage}
          onClick={() => documents.fetchNextPage()}
        >
          {t("demo.loadMore")}
        </button>
      )}

      <form
        className="mt-4 flex flex-wrap items-end gap-3"
        noValidate
        onSubmit={form.handleSubmit((values) => {
          // Topes del servidor: título ≤200, contenido ≤20000. Validar aquí
          // evita un 400 opaco tras enviar.
          if (ownTitle.trim().length > 200 || ownContent.trim().length > 20000) {
            setServerError(t("demo.auth.invalidData"));
            return;
          }
          createDocument.mutate({
            tipo: values.tipo,
            ...(ownTitle.trim() ? { titulo: ownTitle.trim() } : {}),
            ...(ownContent.trim() ? { contenido: ownContent.trim() } : {}),
          });
        })}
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
        <div className="w-full">
          <label htmlFor={`demo-doc-own-title-${applicationId}`} className={labelClass}>
            {t("demo.documents.ownTitle")}
          </label>
          <input
            id={`demo-doc-own-title-${applicationId}`}
            className={inputClass}
            value={ownTitle}
            onChange={(event) => setOwnTitle(event.target.value)}
          />
        </div>
        <div className="w-full">
          <label htmlFor={`demo-doc-own-content-${applicationId}`} className={labelClass}>
            {t("demo.documents.ownContent")}
          </label>
          <textarea
            id={`demo-doc-own-content-${applicationId}`}
            className={inputClass}
            rows={4}
            value={ownContent}
            onChange={(event) => setOwnContent(event.target.value)}
          />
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
function JobPostingDetail({
  postingId,
  lang,
}: {
  postingId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const [open, setOpen] = useState(false);

  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
        {t("demo.jobpostings.detail")}
      </summary>
      <div className="mt-3">
        {open && <JobPostingDetailBody postingId={postingId} lang={lang} />}
      </div>
    </details>
  );
}

function JobPostingDetailBody({
  postingId,
  lang,
}: {
  postingId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const detail = useQuery({
    queryKey: ["postula", "job-postings", postingId, "detail"],
    queryFn: async () => {
      const { data, error, response } = await api.GET("/job-postings/{id}", {
        params: { path: { id: postingId } },
      });
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.jobPosting;
    },
  });

  return (
    <div>
      <QueryStates
        isPending={detail.isPending}
        isError={detail.isError}
        onRetry={() => detail.refetch()}
        t={t}
      />
      {detail.data && (
        <dl className="grid gap-2 text-sm text-muted sm:grid-cols-2">
          <div>
            <dt className={labelClass}>{t("demo.panel.company")}</dt>
            <dd className="mt-1 text-text">{detail.data.company ?? "—"}</dd>
          </div>
          <div>
            <dt className={labelClass}>{t("demo.panel.location")}</dt>
            <dd className="mt-1 text-text">{detail.data.location ?? "—"}</dd>
          </div>
          <div>
            <dt className={labelClass}>{t("demo.panel.modality")}</dt>
            <dd className="mt-1 text-text">
              {detail.data.modality
                ? t(MODALITY_KEYS[detail.data.modality])
                : "—"}
            </dd>
          </div>
          <div>
            <dt className={labelClass}>{t("demo.panel.salaryMin")}</dt>
            <dd className="mt-1 text-text">
              {detail.data.salary_min ?? "—"}
              {detail.data.salary_max ? ` – ${detail.data.salary_max}` : ""}
              {detail.data.currency ? ` ${detail.data.currency}` : ""}
            </dd>
          </div>
          {detail.data.description && (
            <div className="sm:col-span-2">
              <dt className={labelClass}>{t("demo.panel.notes")}</dt>
              <dd className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap text-text">
                {detail.data.description}
              </dd>
            </div>
          )}
        </dl>
      )}
    </div>
  );
}

/**
 * Ejemplos de vacantes reales verificadas con JSON-LD (origen `json-ld`).
 * Son URLs públicas individuales de backend que el importador puede leer.
 */
const JOB_POSTING_EXAMPLES: Array<{ url: string; label: string }> = [
  {
    url: "https://stripe.com/jobs/search?gh_jid=6176758",
    label: "Backend/API Engineer, Money as a Service — Stripe",
  },
  {
    url: "https://stripe.com/jobs/search?gh_jid=6042172",
    label: "Backend Engineer, Core Technology — Stripe",
  },
  {
    url: "https://jobs.ashbyhq.com/openai/a90cdb7c-1c33-4fca-9a96-26c236006f14",
    label: "Backend Software Engineer, Gov — OpenAI",
  },
  {
    url: "https://jobs.ashbyhq.com/openai/b398e1c6-0c32-4464-bb34-6ccda901b688",
    label: "Backend Software Engineer, Applied Foundations — OpenAI",
  },
  {
    url: "https://remotive.com/remote-jobs/software-development/tech-lead-full-stack-rails-engineer-2069746",
    label: "Tech Lead Full-Stack Rails Engineer — Mitre Media",
  },
  {
    url: "https://remotive.com/remote-jobs/software-development/full-stack-developer-2091165",
    label: "Full-Stack Developer — Fluence International",
  },
];

type ManualPostingValues = {
  title: string;
  company: string;
  location: string;
  modality: "" | "remoto" | "hibrido" | "presencial";
  employmentType: string;
  description: string;
  sourceUrl: string;
};

type PastedPostingValues = {
  content: string;
  sourceUrl: string;
};

/**
 * POST a los endpoints de vacantes aún no presentes en `types.ts`
 * (`/job-postings/manual` e `/import-pasted`, Fase A/B). Como `types.ts` se
 * genera desde el OpenAPI desplegado, aquí se usa fetch directo con tipos
 * locales mínimos; al desplegar el servidor se regenerará con
 * `npm run api:types`. Ante 401 replica la sesión del cliente tipado.
 */
async function postJobPostingDraft(
  path: "/job-postings/manual" | "/job-postings/import-pasted",
  body: Record<string, unknown>,
): Promise<{ status: number; error: unknown }> {
  const token = getToken();
  const response = await fetchWithTimeout(
    globalThis.fetch.bind(globalThis),
    `${POSTULA_API_URL}${path}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    },
  );
  let error: unknown = null;
  try {
    error = await response.json();
  } catch {
    error = null;
  }
  if (response.status === 401) {
    clearToken();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
    }
  }
  return { status: response.status, error };
}

/** Valida URL http/https sin credenciales; reusado por los formularios de vacantes. */
function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return (
      (u.protocol === "http:" || u.protocol === "https:") &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}

export function JobPostingsPanel({
  lang,
  onConverted,
}: {
  lang: Lang;
  onConverted?: (applicationId: string) => void;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const emptyFilters = {
    q: "",
    empresa: "",
    modalidad: "",
    ubicacion: "",
    desde: "",
    hasta: "",
  };
  const [filterDraft, setFilterDraft] = useState(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState(emptyFilters);

  const queryKey = ["postula", "job-postings", appliedFilters] as const;
  const postings = useInfiniteQuery({
    queryKey,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET("/job-postings", {
        params: {
          query: {
            limit: 20,
            ...(pageParam ? { cursor: pageParam } : {}),
            ...(appliedFilters.q ? { q: appliedFilters.q } : {}),
            ...(appliedFilters.empresa
              ? { empresa: appliedFilters.empresa }
              : {}),
            ...(appliedFilters.modalidad
              ? {
                  modalidad: appliedFilters.modalidad as
                    | "remoto"
                    | "hibrido"
                    | "presencial",
                }
              : {}),
            ...(appliedFilters.ubicacion
              ? { ubicacion: appliedFilters.ubicacion }
              : {}),
            ...(appliedFilters.desde ? { desde: appliedFilters.desde } : {}),
            ...(appliedFilters.hasta ? { hasta: appliedFilters.hasta } : {}),
          },
        },
      });
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const postingItems =
    postings.data?.pages.flatMap((page) => page.jobPostings) ?? [];

  const form = useForm<{ url: string }>({
    resolver: zodResolver(
      z.object({
        url: z
          .string()
          .trim()
          .max(2048, t("demo.auth.invalidData"))
          .refine((v) => {
            try {
              const u = new URL(v);
              return (
                (u.protocol === "http:" || u.protocol === "https:") &&
                !u.username &&
                !u.password
              );
            } catch {
              return false;
            }
          }, t("demo.auth.invalidData")),
      }),
    ),
    defaultValues: { url: "" },
  });

  const [showFallback, setShowFallback] = useState(false);

  const importPosting = useMutation({
    mutationFn: (url: string) =>
      api.POST("/job-postings/import-url", { body: { url } }),
    onSuccess: ({ error, response }, url) => {
      if (error) {
        // 422 (sin título legible), 403 (límite demo no: páginas que bloquean
        // bots devuelven 502) y 502 (fallo al descargar) abren el respaldo
        // manual/pegado sin tocar el portal de origen.
        if ([422, 403, 502].includes(response.status)) {
          setShowFallback(true);
          manualForm.setValue("sourceUrl", url);
          pasteForm.setValue("sourceUrl", url);
          setServerError(null);
          return;
        }
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      setShowFallback(false);
      manualForm.reset();
      pasteForm.reset();
      form.reset();
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const manualForm = useForm<ManualPostingValues>({
    resolver: zodResolver(
      z.object({
        title: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(300, t("demo.auth.invalidData")),
        company: z.string().trim().max(200, t("demo.auth.invalidData")),
        location: z.string().trim().max(200, t("demo.auth.invalidData")),
        modality: z.enum(["", "remoto", "hibrido", "presencial"] as const),
        employmentType: z
          .string()
          .trim()
          .max(80, t("demo.auth.invalidData")),
        description: z
          .string()
          .trim()
          .max(5000, t("demo.auth.invalidData")),
        sourceUrl: z
          .string()
          .trim()
          .max(2048, t("demo.auth.invalidData"))
          .refine((v) => v === "" || isValidHttpUrl(v), t("demo.auth.invalidData")),
      }),
    ),
    defaultValues: {
      title: "",
      company: "",
      location: "",
      modality: "",
      employmentType: "",
      description: "",
      sourceUrl: "",
    },
  });

  const pasteForm = useForm<PastedPostingValues>({
    resolver: zodResolver(
      z.object({
        content: z
          .string()
          .min(1, t("demo.auth.invalidData"))
          .max(50_000, t("demo.auth.invalidData")),
        sourceUrl: z
          .string()
          .trim()
          .max(2048, t("demo.auth.invalidData"))
          .refine((v) => v === "" || isValidHttpUrl(v), t("demo.auth.invalidData")),
      }),
    ),
    defaultValues: { content: "", sourceUrl: "" },
  });

  const onFallbackSuccess = () => {
    setServerError(null);
    setShowFallback(false);
    manualForm.reset();
    pasteForm.reset();
    queryClient.invalidateQueries({ queryKey });
  };

  const createManualPosting = useMutation({
    mutationFn: (values: ManualPostingValues) =>
      postJobPostingDraft("/job-postings/manual", {
        title: values.title.trim(),
        ...(values.company.trim() ? { company: values.company.trim() } : {}),
        ...(values.location.trim() ? { location: values.location.trim() } : {}),
        ...(values.modality ? { modality: values.modality } : {}),
        ...(values.employmentType.trim()
          ? { employmentType: values.employmentType.trim() }
          : {}),
        ...(values.description.trim()
          ? { description: values.description.trim() }
          : {}),
        ...(values.sourceUrl.trim()
          ? { sourceUrl: values.sourceUrl.trim() }
          : {}),
      }),
    onSuccess: ({ status, error }) => {
      if (status >= 200 && status < 300) {
        onFallbackSuccess();
        return;
      }
      setServerError(apiErrorText(status, error, t));
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const importPastedPosting = useMutation({
    mutationFn: (values: PastedPostingValues) =>
      postJobPostingDraft("/job-postings/import-pasted", {
        content: values.content,
        ...(values.sourceUrl.trim()
          ? { sourceUrl: values.sourceUrl.trim() }
          : {}),
      }),
    onSuccess: ({ status, error }) => {
      if (status >= 200 && status < 300) {
        onFallbackSuccess();
        return;
      }
      setServerError(apiErrorText(status, error, t));
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const convertPosting = useMutation({
    mutationFn: (postingId: string) =>
      api.POST("/job-postings/{id}/applications", {
        params: { path: { id: postingId } },
      }),
    onSuccess: ({ data, error, response }) => {
      if (error) {
        setServerError(apiErrorText(response.status, error, t));
        return;
      }
      setServerError(null);
      queryClient.invalidateQueries({ queryKey });
      queryClient.invalidateQueries({ queryKey: ["postula", "applications"] });
      queryClient.invalidateQueries({ queryKey: ["postula", "stats"] });
      if (data?.application?.id) onConverted?.(data.application.id);
    },
    onError: () => setServerError(t("demo.auth.genericError")),
  });

  const busy =
    importPosting.isPending ||
    convertPosting.isPending ||
    createManualPosting.isPending ||
    importPastedPosting.isPending;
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

        <form
          className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            setAppliedFilters(filterDraft);
          }}
        >
          <div>
            <label htmlFor="demo-jp-filtro-q" className={labelClass}>
              {t("demo.filters.search")}
            </label>
            <input
              id="demo-jp-filtro-q"
              className={inputClass}
              value={filterDraft.q}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, q: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-jp-filtro-empresa" className={labelClass}>
              {t("demo.panel.company")}
            </label>
            <input
              id="demo-jp-filtro-empresa"
              className={inputClass}
              value={filterDraft.empresa}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, empresa: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-jp-filtro-modalidad" className={labelClass}>
              {t("demo.panel.modality")}
            </label>
            <select
              id="demo-jp-filtro-modalidad"
              className={inputClass}
              value={filterDraft.modalidad}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, modalidad: event.target.value })
              }
            >
              <option value="">{t("demo.panel.modalityNone")}</option>
              <option value="remoto">{t("demo.modalidad.remoto")}</option>
              <option value="hibrido">{t("demo.modalidad.hibrido")}</option>
              <option value="presencial">{t("demo.modalidad.presencial")}</option>
            </select>
          </div>
          <div>
            <label htmlFor="demo-jp-filtro-ubicacion" className={labelClass}>
              {t("demo.filters.location")}
            </label>
            <input
              id="demo-jp-filtro-ubicacion"
              className={inputClass}
              value={filterDraft.ubicacion}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, ubicacion: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-jp-filtro-desde" className={labelClass}>
              {t("demo.filters.from")}
            </label>
            <input
              id="demo-jp-filtro-desde"
              type="date"
              className={inputClass}
              value={filterDraft.desde}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, desde: event.target.value })
              }
            />
          </div>
          <div>
            <label htmlFor="demo-jp-filtro-hasta" className={labelClass}>
              {t("demo.filters.to")}
            </label>
            <input
              id="demo-jp-filtro-hasta"
              type="date"
              className={inputClass}
              value={filterDraft.hasta}
              onChange={(event) =>
                setFilterDraft({ ...filterDraft, hasta: event.target.value })
              }
            />
          </div>
          <div className="flex items-end gap-2">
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

        {postings.data && postingItems.length === 0 && (
          <p className="text-sm text-muted">{t("demo.jobpostings.empty")}</p>
        )}

        {postings.data && postingItems.length > 0 && (
          <ul className="space-y-3">
            {postingItems.map((posting) => (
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
                {postingUrl(posting) && (
                  <a
                    href={postingUrl(posting) ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs uppercase tracking-[0.14em] text-primary underline-offset-4 transition-colors hover:text-accent hover:underline"
                  >
                    {t("demo.jobpostings.view")} <span aria-hidden="true">↗</span>
                  </a>
                )}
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
                <div className="w-full">
                  <JobPostingDetail postingId={posting.id} lang={lang} />
                </div>
              </li>
            ))}
          </ul>
        )}

        {postings.hasNextPage && (
          <button
            type="button"
            className="mt-3 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
            disabled={postings.isFetchingNextPage}
            onClick={() => postings.fetchNextPage()}
          >
            {t("demo.loadMore")}
          </button>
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
            <p className="mt-1 text-xs text-muted">
              {t("demo.jobpostings.urlExamples")}
            </p>
            <ul className="mt-1 space-y-0.5 text-xs">
              {JOB_POSTING_EXAMPLES.map((example) => (
                <li key={example.url}>
                  <a
                    href={example.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-primary underline underline-offset-4 hover:text-accent"
                    onClick={(event) => {
                      event.preventDefault();
                      form.setValue("url", example.url, {
                        shouldValidate: true,
                      });
                    }}
                  >
                    {example.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <SubmitButton disabled={form.formState.isSubmitting || busy}>
            {form.formState.isSubmitting
              ? t("demo.loading")
              : t("demo.jobpostings.import")}
          </SubmitButton>
        </form>

        {showFallback && (
          <div className="mt-5 rounded-lg border border-border p-4">
            <h4 className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              {t("demo.jobpostings.fallbackTitle")}
            </h4>
            <p className="mt-2 text-sm text-muted">
              {t("demo.jobpostings.fallbackHint")}
            </p>

            <form
              className="mt-4 grid gap-4 sm:grid-cols-2"
              noValidate
              onSubmit={manualForm.handleSubmit((values) =>
                createManualPosting.mutate(values),
              )}
            >
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary sm:col-span-2">
                {t("demo.jobpostings.manualTitle")}
              </p>
              <TextField
                id="demo-jobposting-manual-title"
                label={t("demo.jobpostings.postingTitle")}
                error={manualForm.formState.errors.title?.message}
                fieldProps={manualForm.register("title")}
              />
              <TextField
                id="demo-jobposting-manual-company"
                label={t("demo.panel.company")}
                error={manualForm.formState.errors.company?.message}
                fieldProps={manualForm.register("company")}
              />
              <TextField
                id="demo-jobposting-manual-location"
                label={t("demo.panel.location")}
                error={manualForm.formState.errors.location?.message}
                fieldProps={manualForm.register("location")}
              />
              <SelectField
                id="demo-jobposting-manual-modality"
                label={t("demo.dashboard.byModality")}
                error={manualForm.formState.errors.modality?.message}
                fieldProps={manualForm.register("modality")}
              >
                <option value="">{t("demo.dashboard.unspecified")}</option>
                <option value="remoto">{t("demo.modalidad.remoto")}</option>
                <option value="hibrido">{t("demo.modalidad.hibrido")}</option>
                <option value="presencial">
                  {t("demo.modalidad.presencial")}
                </option>
              </SelectField>
              <TextField
                id="demo-jobposting-manual-employment"
                label={t("demo.jobpostings.employmentType")}
                error={manualForm.formState.errors.employmentType?.message}
                fieldProps={manualForm.register("employmentType")}
              />
              <TextField
                id="demo-jobposting-manual-source-url"
                label={t("demo.jobpostings.sourceUrl")}
                type="url"
                error={manualForm.formState.errors.sourceUrl?.message}
                fieldProps={manualForm.register("sourceUrl")}
              />
              <div className="sm:col-span-2">
                <label
                  htmlFor="demo-jobposting-manual-description"
                  className={labelClass}
                >
                  {t("demo.jobpostings.description")}
                </label>
                <textarea
                  id="demo-jobposting-manual-description"
                  className={inputClass}
                  rows={4}
                  aria-invalid={
                    !!manualForm.formState.errors.description?.message
                  }
                  {...manualForm.register("description")}
                />
                {manualForm.formState.errors.description?.message && (
                  <p className={errorClass} role="alert">
                    {manualForm.formState.errors.description?.message}
                  </p>
                )}
              </div>
              <div className="sm:col-span-2">
                <SubmitButton disabled={busy}>
                  {t("demo.jobpostings.manualSubmit")}
                </SubmitButton>
              </div>
            </form>

            <form
              className="mt-6 grid gap-4 border-t border-border pt-5"
              noValidate
              onSubmit={pasteForm.handleSubmit((values) =>
                importPastedPosting.mutate(values),
              )}
            >
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary sm:col-span-2">
                {t("demo.jobpostings.pasteTitle")}
              </p>
              <div className="sm:col-span-2">
                <label
                  htmlFor="demo-jobposting-paste-content"
                  className={labelClass}
                >
                  {t("demo.jobpostings.content")}
                </label>
                <textarea
                  id="demo-jobposting-paste-content"
                  className={inputClass}
                  rows={6}
                  aria-invalid={!!pasteForm.formState.errors.content?.message}
                  aria-describedby="demo-jobposting-paste-content-hint"
                  {...pasteForm.register("content")}
                />
                <p
                  id="demo-jobposting-paste-content-hint"
                  className="mt-1 text-xs text-muted"
                >
                  {t("demo.jobpostings.contentHint")}
                </p>
                {pasteForm.formState.errors.content?.message && (
                  <p className={errorClass} role="alert">
                    {pasteForm.formState.errors.content?.message}
                  </p>
                )}
              </div>
              <TextField
                id="demo-jobposting-paste-source-url"
                label={t("demo.jobpostings.sourceUrl")}
                type="url"
                error={pasteForm.formState.errors.sourceUrl?.message}
                fieldProps={pasteForm.register("sourceUrl")}
              />
              <div className="flex items-end">
                <SubmitButton disabled={busy}>
                  {t("demo.jobpostings.pasteSubmit")}
                </SubmitButton>
              </div>
            </form>
          </div>
        )}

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
  const contacts = useInfiniteQuery({
    queryKey,
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/contacts",
        {
          params: {
            path: { id: applicationId },
            query: {
              limit: 20,
              ...(pageParam ? { cursor: pageParam } : {}),
            },
          },
        },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const contactItems =
    contacts.data?.pages.flatMap((page) => page.contacts) ?? [];

  const form = useForm<{
    nombre: string;
    rol: string;
    email: string;
    linkedin: string;
    notas: string;
  }>({
    resolver: zodResolver(
      z.object({
        nombre: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(120, t("demo.auth.invalidData")),
        rol: z.string().trim().max(80, t("demo.auth.invalidData")),
        email: z
          .string()
          .trim()
          .max(254, t("demo.auth.invalidData"))
          .refine(
            (v) => v === "" || z.email().safeParse(v).success,
            t("demo.auth.invalidData"),
          ),
        linkedin: z
          .string()
          .trim()
          .max(2048, t("demo.auth.invalidData"))
          .refine(isHttpUrlValue, t("demo.auth.invalidData")),
        notas: z.string().trim().max(2000, t("demo.auth.invalidData")),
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
          // null explícito en opcionales: el servidor lo limpia; omitir
          // conservaría el valor anterior (imposible de borrar al editar).
          rol: draft.rol ? draft.rol : null,
          email: draft.email ? draft.email : null,
          linkedin: draft.linkedin ? draft.linkedin : null,
          notas: draft.notas ? draft.notas : null,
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

      {contacts.data && contactItems.length === 0 && (
        <p className="text-sm text-muted">{t("demo.contacts.empty")}</p>
      )}

      {contacts.data && contactItems.length > 0 && (
        <ul className="space-y-3">
          {contactItems.map((contact) => (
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

      {contacts.hasNextPage && (
        <button
          type="button"
          className="mt-3 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
          disabled={contacts.isFetchingNextPage}
          onClick={() => contacts.fetchNextPage()}
        >
          {t("demo.loadMore")}
        </button>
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
  const interviews = useInfiniteQuery({
    queryKey,
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/interviews",
        {
          params: {
            path: { id: applicationId },
            query: {
              limit: 20,
              ...(pageParam ? { cursor: pageParam } : {}),
            },
          },
        },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const interviewItems =
    interviews.data?.pages.flatMap((page) => page.interviews) ?? [];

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
        etapa: z
          .string()
          .trim()
          .min(1, t("demo.auth.invalidData"))
          .max(80, t("demo.auth.invalidData")),
        fecha: z
          .string()
          .min(1, t("demo.auth.invalidData"))
          .refine(
            (v) => !Number.isNaN(Date.parse(v)),
            t("demo.auth.invalidData"),
          ),
        modalidad: z.enum(["presencial", "videollamada", "telefonica", "otra", ""]),
        entrevistador: z.string().trim().max(120, t("demo.auth.invalidData")),
        notas: z.string().trim().max(2000, t("demo.auth.invalidData")),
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
          // null explícito en opcionales para poder limpiarlos al editar
          // (omitir conservaría el valor anterior en el servidor).
          modalidad: draft.modalidad ? draft.modalidad : null,
          entrevistador: draft.entrevistador ? draft.entrevistador : null,
          notas: draft.notas ? draft.notas : null,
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

      {interviews.data && interviewItems.length === 0 && (
        <p className="text-sm text-muted">{t("demo.interviews.empty")}</p>
      )}

      {interviews.data && interviewItems.length > 0 && (
        <ul className="space-y-3">
          {interviewItems.map((interview) => (
            <li
              key={interview.id}
              className="rounded-md border border-border bg-bg p-3"
            >
              {editingId === interview.id ? (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    event.preventDefault();
                    // Sin fecha válida no se llama a toISOString(): lanzaría
                    // RangeError antes del fetch. Avisamos y no enviamos.
                    if (
                      !draft.etapa.trim() ||
                      !draft.fecha ||
                      Number.isNaN(Date.parse(draft.fecha))
                    ) {
                      setServerError(t("demo.auth.invalidData"));
                      return;
                    }
                    updateInterview.mutate(interview.id);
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

      {interviews.hasNextPage && (
        <button
          type="button"
          className="mt-3 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
          disabled={interviews.isFetchingNextPage}
          onClick={() => interviews.fetchNextPage()}
        >
          {t("demo.loadMore")}
        </button>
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

  const events = useInfiniteQuery({
    queryKey: ["postula", "events", applicationId],
    enabled,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam }) => {
      const { data, error, response } = await api.GET(
        "/applications/{id}/events",
        {
          params: {
            path: { id: applicationId },
            query: {
              limit: 20,
              ...(pageParam ? { cursor: pageParam } : {}),
            },
          },
        },
      );
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  });
  const eventItems =
    events.data?.pages.flatMap((page) => page.events) ?? [];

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

      {events.data && eventItems.length === 0 && (
        <p className="text-sm text-muted">{t("demo.events.empty")}</p>
      )}

      {events.data && eventItems.length > 0 && (
        <ol className="space-y-2">
          {eventItems.map((event) => (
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

      {events.hasNextPage && (
        <button
          type="button"
          className="mt-3 rounded-md border border-border px-4 py-2 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
          disabled={events.isFetchingNextPage}
          onClick={() => events.fetchNextPage()}
        >
          {t("demo.loadMore")}
        </button>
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
    salario_min: string;
    salario_max: string;
    moneda: string;
    fuente: string;
    aplicado_en: string;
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
        ubicacion: z.string().trim().max(200, t("demo.auth.invalidData")),
        url: z
          .string()
          .trim()
          .max(2048, t("demo.auth.invalidData"))
          .refine(isHttpUrlValue, t("demo.auth.invalidData")),
        notas: z.string().trim().max(5000, t("demo.auth.invalidData")),
        salario_min: z
          .string()
          .trim()
          .refine(isValidSalaryValue, t("demo.auth.invalidData")),
        salario_max: z
          .string()
          .trim()
          .refine(isValidSalaryValue, t("demo.auth.invalidData")),
        moneda: z
          .string()
          .trim()
          .refine((v) => /^[A-Za-z]{3}$/.test(v), t("demo.auth.invalidData")),
        fuente: z.string().trim().max(100, t("demo.auth.invalidData")),
        aplicado_en: z
          .string()
          .trim()
          .refine(isCalendarDateValue, t("demo.auth.invalidData")),
      }),
    ),
    defaultValues: {
      empresa: application.empresa,
      puesto: application.puesto,
      modalidad: application.modalidad ?? "",
      ubicacion: application.ubicacion ?? "",
      url: application.url ?? "",
      notas: application.notas ?? "",
      salario_min:
        application.salario_min != null ? String(application.salario_min) : "",
      salario_max:
        application.salario_max != null ? String(application.salario_max) : "",
      moneda: application.moneda ?? "MXN",
      fuente: application.fuente ?? "",
      aplicado_en: application.aplicado_en ?? "",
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
      salario_min: string;
      salario_max: string;
      moneda: string;
      fuente: string;
      aplicado_en: string;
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
          salario_min:
            values.salario_min === "" ? null : Number(values.salario_min),
          salario_max:
            values.salario_max === "" ? null : Number(values.salario_max),
          moneda: (values.moneda || "MXN").toUpperCase(),
          fuente: values.fuente === "" ? null : values.fuente,
          aplicado_en: values.aplicado_en === "" ? null : values.aplicado_en,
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
      onSubmit={form.handleSubmit((values) => {
        const min = values.salario_min ? Number(values.salario_min) : null;
        const max = values.salario_max ? Number(values.salario_max) : null;
        if (isSalaryRangeInvalid(min, max)) {
          setServerError(t("demo.panel.salaryRangeError"));
          return;
        }
        updateApplication.mutate(values);
      })}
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
      <div className="grid gap-3 sm:grid-cols-2">
        <TextField
          id={`demo-edit-salario-min-${application.id}`}
          label={t("demo.panel.salaryMin")}
          type="number"
          error={form.formState.errors.salario_min?.message}
          fieldProps={form.register("salario_min")}
        />
        <TextField
          id={`demo-edit-salario-max-${application.id}`}
          label={t("demo.panel.salaryMax")}
          type="number"
          error={form.formState.errors.salario_max?.message}
          fieldProps={form.register("salario_max")}
        />
        <TextField
          id={`demo-edit-moneda-${application.id}`}
          label={t("demo.panel.currency")}
          error={form.formState.errors.moneda?.message}
          fieldProps={form.register("moneda")}
        />
        <TextField
          id={`demo-edit-fuente-${application.id}`}
          label={t("demo.panel.source")}
          error={form.formState.errors.fuente?.message}
          fieldProps={form.register("fuente")}
        />
        <TextField
          id={`demo-edit-aplicado-${application.id}`}
          label={t("demo.panel.appliedOn")}
          type="date"
          error={form.formState.errors.aplicado_en?.message}
          fieldProps={form.register("aplicado_en")}
        />
      </div>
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

/** Detalle completo de una postulación (incluye los eventos recientes). */
export function ApplicationDetailPanel({
  applicationId,
  lang,
}: {
  applicationId: string;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const detail = useQuery({
    queryKey: ["postula", "application-detail", applicationId],
    queryFn: async () => {
      const { data, error, response } = await api.GET("/applications/{id}", {
        params: { path: { id: applicationId } },
      });
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data;
    },
  });

  if (detail.isPending) {
    return <p className="font-mono text-xs text-muted">{t("demo.coldStart")}</p>;
  }
  if (detail.isError || !detail.data) {
    return (
      <p className="font-mono text-xs text-muted">
        {t("demo.auth.genericError")}{" "}
        <button
          type="button"
          onClick={() => detail.refetch()}
          className="text-primary underline underline-offset-4 hover:text-accent"
        >
          {t("demo.retry")}
        </button>
      </p>
    );
  }

  const app = detail.data.application;
  const rows: Array<[string, string]> = [
    [t("demo.panel.company"), app.empresa],
    [t("demo.panel.role"), app.puesto],
    [t("demo.filters.status"), t(ESTADO_LABEL_KEYS[app.estado])],
    [
      t("demo.panel.modality"),
      app.modalidad ? t(MODALITY_KEYS[app.modalidad]) : "—",
    ],
    [t("demo.panel.location"), app.ubicacion ?? "—"],
    [t("demo.panel.source"), app.fuente ?? "—"],
    [t("demo.panel.appliedOn"), app.aplicado_en ?? "—"],
    [
      t("demo.panel.salaryMin"),
      app.salario_min != null
        ? `${app.salario_min}${app.salario_max ? ` – ${app.salario_max}` : ""} ${app.moneda}`
        : "—",
    ],
    [t("demo.panel.notes"), app.notas ?? "—"],
  ];

  return (
    <div>
      <dl className="grid gap-3 text-sm text-muted sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt className={labelClass}>{label}</dt>
            <dd className="mt-1 break-words text-text">{value}</dd>
          </div>
        ))}
        <div>
          <dt className={labelClass}>{t("demo.panel.url")}</dt>
          <dd className="mt-1 break-all text-text">
            {app.url ? (
              <a
                href={app.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary underline-offset-4 hover:text-accent hover:underline"
              >
                {app.url}
              </a>
            ) : (
              "—"
            )}
          </dd>
        </div>
      </dl>

      {detail.data.events.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm text-muted">
          {detail.data.events.slice(-5).map((event) => (
            <li key={event.id} className="flex flex-wrap gap-x-2">
              <span className="font-mono text-xs text-primary">
                {t(ESTADO_LABEL_KEYS[event.estado_nuevo])}
              </span>
              <span>{formatDateTime(event.created_at, lang)}</span>
              {event.nota && <span>— {event.nota}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
