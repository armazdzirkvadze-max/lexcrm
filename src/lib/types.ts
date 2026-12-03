// Firestore document shapes. Stored values stay in English (as in the
// original LexCRM) so existing data keeps working; labels are translated.

export type CaseStatus = "Active" | "Pending" | "Closed";
export type Priority = "High" | "Medium" | "Low";
export type TaskStatus = "Todo" | "In Progress" | "Done";
export type BillingStatus = "Draft" | "Invoiced" | "Paid";
export type EventType = "Meeting" | "Court" | "Deadline" | "Deposition" | "Other";
export type Role = "Admin" | "Member";

export interface Client {
  id: string;
  firmId?: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  createdAt: string;
  /** Fee arrangement (Clients & fees page). */
  feeType?: FeeType | "";
  /** Hourly rate, fixed fee or monthly retainer, depending on feeType. */
  feeAmount?: number;
  feeNotes?: string;
}

export type FeeType = "Hourly" | "Fixed" | "Retainer";

export type LedgerType = "Income" | "Expense";

/** A manual line in Income & expenses. Paid invoices are added automatically, not stored here. */
export interface LedgerEntry {
  id: string;
  firmId?: string;
  date: string;
  type: LedgerType;
  category: string;
  description: string;
  amount: number;
  clientId: string;
}

export interface Case {
  id: string;
  firmId?: string;
  clientId: string;
  title: string;
  caseNumber: string;
  type: string;
  status: CaseStatus;
  priority: Priority;
  description: string;
  openDate: string;
  dueDate: string;
}

export interface Task {
  id: string;
  firmId?: string;
  caseId: string;
  title: string;
  status: TaskStatus;
  priority: Priority;
  dueDate: string;
  notes: string;
}

export interface BillingEntry {
  id: string;
  firmId?: string;
  caseId: string;
  description: string;
  hours: number;
  rate: number;
  date: string;
  status: BillingStatus;
}

/** Stored invoice status; "Overdue" is shown when a Sent invoice passes its due date. */
export type InvoiceStatus = "Draft" | "Sent" | "Paid";

/** One invoice line. Billing lines are copied in, so the invoice never changes afterwards. */
export interface InvoiceLine {
  /** The billing entry this line came from ("" for a line typed on the invoice). */
  entryId: string;
  caseId: string;
  description: string;
  date: string;
  hours: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  firmId?: string;
  /** e.g. DA-2026-001 */
  number: string;
  clientId: string;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  currency: "USD";
  /** Percent, e.g. 18 or 0. */
  vatRate: number;
  lines: InvoiceLine[];
  subtotal: number;
  vat: number;
  total: number;
  notes: string;
  paidDate: string;
  createdAt: string;
  /** Firm details as they were when the invoice was created. */
  issuer?: Partial<FirmProfile>;
}

export interface CalEvent {
  id: string;
  firmId?: string;
  caseId: string;
  title: string;
  date: string;
  time: string;
  duration: number;
  type: EventType;
  location: string;
}

export interface CaseDocument {
  id: string;
  firmId: string;
  caseId: string;
  name: string;
  size: number;
  type: string;
  tag: string;
  storagePath: string;
  downloadURL: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface CaseNote {
  id: string;
  firmId: string;
  caseId: string;
  text: string;
  type: "note" | "activity";
  isPrivate: boolean;
  author: string;
  createdAt: string;
}

export interface Member {
  uid: string;
  email: string;
  role: Role;
  joinedAt: string;
}

/** Details printed on invoices; edited in Settings by the firm admin. */
export interface FirmProfile {
  legalName: string;
  legalNameEn: string;
  idCode: string;
  address: string;
  addressEn: string;
  phone: string;
  email: string;
  website: string;
  bankName: string;
  iban: string;
  swift: string;
  /** Default days between issue and due date. */
  termDays: number;
  /** Default VAT percent for new invoices (18 or 0). */
  vatRate: number;
  /** Printed at the bottom of every invoice. */
  footer: string;
  /** Firm logo in Firebase Storage (shown on invoices). */
  logoUrl: string;
  logoPath: string;
}

export interface Firm {
  id: string;
  name: string;
  inviteCode: string;
  adminId: string;
  members: Member[];
  createdAt: string;
  profile?: Partial<FirmProfile>;
}

export interface Profile {
  uid: string;
  email: string;
  firmId: string;
  role: Role;
}

/** Option lists: `value` is stored, `key` is the translation key. */
export interface Option<T extends string = string> {
  value: T;
  key: string;
}

export const CASE_TYPES: Option[] = [
  { value: "Civil Litigation", key: "civilLitigation" },
  { value: "Corporate", key: "corporate" },
  { value: "Immigration", key: "immigration" },
  { value: "Estate", key: "estate" },
  { value: "Criminal", key: "criminal" },
  { value: "Family", key: "family" },
  { value: "Real Estate", key: "realEstate" },
  { value: "IP", key: "ip" },
  { value: "Tax", key: "tax" },
  { value: "Other", key: "other" },
];

export const CASE_STATUSES: Option<CaseStatus>[] = [
  { value: "Active", key: "active" },
  { value: "Pending", key: "pending" },
  { value: "Closed", key: "closedStatus" },
];

export const PRIORITIES: Option<Priority>[] = [
  { value: "High", key: "high" },
  { value: "Medium", key: "medium" },
  { value: "Low", key: "low" },
];

export const TASK_STATUSES: Option<TaskStatus>[] = [
  { value: "Todo", key: "todo" },
  { value: "In Progress", key: "inProgress" },
  { value: "Done", key: "done" },
];

export const BILLING_STATUSES: Option<BillingStatus>[] = [
  { value: "Draft", key: "draft" },
  { value: "Invoiced", key: "invoiced" },
  { value: "Paid", key: "paid" },
];

export const EVENT_TYPES: Option<EventType>[] = [
  { value: "Meeting", key: "meeting" },
  { value: "Court", key: "court" },
  { value: "Deadline", key: "deadline" },
  { value: "Deposition", key: "deposition" },
  { value: "Other", key: "other" },
];

export const DOC_TAGS: Option[] = [
  { value: "General", key: "general" },
  { value: "Contract", key: "contract" },
  { value: "Claim", key: "claim" },
  { value: "Evidence", key: "evidence" },
  { value: "Invoice", key: "invoice" },
  { value: "Correspondence", key: "correspondence" },
  { value: "Court Filing", key: "courtFiling" },
  { value: "Other", key: "other" },
];

/** Translation key for a stored value, falling back to the value itself. */
export function optionKey(options: Option[], value: string): string {
  return options.find((o) => o.value === value)?.key ?? value;
}
