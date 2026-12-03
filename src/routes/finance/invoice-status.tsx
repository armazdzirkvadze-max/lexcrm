import { Chip, type Tone } from "@/components/ui";
import { useST } from "@/components/use-t";
import { viewStatus, type InvoiceView } from "@/lib/invoices";
import type { Invoice } from "@/lib/types";

const TONES: Record<InvoiceView, Tone> = {
  Draft: "gray",
  Sent: "blue",
  Overdue: "red",
  Paid: "green",
};

export function InvoiceStatusChip({ invoice }: { invoice: Pick<Invoice, "status" | "dueDate"> }) {
  const f = useST("finance");
  const v = viewStatus(invoice);
  return <Chip tone={TONES[v]}>{f(`status_${v}`)}</Chip>;
}
