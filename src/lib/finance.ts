import dayjs from "dayjs";
import { entryAmount } from "./invoices";
import type { BillingEntry, Client, FeeType, Invoice, LedgerEntry, LedgerType } from "./types";

export const FEE_TYPES: FeeType[] = ["Hourly", "Fixed", "Retainer"];

/** Stored values (English); labels come from finance.cat_<value>. */
export const INCOME_CATEGORIES = ["Legal fees", "Costs recovered", "Other income"];
export const EXPENSE_CATEGORIES = [
  "Rent",
  "Salaries",
  "Taxes",
  "Court and state fees",
  "Notary and registry",
  "Translation",
  "Software",
  "Office supplies",
  "Utilities and phone",
  "Travel",
  "Marketing",
  "Accounting",
  "Bank fees",
  "Other expense",
];

/** Translation key for a category ("Court and state fees" -> "cat_Court_and_state_fees"). */
export const catKey = (c: string) => "cat_" + c.replace(/\s+/g, "_");

/** One row of Income & expenses: a manual entry or a paid invoice. */
export interface LedgerRow {
  key: string;
  date: string;
  type: LedgerType;
  category: string;
  description: string;
  amount: number;
  clientId: string;
  /** Set for rows that come from a paid invoice (not editable here). */
  invoice?: Invoice;
  entry?: LedgerEntry;
}

export function ledgerRows(entries: LedgerEntry[], invoices: Invoice[]): LedgerRow[] {
  const fromInvoices: LedgerRow[] = invoices
    .filter((i) => i.status === "Paid")
    .map((i) => ({
      key: "inv-" + i.id,
      date: i.paidDate || i.issueDate,
      type: "Income",
      category: "Legal fees",
      description: i.number,
      amount: i.total || 0,
      clientId: i.clientId,
      invoice: i,
    }));
  const manual: LedgerRow[] = entries.map((e) => ({
    key: e.id,
    date: e.date,
    type: e.type,
    category: e.category,
    description: e.description,
    amount: e.amount || 0,
    clientId: e.clientId || "",
    entry: e,
  }));
  return [...fromInvoices, ...manual].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}

/** "YYYY-MM" or "YYYY" prefix match on a "YYYY-MM-DD" date. */
export const inPeriod = (date: string | undefined, period: string) => !!date && date.startsWith(period);

export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((s, x) => s + (f(x) || 0), 0);

/** Everything the monthly report shows, for one "YYYY-MM". */
export function monthFigures(
  month: string,
  data: { billing: BillingEntry[]; invoices: Invoice[]; ledger: LedgerEntry[] },
) {
  const work = data.billing.filter((b) => inPeriod(b.date, month));
  const issued = data.invoices.filter((i) => i.status !== "Draft" && inPeriod(i.issueDate, month));
  const rows = ledgerRows(data.ledger, data.invoices).filter((r) => inPeriod(r.date, month));
  const income = rows.filter((r) => r.type === "Income");
  const expenses = rows.filter((r) => r.type === "Expense");
  const collected = sum(income, (r) => r.amount);
  const spent = sum(expenses, (r) => r.amount);
  return {
    work,
    hours: sum(work, (b) => b.hours),
    workValue: sum(work, entryAmount),
    issued,
    invoiced: sum(issued, (i) => i.total),
    income,
    expenses,
    collected,
    spent,
    net: collected - spent,
  };
}

/** The last `n` months up to and including `month`, oldest first. */
export const lastMonths = (month: string, n: number) =>
  Array.from({ length: n }, (_, i) => dayjs(month + "-01").subtract(n - 1 - i, "month").format("YYYY-MM"));

/** Client's fee as a short text, e.g. "$250 / hour". */
export function feeLabel(c: Pick<Client, "feeType" | "feeAmount">, f: (k: string, v?: Record<string, unknown>) => string, money: (n: number) => string) {
  if (!c.feeType) return "";
  const amount = money(c.feeAmount || 0);
  return f(`fee_${c.feeType}_label`, { amount });
}

export function toCsv(rows: (string | number)[][]) {
  const cell = (v: string | number) => {
    const s = String(v ?? "");
    return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  // BOM so Excel opens Georgian text correctly.
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export function downloadFile(name: string, content: string, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
