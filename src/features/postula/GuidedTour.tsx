import type { Lang } from "@/i18n/ui";
import { useTranslations } from "@/i18n/utils";

/**
 * Ruta de la demostración como cuadro de texto junto al aviso de la API
 * (visible también antes del login, en la página de la demo).
 */
export default function GuidedTour({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  return (
    <section
      aria-labelledby="demo-guided-title"
      className="card-surface rounded-xl p-6"
    >
      <h3
        id="demo-guided-title"
        className="font-sans text-base font-semibold text-text"
      >
        {t("demo.guided.title")}
      </h3>
      <div className="mt-3 space-y-1 text-sm text-muted">
        <p>{t("demo.guided.step1")}</p>
        <p>{t("demo.guided.step2")}</p>
        <p>{t("demo.guided.step3")}</p>
        <p>{t("demo.guided.step4")}</p>
        <p>{t("demo.guided.step5")}</p>
      </div>
      <p className="mt-3 font-mono text-xs text-muted">{t("demo.guided.note")}</p>
    </section>
  );
}
