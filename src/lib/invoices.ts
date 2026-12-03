import dayjs from "dayjs";
import type { BillingEntry, Invoice, InvoiceLine } from "./types";

/** What the page shows: stored status, or "Overdue" for a Sent invoice past its due date. */
export type InvoiceView = "Draft" | "Sent" | "Overdue" | "Paid";

export const INVOICE_PREFIX = "DA";
export const DEFAULT_VAT = 18;
/** Days between issue date and due date on a new invoice. */
export const DEFAULT_TERM_DAYS = 14;

export const today = () => dayjs().format("YYYY-MM-DD");

/** Dates on finance pages and on the invoice itself: DD.MM.YYYY. */
export const fmtDate = (d?: string) => (d ? dayjs(d).format("DD.MM.YYYY") : "");

export function viewStatus(inv: Pick<Invoice, "status" | "dueDate">): InvoiceView {
  if (inv.status === "Sent" && inv.dueDate && inv.dueDate < today()) return "Overdue";
  return inv.status;
}

export const round2 = (n: number) => Math.round((n || 0) * 100) / 100;

export const entryAmount = (b: Pick<BillingEntry, "hours" | "rate">) => round2((b.hours || 0) * (b.rate || 0));

export function lineFromEntry(b: BillingEntry): InvoiceLine {
  return {
    entryId: b.id,
    caseId: b.caseId || "",
    description: b.description || "",
    date: b.date || "",
    hours: b.hours || 0,
    rate: b.rate || 0,
    amount: entryAmount(b),
  };
}

export function totals(lines: Pick<InvoiceLine, "amount">[], vatRate: number) {
  const subtotal = round2(lines.reduce((s, l) => s + (l.amount || 0), 0));
  const vat = round2((subtotal * (vatRate || 0)) / 100);
  return { subtotal, vat, total: round2(subtotal + vat) };
}

/** Next number for the year of `issueDate`: DA-2026-001, DA-2026-002, ... */
export function nextNumber(existing: Pick<Invoice, "number">[], issueDate: string) {
  const year = dayjs(issueDate || undefined).year();
  const prefix = `${INVOICE_PREFIX}-${year}-`;
  const max = existing.reduce((m, i) => {
    if (!i.number?.startsWith(prefix)) return m;
    const n = parseInt(i.number.slice(prefix.length), 10);
    return Number.isFinite(n) && n > m ? n : m;
  }, 0);
  return prefix + String(max + 1).padStart(3, "0");
}
