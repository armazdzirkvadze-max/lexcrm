import { AreaChart } from "@/components/area-chart";
import { Card, PageHeader, StatCard } from "@/components/ui";
import { useST } from "@/components/use-t";
import { catKey, inPeriod, lastMonths, monthFigures, sum } from "@/lib/finance";
import { entryAmount } from "@/lib/invoices";
import type { BillingEntry, Case, Client, Invoice, LedgerEntry } from "@/lib/types";
import { money } from "@/utilities";
import { useList } from "@refinedev/core";
import { Button, DatePicker, Table } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { ArrowDownCircle, ArrowUpCircle, BarChart3, ChevronLeft, ChevronRight, Clock, FileText, Printer } from "lucide-react";
import { useState } from "react";

const all = { pagination: { mode: "off" as const } };

interface ClientRow {
  id: string;
  name: string;
  hours: number;
  work: number;
  invoiced: number;
  collected: number;
}

export function MonthlyReportPage() {
  const f = useST("finance");
  const c = useST("common");
  const [date, setDate] = useState<Dayjs>(dayjs());
  const month = date.format("YYYY-MM");

  const billing = useList<BillingEntry>({ resource: "billing", ...all });
  const invoices = useList<Invoice>({ resource: "invoices", ...all });
  const ledger = useList<LedgerEntry>({ resource: "ledger", ...all });
  const clients = useList<Client>({ resource: "clients", ...all });
  const cases = useList<Case>({ resource: "cases", ...all });

  const data = {
    billing: billing.result?.data ?? [],
    invoices: invoices.result?.data ?? [],
    ledger: ledger.result?.data ?? [],
  };
  const m = monthFigures(month, data);
  const C = cases.result?.data ?? [];
  const clientOfCase = (id: string) => C.find((x) => x.id === id)?.clientId ?? "";
  const clientName = (id: string) => clients.result?.data.find((x) => x.id === id)?.name ?? "";

  // Per client: work logged, invoiced and collected this month.
  const byClient = new Map<string, ClientRow>();
  const row = (id: string) => {
    if (!byClient.has(id)) byClient.set(id, { id, name: clientName(id) || f("noClient"), hours: 0, work: 0, invoiced: 0, collected: 0 });
    return byClient.get(id)!;
  };
  for (const b of m.work) {
    const r = row(clientOfCase(b.caseId));
    r.hours += b.hours || 0;
    r.work += entryAmount(b);
  }
  for (const i of m.issued) row(i.clientId).invoiced += i.total || 0;
  for (const r of m.income) row(r.clientId).collected += r.amount;
  const clientRows = [...byClient.values()].sort((a, b) => b.collected + b.work - (a.collected + a.work));

  // Expenses by category.
  const byCat = new Map<string, number>();
  for (const e of m.expenses) byCat.set(e.category, (byCat.get(e.category) ?? 0) + e.amount);
  const cats = [...byCat.entries()].sort((a, b) => b[1] - a[1]);

  const series = lastMonths(month, 12).map((mm) => ({
    label: dayjs(mm + "-01").format("MM.YY"),
    value: monthFigures(mm, data).collected,
  }));

  const newClients = (clients.result?.data ?? []).filter((x) => inPeriod(x.createdAt, month)).length;
  const newMatters = C.filter((x) => inPeriod(x.openDate, month)).length;
  const loading = [billing, invoices, ledger].some((x) => x.query.isLoading);

  return (
    <>
      <PageHeader
        icon={<BarChart3 size={26} />}
        tone="blue"
        title={f("monthlyTitle")}
        subtitle={f("monthlySubtitle", { month: date.format("MM.YYYY") })}
        extra={
          <div className="lx-no-print" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
            <Button icon={<ChevronLeft size={16} />} aria-label={f("prevMonth")} onClick={() => setDate(date.subtract(1, "month"))} />
            <DatePicker picker="month" value={date} format="MM.YYYY" allowClear={false} onChange={(d) => d && setDate(d)} />
            <Button icon={<ChevronRight size={16} />} aria-label={f("nextMonth")} onClick={() => setDate(date.add(1, "month"))} />
            <Button icon={<Printer size={16} />} onClick={() => window.print()}>
              {f("print")}
            </Button>
          </div>
        }
      />

      <div className="lx-grid cols-4" style={{ marginBottom: 20 }}>
        <StatCard icon={<Clock size={20} />} tone="gray" value={money(m.workValue)} label={f("workLogged", { hours: Math.round(m.hours * 100) / 100 })} />
        <StatCard icon={<FileText size={20} />} tone="blue" value={money(m.invoiced)} label={f("invoicedCount", { count: m.issued.length })} />
        <StatCard icon={<ArrowDownCircle size={20} />} tone="green" value={money(m.collected)} label={f("collected")} />
        <StatCard icon={<ArrowUpCircle size={20} />} tone="red" value={money(m.spent)} label={f("expenses")} />
      </div>

      <Card style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "baseline" }}>
          <div>
            <div style={{ color: "var(--lx-text-2)" }}>{f("netResult")}</div>
            <div className="lx-serif" style={{ fontSize: 36, color: m.net < 0 ? "var(--lx-red-fg)" : "var(--lx-ink)" }}>
              {money(m.net, 2)}
            </div>
          </div>
          <div style={{ color: "var(--lx-text-2)" }}>
            {f("newClientsMatters", { clients: newClients, matters: newMatters })}
          </div>
        </div>
      </Card>

      <div className="lx-grid cols-2" style={{ marginBottom: 20 }}>
        <Card title={f("collected12")}>
          <AreaChart data={series} color="#2f8052" height={240} format={(n) => money(n)} />
        </Card>
        <Card title={f("expensesByCategory")}>
          {cats.length === 0 ? (
            <div style={{ color: "var(--lx-text-3)" }}>{f("noExpensesMonth")}</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {cats.map(([cat, amt]) => (
                <div key={cat}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span>{f(catKey(cat))}</span>
                    <span style={{ fontWeight: 500 }}>{money(amt, 2)}</span>
                  </div>
                  <div style={{ height: 6, borderRadius: 3, background: "var(--lx-surface-2)" }}>
                    <div style={{ height: 6, borderRadius: 3, width: `${(amt / m.spent) * 100}%`, background: "var(--lx-red-fg)", opacity: 0.6 }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title={f("byClient")} padding={8}>
        <Table
          dataSource={clientRows}
          rowKey="id"
          loading={loading}
          pagination={false}
          size="middle"
          scroll={{ x: 640 }}
          locale={{ emptyText: f("nothingThisMonth") }}
          summary={() =>
            clientRows.length > 1 ? (
              <Table.Summary.Row style={{ fontWeight: 600 }}>
                <Table.Summary.Cell index={0}>{c("total")}</Table.Summary.Cell>
                <Table.Summary.Cell index={1} align="right">{Math.round(sum(clientRows, (r) => r.hours) * 100) / 100}</Table.Summary.Cell>
                <Table.Summary.Cell index={2} align="right">{money(m.workValue, 2)}</Table.Summary.Cell>
                <Table.Summary.Cell index={3} align="right">{money(m.invoiced, 2)}</Table.Summary.Cell>
                <Table.Summary.Cell index={4} align="right">{money(m.collected, 2)}</Table.Summary.Cell>
              </Table.Summary.Row>
            ) : null
          }
        >
          <Table.Column<ClientRow> title={c("client")} dataIndex="name" />
          <Table.Column<ClientRow> title={f("hours")} align="right" render={(_, r) => (r.hours ? Math.round(r.hours * 100) / 100 : "")} />
          <Table.Column<ClientRow> title={f("workValue")} align="right" render={(_, r) => (r.work ? money(r.work, 2) : "")} />
          <Table.Column<ClientRow> title={f("invoiced")} align="right" render={(_, r) => (r.invoiced ? money(r.invoiced, 2) : "")} />
          <Table.Column<ClientRow> title={f("collected")} align="right" render={(_, r) => (r.collected ? money(r.collected, 2) : "")} />
        </Table>
      </Card>
    </>
  );
}
