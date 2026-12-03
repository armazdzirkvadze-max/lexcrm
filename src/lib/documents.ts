import { storage } from "@/lib/firebase";
import { newId } from "@/lib/db";
import { deleteObject, getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import type { CaseDocument } from "./types";

export const MAX_FILE = 10 * 1024 * 1024;

/** Files without a matter go under "general" next to the matter folders. */
const folder = (firmId: string, caseId: string) => `firms/${firmId}/cases/${caseId || "general"}`;

/** Uploads one file to Storage and returns the fields for a `documents` record. */
export function uploadFile(
  file: File,
  opts: { firmId: string; caseId: string; tag: string; uploadedBy: string },
  onProgress?: (percent: number) => void,
): Promise<Omit<CaseDocument, "id" | "firmId">> {
  const storagePath = `${folder(opts.firmId, opts.caseId)}/${newId()}_${file.name}`;
  const task = uploadBytesResumable(ref(storage, storagePath), file, { contentType: file.type || undefined });
  return new Promise((resolve, reject) => {
    task.on(
      "state_changed",
      (s) => onProgress?.(Math.round((s.bytesTransferred / Math.max(1, s.totalBytes)) * 100)),
      reject,
      async () => {
        const downloadURL = await getDownloadURL(task.snapshot.ref);
        resolve({
          caseId: opts.caseId,
          name: file.name,
          size: file.size,
          type: file.type,
          tag: opts.tag,
          storagePath,
          downloadURL,
          uploadedBy: opts.uploadedBy,
          uploadedAt: new Date().toISOString(),
        });
      },
    );
  });
}

export const removeFile = (d: Pick<CaseDocument, "storagePath">) =>
  d.storagePath ? deleteObject(ref(storage, d.storagePath)).catch(() => undefined) : Promise.resolve();

export type FileKind = "pdf" | "word" | "excel" | "image" | "other";

export function fileKind(d: Pick<CaseDocument, "name" | "type">): FileKind {
  const n = d.name.toLowerCase();
  const t = d.type || "";
  if (t === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (t.startsWith("image/")) return "image";
  if (/\.(docx?|odt|rtf)$/.test(n) || t.includes("word")) return "word";
  if (/\.(xlsx?|ods|csv)$/.test(n) || t.includes("sheet") || t.includes("excel")) return "excel";
  return "other";
}

/** PDFs and images can be shown inside the app. */
export const canPreview = (d: Pick<CaseDocument, "name" | "type">) => ["pdf", "image"].includes(fileKind(d));
