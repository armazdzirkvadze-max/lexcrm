import { db } from "@/lib/firebase";
import type { Firm, FirmProfile } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { useGetIdentity } from "@refinedev/core";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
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
};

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

  return {
    firm,
    loading,
    isAdmin: me?.role === "Admin",
    profile: fullProfile(firm?.profile),
    saveProfile: (p: FirmProfile) => updateDoc(doc(db, "firms", firm!.id), { profile: p }),
  };
}
