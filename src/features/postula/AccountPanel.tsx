import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

import { apiErrorText } from "./AssistedPanels";
import { POSTULA_API_URL, api } from "./client";
import { SubmitButton, TextField, inputClass, labelClass } from "./fields";
import { clearToken, getToken, isDemoAccountEmail } from "./session";
import type { Lang } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

const dangerButtonClass =
  "rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-accent transition-colors hover:border-accent disabled:opacity-50";

interface ProfileValues {
  titulo: string;
  resumen: string;
  experiencia: string;
  habilidades: string;
  formacion: string;
  ubicacion: string;
  telefono: string;
  enlace_portafolio: string;
}

const EMPTY_PROFILE: ProfileValues = {
  titulo: "",
  resumen: "",
  experiencia: "",
  habilidades: "",
  formacion: "",
  ubicacion: "",
  telefono: "",
  enlace_portafolio: "",
};

/**
 * Panel de cuenta (Fase 6): perfil profesional, exportación CSV y, solo en
 * cuentas normales, cambio de contraseña y borrado de cuenta. La detección
 * demo/normal es cosmética por el sufijo del correo (decisión 31); el
 * servidor sigue siendo la autoridad con sus 403.
 */
export const LANGUAGES_PREFIX = "Idiomas:";
export const COURSES_PREFIX = "Cursos y certificaciones:";
export const EXTRA_DATA_PREFIX = "Datos extra:";

/** Separa el texto principal de un sufijo opcional persistido con prefijo. */
export function splitPrefixedField(
  value: string | null | undefined,
  prefix: string,
): { main: string; extra: string } {
  const text = value ?? "";
  const marker = `\n${prefix}`;
  const idx = text.indexOf(marker);
  if (idx === -1) {
    const trimmed = text.trim();
    return trimmed.startsWith(prefix)
      ? { main: "", extra: trimmed.slice(prefix.length).trim() }
      : { main: text, extra: "" };
  }
  return {
    main: text.slice(0, idx),
    extra: text.slice(idx + marker.length).trim(),
  };
}

/** Une el texto principal con un sufijo opcional usando el prefijo dado. */
export function composePrefixedField(
  main: string,
  prefix: string,
  extra: string,
): string {
  const mainText = main.trim();
  const extraText = extra.trim();
  if (!extraText) return mainText;
  return mainText ? `${mainText}\n${prefix} ${extraText}` : `${prefix} ${extraText}`;
}

/** Campos indispensables de la configuración de sesión (gate del sistema). */
export function isProfileComplete(values: {
  telefono: string;
  ubicacion: string;
  enlace_portafolio: string;
  resumen: string;
  experiencia: string;
  formacion: string;
  habilidades: string;
}): boolean {
  return [
    values.telefono,
    values.ubicacion,
    values.enlace_portafolio,
    values.resumen,
    values.experiencia,
    values.formacion,
    values.habilidades,
  ].every((value) => value.trim().length > 0);
}

