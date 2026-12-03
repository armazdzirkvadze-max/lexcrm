import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { db } from "./firebase";

export type FirmCollection = "clients" | "cases" | "tasks" | "billing" | "events";

export const newId = () => Math.random().toString(36).slice(2, 10);
export const newInviteCode = () =>
  Math.random().toString(36).slice(2, 8).toUpperCase();

type WithId = { id: string };

/** Live list of a firm's documents in one collection. */
export function subscribeFirmCollection<T extends WithId>(
  name: FirmCollection,
  firmId: string,
  onData: (items: T[]) => void,
  onError: (e: unknown) => void,
) {
  const q = query(collection(db, name), where("firmId", "==", firmId));
  return onSnapshot(
    q,
    (snap) =>
      onData(snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }))),
    onError,
  );
}

export async function addItem<T extends WithId>(
  name: FirmCollection,
  firmId: string,
  item: Omit<T, "id">,
) {
  const id = newId();
  await setDoc(doc(db, name, id), { ...item, id, firmId });
  return id;
}

export async function updateItem<T extends WithId>(
  name: FirmCollection,
  firmId: string,
  item: T,
) {
  await setDoc(doc(db, name, item.id), { ...item, firmId });
}

export async function removeItem(name: FirmCollection, id: string) {
  await deleteDoc(doc(db, name, id));
}
