import { db, storage } from "@/lib/firebase";
import { newId } from "@/lib/db";
import type { Firm, FirmProfile } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { useGetIdentity } from "@refinedev/core";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useEffect, useState } from "react";

export const EMPTY_PROFILE: FirmProfile = {
  legalName: "",
  legalNameEn: "",
  idCode: "",
  address: "",
  addressEn: "",
  phone: "",
  email: "",
  website: "",
  bankName: "",
  iban: "",
  swift: "",
  termDays: 14,
  vatRate: 18,
  footer: "",
  logoUrl: "",
  logoPath: "",
};

export const LOGO_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
export const LOGO_MAX_BYTES = 2 * 1024 * 1024;

/** Saved profile merged over the defaults. */
export const fullProfile = (p?: Partial<FirmProfile>): FirmProfile => ({ ...EMPTY_PROFILE, ...(p ?? {}) });

/** Enough filled in to issue an invoice. */
export const profileReady = (p?: Partial<FirmProfile>) => !!(p?.legalName && p?.idCode && p?.iban);

/** The signed-in user's firm, kept live. */
export function useFirm() {
  const { data: me } = useGetIdentity<Identity>();
  const [firm, setFirm] = useState<Firm | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!me?.firmId) return;
    return onSnapshot(
      doc(db, "firms", me.firmId),
      (snap) => {
        setFirm(snap.exists() ? ({ ...(snap.data() as Firm), id: snap.id }) : null);
        setLoading(false);
      },
      () => setLoading(false),
    );
  }, [me?.firmId]);

  /** Writes only the given fields, so the form and the logo never overwrite each other. */
  const saveProfile = (p: Partial<FirmProfile>) =>
    updateDoc(
      doc(db, "firms", firm!.id),
      Object.fromEntries(Object.entries(p).map(([k, v]) => [`profile.${k}`, v ?? ""])),
    );

  return {
    firm,
    loading,
    isAdmin: me?.role === "Admin",
    profile: fullProfile(firm?.profile),
    saveProfile,
    /**
     * Uploads a new logo. Old logo files are kept in storage on purpose:
     * invoices already issued still point at them.
     */
    uploadLogo: async (file: File) => {
      const ext = (file.name.split(".").pop() || "png").toLowerCase();
      const logoPath = `firms/${firm!.id}/branding/logo_${newId()}.${ext}`;
      const r = ref(storage, logoPath);
      await uploadBytes(r, file, { contentType: file.type });
      const logoUrl = await getDownloadURL(r);
      await saveProfile({ logoUrl, logoPath });
    },
    removeLogo: () => saveProfile({ logoUrl: "", logoPath: "" }),
  };
}
