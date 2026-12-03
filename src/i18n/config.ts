import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import ICU from "i18next-icu";
import resourcesToBackend from "i18next-resources-to-backend";
import { initReactI18next } from "react-i18next";

import { isLocale, isRtl, routing } from "./routing";

const syncDocument = (lng: string) => {
  const locale = isLocale(lng) ? lng : routing.defaultLocale;
  document.documentElement.lang = locale;
  document.documentElement.dir = isRtl(locale) ? "rtl" : "ltr";
};

i18n.on("languageChanged", syncDocument);

const sectionMessages = import.meta.glob("../messages/sections/*/*.json");

i18n
  .use(ICU)
  .use(LanguageDetector)
  .use(
    // Vite code-splits one chunk per locale JSON. Each app section keeps its
    // own strings in messages/sections/<section>/<lng>.json, merged in under
    // "app.<section>".
    resourcesToBackend(async (lng: string) => {
      const base = (await import(`../messages/${lng}.json`)).default as {
        app: Record<string, unknown>;
      };
      const app = { ...base.app };
      await Promise.all(
        Object.entries(sectionMessages)
          .filter(([path]) => path.endsWith(`/${lng}.json`))
          .map(async ([path, load]) => {
            const section = path.split("/").at(-2) as string;
            app[section] = ((await load()) as { default: unknown }).default;
          }),
      );
      return { ...base, app };
    }),
  )
  .use(initReactI18next)
  .init({
    supportedLngs: [...routing.locales],
    fallbackLng: routing.defaultLocale,
    load: "languageOnly", // "en-US" -> "en"
    ns: ["translation"],
    defaultNS: "translation",
    keySeparator: ".",
    nsSeparator: false, // keys/values may contain ":"
    returnNull: false,
    returnObjects: false,
    interpolation: { escapeValue: false }, // React already escapes
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "lexcrm-lang",
      caches: ["localStorage"],
    },
    react: { useSuspense: true },
  });

export default i18n;
