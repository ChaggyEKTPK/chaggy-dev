import { useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";

import { api, messageFromApiError } from "./client";
import { StatItem, SubmitButton, TextField } from "./fields";
import type { Lang, UIKey } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

interface Props {
  lang: Lang;
  onLogin: (token: string) => boolean;
}

type Mode = "login" | "register";

type LoginValues = { email: string; password: string };
type RegisterValues = { nombre: string; email: string; password: string };

type Translate = (key: UIKey) => string;

/**
 * Campos email/contraseña de cada formulario. Van separados por tipo porque
 * login y registro son dos `useForm` distintos y React Hook Form no permite
 * llamar a `register` sobre la unión de ambos.
 */
function LoginFields({ form, t }: { form: UseFormReturn<LoginValues>; t: Translate }) {
  return (
    <>
      <TextField
        id="demo-email"
        label={t("demo.auth.email")}
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        fieldProps={form.register("email")}
      />
      <TextField
        id="demo-password"
        label={t("demo.auth.password")}
        type="password"
        autoComplete="current-password"
        error={form.formState.errors.password?.message}
        fieldProps={form.register("password")}
      />
    </>
  );
}

function RegisterFields({ form, t }: { form: UseFormReturn<RegisterValues>; t: Translate }) {
  return (
    <>
      <TextField
        id="demo-nombre"
        label={t("demo.auth.name")}
        autoComplete="name"
        error={form.formState.errors.nombre?.message}
        fieldProps={form.register("nombre")}
      />
      <TextField
        id="demo-email"
        label={t("demo.auth.email")}
        type="email"
        autoComplete="email"
        error={form.formState.errors.email?.message}
        fieldProps={form.register("email")}
      />
      <TextField
        id="demo-password"
        label={t("demo.auth.password")}
        type="password"
        autoComplete="new-password"
        error={form.formState.errors.password?.message}
        fieldProps={form.register("password")}
      />
    </>
  );
}

export default function AuthPanel({ lang, onLogin }: Props) {
  const t = useTranslations(lang);
  const [mode, setMode] = useState<Mode>("login");
  const [notice, setNotice] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Los mensajes de validación salen del diccionario para que la página en
  // inglés no muestre textos en español del cliente.
  const loginSchema = z.object({
    email: z.email(t("demo.auth.emailInvalid")),
    password: z.string().min(1, t("demo.auth.passwordRequired")),
  });
  const registerSchema = z.object({
    nombre: z.string().trim().min(1, t("demo.auth.nameRequired")).max(120),
    email: z.email(t("demo.auth.emailInvalid")),
    password: z
      .string()
      .min(8, t("demo.auth.passwordShort"))
      .refine(
        (value) => new TextEncoder().encode(value).byteLength <= 72,
        t("demo.auth.invalidData"),
      ),
  });

  const loginForm = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const registerForm = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { nombre: "", email: "", password: "" },
  });

  // Estadísticas públicas: sirven además de «calentamiento» del arranque en
  // frío de Render, porque el navegador ya habrá contactado con la API.
  const health = useQuery({
    queryKey: ["postula", "ready"],
    retry: false,
    queryFn: async () => {
      const { data, error } = await api.GET("/ready");
      if (error || !data) throw new Error("ready");
      return data;
    },
  });

  const publicStats = useQuery({
    queryKey: ["postula", "public-stats"],
    retry: 1,
    queryFn: async () => {
      const { data, error } = await api.GET("/public/stats");
      if (error || !data) {
        throw new Error(messageFromApiError(error) ?? "stats");
      }
      return data;
    },
  });

  const localizedError = (
    status: number | undefined,
    serverMessage: string | undefined,
  ): string => {
    if (status === 429) return t("demo.rateLimited");
    if (status === 401) return t("demo.auth.invalidCredentials");
    if (status === 409) return t("demo.auth.emailTaken");
    if (status === 400) return t("demo.auth.invalidData");
    return serverMessage ?? t("demo.auth.genericError");
  };

  const handleLogin = async (values: LoginValues) => {
    setServerError(null);
    setNotice(null);
    try {
      const { data, error, response } = await api.POST("/auth/login", {
        body: values,
      });
      if (error || !data) {
        setServerError(
          localizedError(response?.status, messageFromApiError(error)),
        );
        return;
      }
      if (!onLogin(data.token)) {
        // El navegador bloquea sessionStorage: sin sitio donde guardar el
        // token la sesión no puede persistir; mejor avisar que fingir login.
        setServerError(t("demo.auth.storageBlocked"));
      }
    } catch {
      setServerError(t("demo.auth.genericError"));
    }
  };

  const handleRegister = async (values: RegisterValues) => {
    setServerError(null);
    setNotice(null);
    try {
      const { data, error, response } = await api.POST("/auth/register", {
        body: values,
      });
      if (error || !data) {
        setServerError(
          localizedError(response?.status, messageFromApiError(error)),
        );
        return;
      }
      // La 201 no devuelve token: se vuelve al login con el aviso y el correo
      // ya rellenado.
      setMode("login");
      loginForm.setValue("email", values.email);
      setNotice(t("demo.auth.registered"));
    } catch {
      setServerError(t("demo.auth.genericError"));
    }
  };

  const tabButton = (tab: Mode, labelKey: UIKey) => (
    <button
      key={tab}
      type="button"
      aria-pressed={mode === tab}
      onClick={() => {
        setMode(tab);
        setServerError(null);
        setNotice(null);
      }}
      className={`rounded-md px-4 py-2 font-mono text-sm transition-colors ${
        mode === tab
          ? "bg-primary text-white"
          : "text-muted hover:text-primary"
      }`}
    >
      {t(labelKey)}
    </button>
  );

  return (
    <div className="card-surface rounded-xl p-6 sm:p-8">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("demo.title")}>
        {tabButton("login", "demo.auth.signIn")}
        {tabButton("register", "demo.auth.signUp")}
      </div>

      {mode === "login" ? (
        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={loginForm.handleSubmit(handleLogin)}
        >
          <LoginFields form={loginForm} t={t} />
          <SubmitButton wide disabled={loginForm.formState.isSubmitting}>
            {loginForm.formState.isSubmitting
              ? t("demo.loading")
              : t("demo.auth.submitSignIn")}
          </SubmitButton>
        </form>
      ) : (
        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={registerForm.handleSubmit(handleRegister)}
        >
          <RegisterFields form={registerForm} t={t} />
          <SubmitButton wide disabled={registerForm.formState.isSubmitting}>
            {registerForm.formState.isSubmitting
              ? t("demo.loading")
              : t("demo.auth.submitSignUp")}
          </SubmitButton>
        </form>
      )}

      {notice && (
        <p className="mt-4 rounded-md border border-border bg-surface-2 px-3 py-2 text-sm text-text" role="status">
          {notice}
        </p>
      )}
      {serverError && (
        <p className="mt-4 rounded-md border border-accent px-3 py-2 text-sm text-accent" role="alert">
          {serverError}
        </p>
      )}

      <div className="mt-8 border-t border-border pt-5">
        {publicStats.isPending && (
          <p className="font-mono text-xs text-muted">{t("demo.coldStart")}</p>
        )}
        {publicStats.isError && (
          <p className="font-mono text-xs text-muted">
            {t("demo.auth.genericError")}{" "}
            <button
              type="button"
              onClick={() => publicStats.refetch()}
              className="text-primary underline underline-offset-4 hover:text-accent"
            >
              {t("demo.retry")}
            </button>
          </p>
        )}
        {publicStats.data && (
          <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {(
              [
                ["demo.stats.applications", publicStats.data.postulaciones],
                ["demo.stats.interviews", publicStats.data.entrevistas],
                ["demo.stats.offers", publicStats.data.ofertas],
                ["demo.stats.companies", publicStats.data.empresas],
              ] as Array<[UIKey, number]>
            ).map(([labelKey, value]) => (
              <StatItem key={labelKey} label={t(labelKey)} value={value} />
            ))}
          </dl>
        )}
        <p className="mt-4 font-mono text-xs text-muted" role="status">
          {health.isPending
            ? "…"
            : health.isError
              ? t("demo.health.down")
              : t("demo.health.ok")}
        </p>
      </div>
    </div>
  );
}