export default function AccountPanel({
  email,
  userName,
  lang,
  onLogout,
  onProfileComplete,
}: {
  email?: string;
  userName?: string;
  lang: Lang;
  onLogout: () => void;
  onProfileComplete?: (complete: boolean) => void;
}) {
  const t = useTranslations(lang);
  const queryClient = useQueryClient();
  const isDemo = isDemoAccountEmail(email);
  const [actionError, setActionError] = useState<string | null>(null);

  // --- Perfil profesional ---------------------------------------------------
  const [profileValues, setProfileValues] =
    useState<ProfileValues>(EMPTY_PROFILE);
  const [profileSaved, setProfileSaved] = useState(false);
  const [idiomas, setIdiomas] = useState("");
  const [cursos, setCursos] = useState("");
  const [datosExtra, setDatosExtra] = useState("");

  const profileQuery = useQuery({
    queryKey: ["postula", "profile"],
    queryFn: async () => {
      const { data, error, response } = await api.GET("/me/profile");
      if (error) throw new Error(apiErrorText(response.status, error, t));
      return data.profile;
    },
  });

  useEffect(() => {
    if (!profileQuery.data) return;
    const profile = profileQuery.data;
    const resumenSplit = splitPrefixedField(
      profile.resumen,
      EXTRA_DATA_PREFIX,
    );
    const formacionSplit = splitPrefixedField(
      profile.formacion,
      COURSES_PREFIX,
    );
    const habilidadesSplit = splitPrefixedField(
      profile.habilidades,
      LANGUAGES_PREFIX,
    );
    const core: ProfileValues = {
      titulo: profile.titulo ?? "",
      resumen: resumenSplit.main,
      experiencia: profile.experiencia ?? "",
      habilidades: habilidadesSplit.main,
      formacion: formacionSplit.main,
      ubicacion: profile.ubicacion ?? "",
      telefono: profile.telefono ?? "",
      enlace_portafolio: profile.enlace_portafolio ?? "",
    };
    setProfileValues(core);
    setDatosExtra(resumenSplit.extra);
    setCursos(formacionSplit.extra);
    setIdiomas(habilidadesSplit.extra);
    onProfileComplete?.(isProfileComplete(core));
  }, [profileQuery.data, onProfileComplete]);

  const profileSchema = z.object({
    titulo: z.string().max(120, t("demo.auth.invalidData")),
    resumen: z.string().max(2000, t("demo.auth.invalidData")),
    experiencia: z.string().max(5000, t("demo.auth.invalidData")),
    habilidades: z.string().max(2000, t("demo.auth.invalidData")),
    formacion: z.string().max(2000, t("demo.auth.invalidData")),
    ubicacion: z.string().max(200, t("demo.auth.invalidData")),
    telefono: z.string().max(30, t("demo.auth.invalidData")),
    enlace_portafolio: z
      .string()
      .max(2048, t("demo.auth.invalidData"))
      .refine(
        (value) => value.trim() === "" || URL.canParse(value.trim()),
        t("demo.auth.invalidData"),
      ),
  });

  const saveProfile = useMutation({
    mutationFn: (values: ProfileValues) =>
      api.PUT("/me/profile", {
        body: {
          titulo: values.titulo.trim() || null,
          resumen: values.resumen.trim() || null,
          experiencia: values.experiencia.trim() || null,
          habilidades: values.habilidades.trim() || null,
          formacion: values.formacion.trim() || null,
          ubicacion: values.ubicacion.trim() || null,
          telefono: values.telefono.trim() || null,
          enlace_portafolio: values.enlace_portafolio.trim() || null,
        },
      }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setActionError(apiErrorText(response.status, error, t));
        return;
      }
      setActionError(null);
      setProfileSaved(true);
      queryClient.invalidateQueries({ queryKey: ["postula", "profile"] });
    },
    onError: () => setActionError(t("demo.auth.genericError")),
  });

  const submitProfile = () => {
    const composed: ProfileValues = {
      ...profileValues,
      resumen: composePrefixedField(
        profileValues.resumen,
        EXTRA_DATA_PREFIX,
        datosExtra,
      ),
      formacion: composePrefixedField(
        profileValues.formacion,
        COURSES_PREFIX,
        cursos,
      ),
      habilidades: composePrefixedField(
        profileValues.habilidades,
        LANGUAGES_PREFIX,
        idiomas,
      ),
    };
    const parsed = profileSchema.safeParse(composed);
    if (!parsed.success) {
      setProfileSaved(false);
      setActionError(t("demo.auth.invalidData"));
      return;
    }
    setProfileSaved(false);
    saveProfile.mutate(parsed.data);
  };

  const setField = (field: keyof ProfileValues, value: string) =>
    setProfileValues((current) => ({ ...current, [field]: value }));

  // --- Exportación CSV -------------------------------------------------------
  const [exporting, setExporting] = useState(false);
  const downloadCsv = async () => {
    setExporting(true);
    setActionError(null);
    try {
      const response = await fetch(
        `${POSTULA_API_URL}/applications/export.csv`,
        {
          headers: { Authorization: `Bearer ${getToken() ?? ""}` },
        },
      );
      if (!response.ok) {
        setActionError(apiErrorText(response.status, null, t));
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "postula-export.csv";
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      setActionError(t("demo.auth.genericError"));
    } finally {
      setExporting(false);
    }
  };

  // --- Cambio de contraseña (solo cuentas normales) --------------------------
  const passwordForm = useForm<{
    password_actual: string;
    password_nueva: string;
  }>({
    resolver: zodResolver(
      z.object({
        password_actual: z.string().min(1, t("demo.auth.passwordRequired")),
        password_nueva: z
          .string()
          .min(8, t("demo.auth.passwordShort"))
          .refine(
            (value) => new TextEncoder().encode(value).byteLength <= 72,
            t("demo.auth.invalidData"),
          ),
      }),
    ),
    defaultValues: { password_actual: "", password_nueva: "" },
  });

  const changePassword = useMutation({
    mutationFn: (values: { password_actual: string; password_nueva: string }) =>
      api.POST("/me/password", { body: values }),
    onSuccess: ({ error, response }) => {
      if (error) {
        setActionError(apiErrorText(response.status, error, t));
        return;
      }
      // La contraseña cambió: la sesión actual deja de servir (re-login).
      clearToken();
      onLogout();
    },
    onError: () => setActionError(t("demo.auth.genericError")),
  });

  // --- Borrado de cuenta (solo cuentas normales) -----------------------------
  const [confirmWord, setConfirmWord] = useState("");
  const expectedWord = lang === "es" ? "ELIMINAR" : "DELETE";

  const deleteAccount = useMutation({
    mutationFn: () => api.DELETE("/me"),
    onSuccess: ({ error, response }) => {
      if (error) {
        setActionError(apiErrorText(response.status, error, t));
        return;
      }
      clearToken();
      onLogout();
    },
    onError: () => setActionError(t("demo.auth.genericError")),
  });

  const textAreaField = (
    field: "resumen" | "experiencia" | "habilidades" | "formacion",
    label: string,
    rows: number,
    hint?: string,
    required = false,
  ) => (
    <div className="sm:col-span-2">
      <label
        htmlFor={`demo-perfil-${field}`}
        className={labelClass}
      >
        {label}
        {required ? " *" : ""}
      </label>
      <textarea
        id={`demo-perfil-${field}`}
        aria-describedby={hint ? `demo-perfil-${field}-hint` : undefined}
        className={inputClass}
        rows={rows}
        value={profileValues[field]}
        onChange={(event) => setField(field, event.target.value)}
      />
      {hint && (
        <p id={`demo-perfil-${field}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      )}
    </div>
  );

  const extraTextAreaField = (
    id: string,
    label: string,
    hint: string,
    rows: number,
    value: string,
    onChange: (value: string) => void,
  ) => (
    <div className="sm:col-span-2">
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <textarea
        id={id}
        aria-describedby={`${id}-hint`}
        className={inputClass}
        rows={rows}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
        {hint}
      </p>
    </div>
  );

  return (
    <section
      aria-labelledby="demo-account-title"
      className="card-surface rounded-xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h3
          id="demo-account-title"
          className="font-sans text-base font-semibold text-text"
        >
          {t("demo.account.title")}
        </h3>
        <span className="rounded-full border border-primary/60 px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.14em] text-primary">
          {isDemo
            ? t("demo.account.badgeDemo")
            : t("demo.account.badgeNormal")}
        </span>
      </div>

      <p className="mt-2 text-sm text-muted">
        {isDemo
          ? t("demo.account.noticeDemo")
          : t("demo.account.noticeNormal")}
      </p>

      <h4 className="mt-6 font-mono text-xs uppercase tracking-[0.16em] text-primary">
        {t("demo.account.profileTitle")}
      </h4>

      {profileQuery.isPending && (
        <p className="mt-2 font-mono text-xs text-muted">
          {t("demo.coldStart")}
        </p>
      )}

      <form
        className="mt-4 grid gap-4 sm:grid-cols-2"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          submitProfile();
        }}
      >
        <div className="sm:col-span-2">
          <h5 className={labelClass}>{t("demo.account.contactTitle")}</h5>
          <p className="mt-1 text-xs text-muted">
            {t("demo.account.contactHint")}
          </p>
        </div>

        <div>
          <label htmlFor="demo-perfil-nombre" className={labelClass}>
            {t("demo.account.fullName")} *
          </label>
          <input
            id="demo-perfil-nombre"
            className={inputClass}
            value={userName ?? ""}
            disabled
            readOnly
          />
        </div>

        <div>
          <label htmlFor="demo-perfil-correo" className={labelClass}>
            {t("demo.account.professionalEmail")} *
          </label>
          <input
            id="demo-perfil-correo"
            type="email"
            className={inputClass}
            value={email ?? ""}
            disabled
            readOnly
          />
        </div>

        <div>
          <label htmlFor="demo-perfil-telefono" className={labelClass}>
            {t("demo.account.fieldPhone")} *
          </label>
          <input
            id="demo-perfil-telefono"
            type="tel"
            className={inputClass}
            value={profileValues.telefono}
            onChange={(event) => setField("telefono", event.target.value)}
          />
        </div>

        <div>
          <label htmlFor="demo-perfil-ubicacion" className={labelClass}>
            {t("demo.panel.location")} *
          </label>
          <input
            id="demo-perfil-ubicacion"
            className={inputClass}
            value={profileValues.ubicacion}
            onChange={(event) => setField("ubicacion", event.target.value)}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="demo-perfil-enlace" className={labelClass}>
            {t("demo.account.fieldWebsite")} *
          </label>
          <input
            id="demo-perfil-enlace"
            type="url"
            className={inputClass}
            value={profileValues.enlace_portafolio}
            onChange={(event) =>
              setField("enlace_portafolio", event.target.value)
            }
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="demo-perfil-titulo" className={labelClass}>
            {t("demo.account.fieldTitle")} *
          </label>
          <input
            id="demo-perfil-titulo"
            aria-describedby="demo-perfil-titulo-hint"
            className={inputClass}
            value={profileValues.titulo}
            onChange={(event) => setField("titulo", event.target.value)}
          />
          <p id="demo-perfil-titulo-hint" className="mt-1 text-xs text-muted">
            {t("demo.account.titleHint")}
          </p>
        </div>

        {textAreaField(
          "resumen",
          t("demo.account.fieldSummary"),
          4,
          t("demo.account.summaryHint"),
          true,
        )}
        {textAreaField(
          "experiencia",
          t("demo.account.fieldExperience"),
          6,
          t("demo.account.experienceHint"),
          true,
        )}
        {textAreaField(
          "formacion",
          t("demo.account.fieldEducation"),
          4,
          t("demo.account.educationHint"),
          true,
        )}
        {extraTextAreaField(
          "demo-perfil-cursos",
          t("demo.account.courses"),
          t("demo.account.coursesHint"),
          2,
          cursos,
          setCursos,
        )}
        {textAreaField(
          "habilidades",
          t("demo.account.fieldSkills"),
          3,
          t("demo.account.skillsHint"),
          true,
        )}
        {extraTextAreaField(
          "demo-perfil-idiomas",
          t("demo.account.languages"),
          t("demo.account.languagesHint"),
          2,
          idiomas,
          setIdiomas,
        )}
        {extraTextAreaField(
          "demo-perfil-datos-extra",
          t("demo.account.extraData"),
          t("demo.account.extraHint"),
          2,
          datosExtra,
          setDatosExtra,
        )}

        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <SubmitButton disabled={saveProfile.isPending}>
            {saveProfile.isPending
              ? t("demo.loading")
              : t("demo.account.saveProfile")}
          </SubmitButton>
          {profileSaved && (
            <p className="text-sm text-muted" role="status">
              {t("demo.account.profileSaved")}
            </p>
          )}
        </div>
      </form>

      <div className="mt-6 border-t border-border pt-5">
        <button
          type="button"
          className="rounded-md border border-border px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary transition-colors hover:border-primary disabled:opacity-50"
          disabled={exporting}
          onClick={downloadCsv}
        >
          {t("demo.account.exportCsv")}
        </button>
      </div>

      {isDemo && (
        <div className="mt-6 space-y-2 border-t border-border pt-5">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary">
            {t("demo.account.passwordTitle")}
          </p>
          <p className="text-sm text-muted">
            {t("demo.account.passwordDemoNote")}
          </p>
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
            {t("demo.account.deleteTitle")}
          </p>
          <p className="text-sm text-muted">
            {t("demo.account.deleteDemoNote")}
          </p>
        </div>
      )}

      {!isDemo && (
        <>
          <form
            className="mt-6 grid gap-4 border-t border-border pt-5 sm:grid-cols-2"
            noValidate
            onSubmit={passwordForm.handleSubmit((values) =>
              changePassword.mutate(values),
            )}
          >
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary sm:col-span-2">
              {t("demo.account.passwordTitle")}
            </p>
            <TextField
              id="demo-cuenta-password-actual"
              label={t("demo.account.currentPassword")}
              type="password"
              autoComplete="current-password"
              error={passwordForm.formState.errors.password_actual?.message}
              fieldProps={passwordForm.register("password_actual")}
            />
            <TextField
              id="demo-cuenta-password-nueva"
              label={t("demo.account.newPassword")}
              type="password"
              autoComplete="new-password"
              error={passwordForm.formState.errors.password_nueva?.message}
              fieldProps={passwordForm.register("password_nueva")}
            />
            <div className="sm:col-span-2">
              <SubmitButton
                disabled={
                  passwordForm.formState.isSubmitting || changePassword.isPending
                }
              >
                {changePassword.isPending
                  ? t("demo.loading")
                  : t("demo.account.changePassword")}
              </SubmitButton>
            </div>
          </form>

          <div className="mt-6 border-t border-border pt-5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
              {t("demo.account.deleteTitle")}
            </p>
            <p className="mt-2 text-sm text-muted">
              {t("demo.account.deleteWarning")}
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <label htmlFor="demo-cuenta-delete-confirm" className={labelClass}>
                  {t("demo.account.typeToConfirm")}
                </label>
                <input
                  id="demo-cuenta-delete-confirm"
                  className={inputClass}
                  value={confirmWord}
                  onChange={(event) => setConfirmWord(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <button
                type="button"
                className={dangerButtonClass}
                disabled={
                  confirmWord.trim().toUpperCase() !== expectedWord ||
                  deleteAccount.isPending
                }
                onClick={() => deleteAccount.mutate()}
              >
                {t("demo.account.deleteAccount")}
              </button>
            </div>
          </div>
        </>
      )}

      {actionError && (
        <p className="mt-4 text-sm text-accent" role="alert">
          {actionError}
        </p>
      )}
    </section>
  );
}
