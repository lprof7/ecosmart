import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./locales/ar/common.json";
import fr from "./locales/fr/common.json";
import en from "./locales/en/common.json";

const STORAGE_KEY = "ecosmart_lang";

export type AppLocale = "ar" | "fr" | "en";

export function applyDocumentDirection(lang: AppLocale) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  localStorage.setItem(STORAGE_KEY, lang);
}

const saved = (localStorage.getItem(STORAGE_KEY) as AppLocale | null) || "ar";
const initialLang: AppLocale = ["ar", "fr", "en"].includes(saved) ? saved : "ar";

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    fr: { translation: fr },
    en: { translation: en }
  },
  lng: initialLang,
  fallbackLng: "ar",
  interpolation: { escapeValue: false }
});

applyDocumentDirection(initialLang);

i18n.on("languageChanged", (lng) => {
  applyDocumentDirection((["ar", "fr", "en"].includes(lng) ? lng : "ar") as AppLocale);
});

export default i18n;
