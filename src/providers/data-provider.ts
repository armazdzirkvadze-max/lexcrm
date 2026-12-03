import { db } from "@/lib/firebase";
import { newId } from "@/lib/db";
import type {
  BaseRecord,
  CrudFilter,
  LogicalFilter,
  CrudSort,
  DataProvider,
  LiveProvider,
} from "@refinedev/core";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from "firebase/firestore";
import { requireFirmId } from "@/providers/session";

// Every LexCRM collection holds documents for many firms, each tagged with
// `firmId`. Lists are small, so filtering, sorting and paging happen here
// after one firm-scoped query.

async function firmDocs(resource: string) {
  const firmId = await requireFirmId();
  const snap = await getDocs(
    query(collection(db, resource), where("firmId", "==", firmId)),
  );
  return snap.docs.map((d) => ({ ...d.data(), id: d.id }) as BaseRecord);
}

const text = (v: unknown) => String(v ?? "").toLowerCase();

function matches(item: BaseRecord, filter: CrudFilter): boolean {
  if (filter.operator === "or")
    return filter.value.some((f) => matches(item, f));
  if (filter.operator === "and")
    return filter.value.every((f) => matches(item, f));
  const { field, operator, value } = filter as LogicalFilter;
  if (value === undefined || value === null || value === "") return true;
  if (Array.isArray(value) && value.length === 0) return true;
  const v = item[field];
  switch (operator) {
    case "eq":
      return v === value;
    case "ne":
      return v !== value;
    case "in":
      return (value as unknown[]).includes(v);
    case "nin":
      return !(value as unknown[]).includes(v);
    case "contains":
      // "q" searches every text field of the record.
      if (field === "q")
        return Object.values(item).some((x) => text(x).includes(text(value)));
      return text(v).includes(text(value));
    case "gte":
      return String(v ?? "") >= String(value);
    case "lte":
      return String(v ?? "") <= String(value);
    case "gt":
      return String(v ?? "") > String(value);
    case "lt":
      return String(v ?? "") < String(value);
    default:
      return true;
  }
}

function sortBy(items: BaseRecord[], sorters: CrudSort[] = []) {
  if (!sorters.length) return items;
  return [...items].sort((a, b) => {
    for (const { field, order } of sorters) {
      const x = a[field];
      const y = b[field];
      const cmp =
        typeof x === "number" && typeof y === "number"
          ? x - y
          : String(x ?? "").localeCompare(String(y ?? ""));
      if (cmp) return order === "asc" ? cmp : -cmp;
    }
    return 0;
  });
}

/** Firestore rejects `undefined`; a cleared form field is stored as "". */
const clean = (v: unknown) =>
  Object.fromEntries(
    Object.entries((v ?? {}) as object).map(([k, x]) => [k, x === undefined ? "" : x]),
  );

export const dataProvider: DataProvider = {
  getApiUrl: () => "",

  getList: async ({ resource, pagination, filters = [], sorters = [] }) => {
    const all = sortBy(
      (await firmDocs(resource)).filter((i) => filters.every((f) => matches(i, f))),
      sorters,
    );
    const { currentPage = 1, pageSize = 10, mode = "server" } = pagination ?? {};
    const data =
      mode === "server"
        ? all.slice((currentPage - 1) * pageSize, currentPage * pageSize)
        : all;
    return { data: data as never, total: all.length };
  },

  getOne: async ({ resource, id }) => {
    const snap = await getDoc(doc(db, resource, String(id)));
    if (!snap.exists())
      throw { message: "Not found", statusCode: 404 };
    return { data: { ...snap.data(), id: snap.id } as never };
  },

  getMany: async ({ resource, ids }) => {
    const wanted = new Set(ids.map(String));
    const all = await firmDocs(resource);
    return { data: all.filter((i) => wanted.has(String(i.id))) as never };
  },

  create: async ({ resource, variables }) => {
    const firmId = await requireFirmId();
    const id = newId();
    const record = { ...clean(variables), id, firmId };
    await setDoc(doc(db, resource, id), record);
    return { data: record as never };
  },

  update: async ({ resource, id, variables }) => {
    const firmId = await requireFirmId();
    const ref = doc(db, resource, String(id));
    await setDoc(ref, { ...clean(variables), firmId }, { merge: true });
    const snap = await getDoc(ref);
    return { data: { ...snap.data(), id: snap.id } as never };
  },

  deleteOne: async ({ resource, id }) => {
    await deleteDoc(doc(db, resource, String(id)));
    return { data: { id } as never };
  },
};

// Firestore pushes changes from teammates; Refine refreshes the open lists.
export const liveProvider: LiveProvider = {
  subscribe: ({ channel, callback }) => {
    const resource = channel.replace(/^resources\//, "");
    let unsub: (() => void) | undefined;
    let cancelled = false;
    let first = true;
    requireFirmId()
      .then((firmId) => {
        if (cancelled) return;
        unsub = onSnapshot(
          query(collection(db, resource), where("firmId", "==", firmId)),
          () => {
            if (first) {
              first = false;
              return;
            }
            callback({ channel, type: "*", payload: {}, date: new Date() });
          },
          () => undefined,
        );
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      unsub?.();
    };
  },
  unsubscribe: (stop: () => void) => stop(),
};
