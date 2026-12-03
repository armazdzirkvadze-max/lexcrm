import { auth, db } from "@/lib/firebase";
import type { Firm, Profile } from "@/lib/types";
import { onAuthStateChanged, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";

// Firebase restores the signed-in user asynchronously. Everything that needs
// the user (auth checks, data calls) awaits `authReady()` first.
let currentUser: User | null = null;
let resolveReady: (u: User | null) => void;
const ready = new Promise<User | null>((res) => (resolveReady = res));

onAuthStateChanged(auth, (u) => {
  currentUser = u;
  if (u?.uid !== cachedProfile?.uid) cachedProfile = null;
  resolveReady(u);
});

export async function authReady(): Promise<User | null> {
  await ready;
  return currentUser;
}

let cachedProfile: Profile | null = null;

/** The signed-in user's profile (holds firmId and role). */
export async function loadProfile(fresh = false): Promise<Profile | null> {
  const user = await authReady();
  if (!user) return null;
  if (cachedProfile && !fresh) return cachedProfile;
  const snap = await getDoc(doc(db, "userProfiles", user.uid));
  cachedProfile = snap.exists() ? (snap.data() as Profile) : null;
  return cachedProfile;
}

export function clearSession() {
  cachedProfile = null;
}

export async function requireFirmId(): Promise<string> {
  const profile = await loadProfile();
  if (!profile?.firmId) throw new Error("Not part of a firm");
  return profile.firmId;
}

export async function loadFirm(): Promise<Firm | null> {
  const profile = await loadProfile();
  if (!profile?.firmId) return null;
  const snap = await getDoc(doc(db, "firms", profile.firmId));
  return snap.exists() ? (snap.data() as Firm) : null;
}
