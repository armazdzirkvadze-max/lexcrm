import i18n from "@/i18n/config";
import { auth } from "@/lib/firebase";
import type { AuthProvider } from "@refinedev/core";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { authReady, clearSession, loadFirm, loadProfile } from "@/providers/session";

const t = (key: string) => i18n.t(`app.${key}`);

/** Firebase error codes -> the existing LexCRM messages. */
function authError(e: unknown) {
  const code = (e as { code?: string })?.code ?? "";
  const key =
    {
      "auth/user-not-found": "noAccountFound",
      "auth/wrong-password": "incorrectPassword",
      "auth/email-already-in-use": "emailInUse",
      "auth/invalid-email": "invalidEmail",
      "auth/invalid-credential": "invalidCredential",
      "auth/weak-password": "passwordMinLength",
    }[code] ?? "";
  return {
    name: "LexCRM",
    message: key ? t(key) : e instanceof Error ? e.message : String(e),
  };
}

type Credentials = { email: string; password: string };

export interface Identity {
  id: string;
  email: string;
  name: string;
  role: "Admin" | "Member";
  firmId: string;
  firmName: string;
}

export const authProvider: AuthProvider = {
  login: async ({ email, password }: Credentials) => {
    try {
      await signInWithEmailAndPassword(auth, email, password);
      const profile = await loadProfile(true);
      return { success: true, redirectTo: profile?.firmId ? "/" : "/setup" };
    } catch (e) {
      return { success: false, error: authError(e) };
    }
  },

  register: async ({ email, password }: Credentials) => {
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      clearSession();
      return { success: true, redirectTo: "/setup" };
    } catch (e) {
      return { success: false, error: authError(e) };
    }
  },

  forgotPassword: async ({ email }: { email: string }) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return {
        success: true,
        successNotification: { message: t("resetLinkSent") },
      };
    } catch (e) {
      const err = authError(e);
      if ((e as { code?: string })?.code === "auth/user-not-found")
        err.message = t("noAccountWithEmail");
      return { success: false, error: err };
    }
  },

  logout: async () => {
    await signOut(auth);
    clearSession();
    return { success: true, redirectTo: "/login" };
  },

  check: async () => {
    const user = await authReady();
    if (!user) return { authenticated: false, redirectTo: "/login", logout: true };
    const profile = await loadProfile();
    if (!profile?.firmId) return { authenticated: false, redirectTo: "/setup" };
    return { authenticated: true };
  },

  getPermissions: async () => (await loadProfile())?.role ?? null,

  getIdentity: async (): Promise<Identity | null> => {
    const user = await authReady();
    const profile = await loadProfile();
    if (!user || !profile) return null;
    const firm = await loadFirm().catch(() => null);
    return {
      id: user.uid,
      email: user.email ?? "",
      name: user.displayName || user.email || "",
      role: profile.role,
      firmId: profile.firmId,
      firmName: firm?.name ?? "",
    };
  },

  onError: async (error) => {
    console.error(error);
    return {};
  },
};
