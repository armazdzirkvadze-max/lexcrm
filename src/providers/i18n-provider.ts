import i18n from "@/i18n/config";
import type { I18nProvider } from "@refinedev/core";

// Refine's own strings (buttons, notifications) live in the "refine" section
// of each messages file; LexCRM's strings stay under "app".
export const i18nProvider: I18nProvider = {
  translate: (key, options, defaultMessage) => {
    const full = `refine.${key}`;
    if (i18n.exists(full)) return i18n.t(full, options) as string;
    return defaultMessage ?? key;
  },
  changeLocale: (lang) => i18n.changeLanguage(lang),
  getLocale: () => i18n.resolvedLanguage ?? "en",
};
