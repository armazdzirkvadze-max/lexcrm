// Legislative news items, stored per firm in the "legalNews" collection.
// The Overview page shows the latest ones in its news strip; the Knowledge
// base > Legislative news page lists and manages them.

export interface LegalNews {
  id: string;
  firmId?: string;
  title: string;
  /** Publishing body, e.g. "Parliament", "State Audit Office". */
  source: string;
  url: string;
  /** YYYY-MM-DD */
  date: string;
  category: string;
  summary: string;
  createdAt: string;
}

export const LEGAL_NEWS_RESOURCE = "legalNews";
