import { useST } from "@/components/use-t";
import { today } from "@/lib/invoices";
import type { BillingStatus, Invoice } from "@/lib/types";
import { dataProvider } from "@/providers/data-provider";
import { useInvalidate } from "@refinedev/core";
import { App } from "antd";

/**
 * Invoice actions that also keep the billing lines in step:
 * created -> lines "Invoiced", paid -> "Paid", deleted -> back to "Draft".
 */
export function useInvoiceActions() {
  const f = useST("finance");
  const { message } = App.useApp();
  const invalidate = useInvalidate();

  const refresh = () =>
    Promise.all(
      ["invoices", "billing"].map((resource) =>
        invalidate({ resource, invalidates: ["list", "many", "detail"] }),
      ),
    );

  const setEntries = (inv: Pick<Invoice, "lines">, status: BillingStatus) =>
    Promise.all(
      inv.lines
        .filter((l) => l.entryId)
        .map((l) => dataProvider.update({ resource: "billing", id: l.entryId, variables: { status } })),
    );

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try {
      await fn();
      await refresh();
      message.success(ok);
      return true;
    } catch (e) {
      console.error(e);
      message.error(f("saveFailed"));
      return false;
    }
  };

  return {
    create: async (inv: Omit<Invoice, "id">) => {
      let id = "";
      const ok = await run(async () => {
        const { data } = await dataProvider.create<Invoice>({ resource: "invoices", variables: inv });
        id = String(data.id);
        await setEntries(inv, "Invoiced");
      }, f("invoiceCreated"));
      return ok ? id : "";
    },

    markSent: (inv: Invoice) =>
      run(() => dataProvider.update({ resource: "invoices", id: inv.id, variables: { status: "Sent" } }), f("markedSent")),

    markPaid: (inv: Invoice) =>
      run(async () => {
        await dataProvider.update({ resource: "invoices", id: inv.id, variables: { status: "Paid", paidDate: today() } });
        await setEntries(inv, "Paid");
      }, f("markedPaid")),

    /** Undo "paid": back to Sent, lines back to Invoiced. */
    markUnpaid: (inv: Invoice) =>
      run(async () => {
        await dataProvider.update({ resource: "invoices", id: inv.id, variables: { status: "Sent", paidDate: "" } });
        await setEntries(inv, "Invoiced");
      }, f("markedUnpaid")),

    remove: (inv: Invoice) =>
      run(async () => {
        await setEntries(inv, "Draft");
        await dataProvider.deleteOne({ resource: "invoices", id: inv.id });
      }, f("invoiceDeleted")),
  };
}
