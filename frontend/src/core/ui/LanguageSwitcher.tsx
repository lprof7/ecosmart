import { useTranslation } from "react-i18next";
import type { AppLocale } from "@/core/i18n/i18n";

const langs: { code: AppLocale; label: string }[] = [
  { code: "ar", label: "العربية" },
  { code: "fr", label: "FR" },
  { code: "en", label: "EN" }
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  return (
    <div className="inline-flex rounded-xl border border-eco-border bg-white p-1">
      {langs.map((item) => {
        const active = i18n.language === item.code;
        return (
          <button
            key={item.code}
            type="button"
            onClick={() => i18n.changeLanguage(item.code)}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              active ? "bg-eco-deep text-white" : "text-slate-700 hover:bg-eco-surface"
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
