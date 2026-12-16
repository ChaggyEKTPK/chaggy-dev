import type { Lang } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

/**
 * Ruta de la demostración: cuadro expandible junto al aviso de la API real.
 * Empieza cerrado para no competir visualmente con el aviso y el login.
 */
export default function GuidedTour({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);

  return (
    <details className="card-surface rounded-xl p-4">
      <summary className="cursor-pointer font-mono text-xs uppercase tracking-[0.16em] text-primary">
        {t("demo.guided.title")}
      </summary>
      <div className="mt-3 space-y-1 text-xs text-muted">
        <p>{t("demo.guided.step1")}</p>
        <p>{t("demo.guided.step2")}</p>
        <p>{t("demo.guided.step3")}</p>
        <p>{t("demo.guided.step4")}</p>
        <p>{t("demo.guided.step5")}</p>
      </div>
      <p className="mt-2 font-mono text-[11px] text-muted">
        {t("demo.guided.note")}
      </p>
    </details>
  );
}
