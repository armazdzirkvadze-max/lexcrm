import { useNewParam } from "@/components/shell";
import { Card, InkButton, PageHeader, PageSearch, StatCard, matchesQuery } from "@/components/ui";
import { useST } from "@/components/use-t";
import { fmtDate, today, viewStatus, type InvoiceView } from "@/lib/invoices";
import type { BillingEntry, Client, Invoice } from "@/lib/types";
import { money } from "@/utilities";
import { useList } from "@refinedev/core";
import { Segmented, Table } from "antd";
import dayjs from "dayjs";
import { AlertCircle, CheckCircle2, Clock, Plus, Receipt, Wallet } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { InvoiceCreateModal } from "./invoice-create";
import { InvoiceStatusChip } from "./invoice-status";

const all = { pagination: { mode: "off" as const } };

export function InvoiceListPage() {
  const f = useST("finance");
  const c = useST("common");
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<"all" | InvoiceView>("all");
  const [q, setQ] = useState("");
  useNewParam(() => setCreating(true));

  const invoices = useList<Invoice>({ resource: "invoices", ...all, sorters: [{ field: "number", order: "desc" }] });
  const clients = useList<Client>({ resource: "clients", ...all });
  const billing = useList<BillingEntry>({ resource: "billing", ...all });

  const clientName = (id: string) => clients.result?.data.find((x) => x.id === id)?.name ?? "";
  const list = invoices.result?.data ?? [];
  const sumOf = (xs: Invoice[]) => xs.reduce((s, i) => s + (i.total || 0), 0);

  const unbilled = (billing.result?.data ?? [])
    .filter((b) => (b.status || "Draft") === "Draft")
    .reduce((s, b) => s + (b.hours || 0) * (b.rate || 0), 0);
  const outstanding = list.filter((i) => i.status === "Sent");
  const overdue = outstanding.filter((i) => viewStatus(i) === "Overdue");
  const year = String(dayjs().year());
  const paidThisYear = list.filter((i) => i.status === "Paid" && (i.paidDate || i.issueDate || "").startsWith(year));

  const rows = list.filter(
    (i) =>
      (filter === "all" || viewStatus(i) === filter) &&
      matchesQuery(q, i.number, clientName(i.clientId), i.notes, ...(i.lines ?? []).map((l) => l.description)),
  );

  return (
    <>
      <PageHeader
        icon={<Receipt size={26} />}
        tone="amber"
        title={f("invoices")}
        subtitle={f("invoiceCount", { count: list.length })}
        extra={
          <InkButton icon={<Plus size={18} />} onClick={() => setCreating(true)}>
            {f("newInvoice")}
          </InkButton>
        }
      />

      <div className="lx-grid cols-4" style={{ marginBottom: 24 }}>
        <StatCard icon={<Clock size={20} />} tone="gray" value={money(unbilled)} label={f("unbilledWork")} />
        <StatCard
          icon={<Wallet size={20} />}
          tone="blue"
          value={money(sumOf(outstanding))}
          label={f("outstanding", { count: outstanding.length })}
          onClick={() => setFilter("Sent")}
        />
        <StatCard
          icon={<AlertCircle size={20} />}
          tone={overdue.length ? "red" : "gray"}
          value={money(sumOf(overdue))}
          label={f("overdueCount", { count: overdue.length })}
          onClick={() => setFilter("Overdue")}
        />
        <StatCard
          icon={<CheckCircle2 size={20} />}
          tone="green"
          value={money(sumOf(paidThisYear))}
          label={f("paidInYear", { year })}
          onClick={() => setFilter("Paid")}
        />
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <Segmented
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          options={[
            { value: "all", label: c("all") },
            { value: "Draft", label: f("status_Draft") },
            { value: "Sent", label: f("status_Sent") },
            { value: "Overdue", label: f("status_Overdue") },
            { value: "Paid", label: f("status_Paid") },
          ]}
        />
        <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <PageSearch value={q} onChange={setQ} />
        </div>
      </div>

      <Card padding={8}>
        <Table
          dataSource={rows}
          rowKey="id"
          loading={invoices.query.isLoading}
          locale={{ emptyText: list.length ? c("nothingHere") : f("noInvoicesYet") }}
          pagination={{ pageSize: 15, hideOnSinglePage: true }}
          scroll={{ x: 760 }}
          onRow={(r) => ({ onClick: () => navigate(`/invoices/${r.id}`), style: { cursor: "pointer" } })}
        >
          <Table.Column<Invoice> title={f("number")} dataIndex="number" render={(v) => <strong>{v}</strong>} />
          <Table.Column<Invoice> title={c("client")} dataIndex="clientId" render={clientName} />
          <Table.Column<Invoice> title={f("issueDate")} dataIndex="issueDate" render={fmtDate} />
          <Table.Column<Invoice>
            title={f("dueDate")}
            dataIndex="dueDate"
            render={(v: string, r) => (
              <span style={viewStatus(r) === "Overdue" ? { color: "var(--lx-red-fg)", fontWeight: 500 } : undefined}>
                {fmtDate(v)}
                {r.status === "Sent" && v && v >= today() && (
                  <span style={{ color: "var(--lx-text-3)", fontSize: 12 }}> · {f("inDays", { count: dayjs(v).diff(dayjs(today()), "day") })}</span>
                )}
              </span>
            )}
          />
          <Table.Column<Invoice> title={c("total")} dataIndex="total" align="right" render={(v) => money(v, 2)} />
          <Table.Column<Invoice> title={c("status")} render={(_, r) => <InvoiceStatusChip invoice={r} />} />
        </Table>
      </Card>

      <InvoiceCreateModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(id) => {
          setCreating(false);
          navigate(`/invoices/${id}`);
        }}
      />
    </>
  );
}
