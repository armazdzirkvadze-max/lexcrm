import { db } from "@/lib/firebase";
import { requireFirmId } from "@/providers/session";
import Docxtemplater from "docxtemplater";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";
import PizZip from "pizzip";
import { fmtDate, today } from "./invoices";
import { optionKey, CASE_TYPES, type Case, type Client, type FirmProfile } from "./types";

/** Translation key for a category ("Claims and court" -> "cat_Claims_and_court"). */
export const catLabel = (c: string) => "cat_" + c.replace(/\s+/g, "_");

export const TEMPLATE_CATEGORIES = ["Contracts", "Claims and court", "Powers of attorney", "Letters", "Corporate", "Other"];

/** Document type used when a filled template is saved to a matter. */
export const CATEGORY_DOC_TAG: Record<string, string> = {
  Contracts: "Contract",
  "Claims and court": "Court Filing",
  Letters: "Correspondence",
};

export const MAX_TEMPLATE = 5 * 1024 * 1024;

export interface Template {
  id: string;
  firmId?: string;
  name: string;
  category: string;
  description: string;
  fileName: string;
  size: number;
  /** Markers found in the file, e.g. ["client_name", "court_name"]. */
  fields: string[];
  /** The .docx is kept in Firestore as base64 pieces: templateFiles/{id}_0, _1, ... */
  chunks: number;
  uploadedBy: string;
  uploadedAt: string;
}

/** Markers the CRM fills in by itself. Labels: templates.fld_<key>. */
export const AUTO_FIELDS = [
  "today",
  "client_name",
  "client_company",
  "client_email",
  "client_phone",
  "case_title",
  "case_number",
  "case_type",
  "case_open_date",
  "case_due_date",
  "case_description",
  "firm_name",
  "firm_name_en",
  "firm_id_code",
  "firm_address",
  "firm_address_en",
  "firm_phone",
  "firm_email",
  "firm_bank",
  "firm_iban",
  "lawyer_email",
] as const;

export function autoValues(opts: {
  client?: Client;
  matter?: Case;
  profile: FirmProfile;
  userEmail?: string;
  t: (k: string) => string;
}): Record<string, string> {
  const { client, matter, profile: p } = opts;
  return {
    today: fmtDate(today()),
    client_name: client?.name ?? "",
    client_company: client?.company ?? "",
    client_email: client?.email ?? "",
    client_phone: client?.phone ?? "",
    case_title: matter?.title ?? "",
    case_number: matter?.caseNumber ?? "",
    case_type: matter?.type ? opts.t(optionKey(CASE_TYPES, matter.type)) : "",
    case_open_date: fmtDate(matter?.openDate),
    case_due_date: fmtDate(matter?.dueDate),
    case_description: matter?.description ?? "",
    firm_name: p.legalName,
    firm_name_en: p.legalNameEn,
    firm_id_code: p.idCode,
    firm_address: p.address,
    firm_address_en: p.addressEn,
    firm_phone: p.phone,
    firm_email: p.email,
    firm_bank: p.bankName,
    firm_iban: p.iban,
    lawyer_email: opts.userEmail ?? "",
  };
}

const makeDoc = (buf: ArrayBuffer, parser?: (tag: string) => { get: () => unknown }) =>
  new Docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, nullGetter: () => "", parser });

/** Reads the markers in a .docx. Throws with a readable message if the file has broken markers. */
export function findFields(buf: ArrayBuffer): string[] {
  const seen = new Set<string>();
  const d = makeDoc(buf, (tag) => {
    if (tag.trim()) seen.add(tag.trim());
    return { get: () => "" };
  });
  d.render({});
  return [...seen];
}

/** Fills the template and returns the new .docx. */
export function fill(buf: ArrayBuffer, values: Record<string, string>): Blob {
  const d = makeDoc(buf);
  d.render(values);
  return d.getZip().generate({
    type: "blob",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    compression: "DEFLATE",
  }) as Blob;
}

/** docxtemplater errors -> one line for the user. */
export function templateError(e: unknown): string {
  const errs = (e as { properties?: { errors?: { properties?: { explanation?: string } }[] } })?.properties?.errors;
  if (errs?.length) return errs.map((x) => x.properties?.explanation).filter(Boolean).slice(0, 3).join(" · ");
  return e instanceof Error ? e.message : String(e);
}

// ---------- File storage in Firestore ----------

const CHUNK = 900_000; // base64 characters per document (Firestore limit is 1 MiB)

function toBase64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(b64: string) {
  const s = atob(b64);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes.buffer;
}

export async function saveTemplateFile(id: string, buf: ArrayBuffer) {
  const firmId = await requireFirmId();
  const b64 = toBase64(buf);
  const chunks = Math.max(1, Math.ceil(b64.length / CHUNK));
  for (let i = 0; i < chunks; i++)
    await setDoc(doc(db, "templateFiles", `${id}_${i}`), { firmId, templateId: id, data: b64.slice(i * CHUNK, (i + 1) * CHUNK) });
  return chunks;
}

export async function loadTemplateFile(t: Pick<Template, "id" | "chunks">): Promise<ArrayBuffer> {
  const parts = await Promise.all(
    Array.from({ length: t.chunks || 1 }, (_, i) => getDoc(doc(db, "templateFiles", `${t.id}_${i}`))),
  );
  return fromBase64(parts.map((p) => (p.data()?.data as string) ?? "").join(""));
}

export async function deleteTemplateFile(t: Pick<Template, "id" | "chunks">) {
  await Promise.all(
    Array.from({ length: t.chunks || 1 }, (_, i) => deleteDoc(doc(db, "templateFiles", `${t.id}_${i}`)).catch(() => undefined)),
  );
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Safe file name: keeps Georgian and other letters, drops characters Windows refuses. */
export const safeName = (s: string) => s.replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim();
