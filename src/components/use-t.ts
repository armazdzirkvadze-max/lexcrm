import { useTranslation } from "react-i18next";

type T = (key: string, values?: Record<string, unknown>) => string;

/** LexCRM strings live under "app" in src/messages/*.json. */
export function useT() {
  const { t } = useTranslation(undefined, { keyPrefix: "app" });
  return t as T;
}

/**
 * Strings of one app section, from src/messages/sections/<section>/<lng>.json.
 * `useST("finance")("invoices")` reads app.finance.invoices.
 */
export function useST(section: string) {
  const { t } = useTranslation(undefined, { keyPrefix: `app.${section}` });
  return t as T;
}
