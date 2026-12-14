import type { ReactNode } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

/**
 * Primitivos de formulario de la demo de Postula.
 *
 * Antes, `AuthPanel` y `ApplicationsPanel` repetían la misma cadena de
 * clases de input/etiqueta/error y el mismo botón primario. Centralizarlos
 * aquí mantiene un solo sitio donde ajustar el estilo de los campos.
 */
export const inputClass =
  "mt-1 w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-muted";
export const labelClass =
  "font-mono text-xs uppercase tracking-[0.16em] text-primary";
export const errorClass = "mt-1 text-sm text-accent";
const submitClass =
  "rounded-lg bg-primary px-5 py-2.5 font-mono text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50";

interface TextFieldProps {
  id: string;
  label: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  error?: string;
  /** Resultado de `form.register("campo")` del formulario dueño. */
  fieldProps: UseFormRegisterReturn;
}

/** Campo de texto con etiqueta y error accesible. */
export function TextField({
  id,
  label,
  type = "text",
  autoComplete,
  placeholder,
  error,
  fieldProps,
}: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={inputClass}
        aria-invalid={!!error}
        {...fieldProps}
      />
      {error && (
        <p className={errorClass} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  error?: string;
  fieldProps: UseFormRegisterReturn;
  children: ReactNode;
}

/** Selector con la misma apariencia que `TextField`. */
export function SelectField({
  id,
  label,
  error,
  fieldProps,
  children,
}: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <select
        id={id}
        className={inputClass}
        aria-invalid={!!error}
        {...fieldProps}
      >
        {children}
      </select>
      {error && (
        <p className={errorClass} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Botón primario de envío, compartido por login, registro y alta. */
export function SubmitButton({
  disabled,
  wide = false,
  className = "",
  children,
}: {
  disabled?: boolean;
  /** Ancho completo en móvil (login/registro); el alta usa su ancho natural. */
  wide?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className={`${submitClass} ${wide ? "w-full sm:w-auto" : ""} ${className}`.trim()}
    >
      {children}
    </button>
  );
}

/** Par etiqueta/valor de las tarjetas de estadísticas. */
export function StatItem({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="font-mono text-[11px] uppercase tracking-[0.16em] text-muted">
        {label}
      </dt>
      <dd className="mt-1 font-display text-lg text-primary">{value}</dd>
    </div>
  );
}

/** True si hay rango salarial completo y el mínimo supera al máximo. */
export function isSalaryRangeInvalid(
  min: number | null | undefined,
  max: number | null | undefined,
): boolean {
  return min != null && max != null && min > max;
}
