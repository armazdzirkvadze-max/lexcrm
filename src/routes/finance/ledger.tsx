import { Card, Chip, PageHeader, PageSearch, StatCard, matchesQuery } from "@/components/ui";
import { useST } from "@/components/use-t";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  catKey,
  downloadFile,
  inPeriod,
  ledgerRows,
  sum,
  toCsv,
  type LedgerRow,
} from "@/lib/finance";
import { fmtDate, today } from "@/lib/invoices";
import type { Client, Invoice, LedgerEntry, LedgerType } from "@/lib/types";
import { dateField, money } from "@/utilities";
import { useCreate, useDelete, useList, useUpdate } from "@refinedev/core";
import { Button, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Segmented, Select, Space, Table } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { ArrowDownCircle, ArrowUpCircle, Download, Minus, Plus, Scale, Trash2, Wallet } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const all = { pagination: { mode: "off" as const } };

type PeriodMode = "month" | "year" | "all";

export function LedgerPage() {
  const f = useST("finance");
  const c = useST("common");
  const [mode, setMode] = useState<PeriodMode>("month");
  const [date, setDate] = useState<Dayjs>(dayjs());
  const [type, setType] = useState<"all" | LedgerType>("all");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Partial<LedgerEntry> | null>(null);

  const ledger = useList<LedgerEntry>({ resource: "ledger", ...all });
  const invoices = useList<Invoice>({ resource: "invoices", ...all });
  const clients = useList<Client>({ resource: "clients", ...all });
  const { mutate: remove } = useDelete();

  const clientName = (id: string) => clients.result?.data.find((x) => x.id === id)?.name ?? "";
  const period = mode === "month" ? date.format("YYYY-MM") : mode === "year" ? date.format("YYYY") : "";
  const periodLabel = mode === "month" ? date.format("MM.YYYY") : mode === "year" ? date.format("YYYY") : f("allTime");

  const inRange = ledgerRows(ledger.result?.data ?? [], invoices.result?.data ?? []).filter(
    (r) => !period || inPeriod(r.date, period),
  );
  const income = sum(inRange.filter((r) => r.type === "Income"), (r) => r.amount);
  const expenses = sum(inRange.filter((r) => r.type === "Expense"), (r) => r.amount);
  const rows = inRange.filter(
    (r) =>
      (type === "all" || r.type === type) &&
      matchesQuery(q, r.description, f(catKey(r.category)), clientName(r.clientId)),
  );

  const exportCsv = () => {
    const header = [c("date"), f("type"), f("category"), c("description"), c("client"), `${c("amount")} (USD)`];
    const body = rows.map((r) => [
      fmtDate(r.date),
      f(`type_${r.type}`),
      f(catKey(r.category)),
      r.description,
      clientName(r.clientId),
      (r.type === "Expense" ? -r.amount : r.amount).toFixed(2),
    ]);
    downloadFile(`income-expenses-${period || "all"}.csv`, toCsv([header, ...body]));
  };

  return (
    <>
      <PageHeader
        icon={<Scale size={26} />}
        tone="violet"
        title={f("ledgerTitle")}
        subtitle={f("ledgerSubtitle")}
        extra={
          <Space wrap>
            <Button size="large" icon={<Minus size={16} />} onClick={() => setEditing({ type: "Expense", date: today(), category: EXPENSE_CATEGORIES[0] })}>
              {f("addExpense")}
            </Button>
            <Button size="large" type="primary" icon={<Plus size={16} />} onClick={() => setEditing({ type: "Income", date: today(), category: INCOME_CATEGORIES[0] })}>
              {f("addIncome")}
            </Button>
          </Space>
        }
      />

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 20 }}>
        <Segmented
          value={mode}
          onChange={(v) => setMode(v as PeriodMode)}
          options={[
            { value: "month", label: f("periodMonth") },
            { value: "year", label: f("periodYear") },
            { value: "all", label: f("allTime") },
          ]}
        />
        {mode !== "all" && (
          <DatePicker
            picker={mode}
            value={date}
            allowClear={false}
            format={mode === "month" ? "MM.YYYY" : "YYYY"}
            onChange={(d) => d && setDate(d)}
          />
        )}
      </div>

      <div className="lx-grid cols-3" style={{ marginBottom: 24 }}>
        <StatCard icon={<ArrowDownCircle size={20} />} tone="green" value={money(income)} label={f("incomeIn", { period: periodLabel })} onClick={() => setType("Income")} />
        <StatCard icon={<ArrowUpCircle size={20} />} tone="red" value={money(expenses)} label={f("expensesIn", { period: periodLabel })} onClick={() => setType("Expense")} />
        <StatCard
          icon={<Wallet size={20} />}
          tone={income - expenses >= 0 ? "plum" : "red"}
          value={money(income - expenses)}
          label={f("netIn", { period: periodLabel })}
          onClick={() => setType("all")}
        />
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <Segmented
          value={type}
          onChange={(v) => setType(v as typeof type)}
          options={[
            { value: "all", label: c("all") },
            { value: "Income", label: f("type_Income") },
            { value: "Expense", label: f("type_Expense") },
          ]}
        />
        <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <PageSearch value={q} onChange={setQ} />
        </div>
        <Button icon={<Download size={16} />} onClick={exportCsv} disabled={!rows.length} style={{ marginLeft: "auto" }}>
          {f("exportCsv")}
        </Button>
      </div>

      <Card padding={8}>
        <Table
          dataSource={rows}
          rowKey="key"
          loading={ledger.query.isLoading || invoices.query.isLoading}
          locale={{ emptyText: f("ledgerEmpty") }}
          pagination={{ pageSize: 25, hideOnSinglePage: true }}
          scroll={{ x: 820 }}
          onRow={(r) => ({
            onClick: () => r.entry && setEditing(r.entry),
            style: r.entry ? { cursor: "pointer" } : undefined,
          })}
        >
          <Table.Column<LedgerRow> title={c("date")} dataIndex="date" width={110} render={fmtDate} />
          <Table.Column<LedgerRow>
            title={f("category")}
            render={(_, r) => <Chip tone={r.type === "Income" ? "green" : "red"}>{f(catKey(r.category))}</Chip>}
          />
          <Table.Column<LedgerRow>
            title={c("description")}
            render={(_, r) =>
              r.invoice ? (
                <span onClick={(e) => e.stopPropagation()}>
                  {f("invoicePaid")} <Link to={`/invoices/${r.invoice.id}`}>{r.invoice.number}</Link>
                </span>
              ) : (
                r.description
              )
            }
          />
          <Table.Column<LedgerRow> title={c("client")} render={(_, r) => clientName(r.clientId)} />
          <Table.Column<LedgerRow>
            title={c("amount")}
            align="right"
            render={(_, r) => (
              <span style={{ fontWeight: 500, color: r.type === "Income" ? "var(--lx-green-fg)" : "var(--lx-red-fg)", whiteSpace: "nowrap" }}>
                {r.type === "Income" ? "+" : "−"} {money(r.amount, 2)}
              </span>
            )}
          />
          <Table.Column<LedgerRow>
            width={48}
            render={(_, r) =>
              r.entry && (
                <span onClick={(e) => e.stopPropagation()}>
                  <Popconfirm
                    title={c("confirmDelete")}
                    okText={c("delete")}
                    cancelText={c("cancel")}
                    okButtonProps={{ danger: true }}
                    onConfirm={() =>
                      remove({ resource: "ledger", id: r.entry!.id, successNotification: { message: f("entryDeleted"), type: "success" } })
                    }
                  >
                    <Button size="small" type="text" danger icon={<Trash2 size={15} />} aria-label={c("delete")} />
                  </Popconfirm>
                </span>
              )
            }
          />
        </Table>
      </Card>

      <LedgerModal entry={editing} clients={clients.result?.data ?? []} onClose={() => setEditing(null)} />
    </>
  );
}

function LedgerModal({
  entry,
  clients,
  onClose,
}: {
  entry: Partial<LedgerEntry> | null;
  clients: Client[];
  onClose: () => void;
}) {
  const f = useST("finance");
  const c = useST("common");
  const [form] = Form.useForm<LedgerEntry>();
  const { mutateAsync: create, mutation: creating } = useCreate();
  const { mutateAsync: update, mutation: updating } = useUpdate();
  const type = (Form.useWatch("type", form) ?? entry?.type ?? "Expense") as LedgerType;
  const categories = type === "Income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const save = async () => {
    const v = await form.validateFields();
    const values = {
      date: v.date,
      type: v.type,
      category: v.category,
      description: (v.description ?? "").trim(),
      amount: v.amount ?? 0,
      clientId: v.clientId ?? "",
    };
    if (entry?.id) {
      await update({ resource: "ledger", id: entry.id, values, successNotification: { message: f("entrySaved"), type: "success" } });
    } else {
      await create({ resource: "ledger", values, successNotification: { message: f("entrySaved"), type: "success" } });
    }
    onClose();
  };

  return (
    <Modal
      open={!!entry}
      title={entry?.id ? f("editEntry") : type === "Income" ? f("addIncome") : f("addExpense")}
      onCancel={onClose}
      onOk={save}
      okText={c("save")}
      cancelText={c("cancel")}
      confirmLoading={creating.isPending || updating.isPending}
      destroyOnHidden
      afterOpenChange={(open) => open && entry && form.setFieldsValue(entry)}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item name="type" label={f("type")}>
          <Segmented
            block
            options={[
              { value: "Expense", label: f("type_Expense") },
              { value: "Income", label: f("type_Income") },
            ]}
            onChange={(v) =>
              form.setFieldValue("category", (v === "Income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0])
            }
          />
        </Form.Item>
        <div style={{ display: "flex", gap: 12 }}>
          <Form.Item label={c("date")} name="date" {...dateField} rules={[{ required: true }]} style={{ flex: 1 }}>
            <DatePicker format="DD.MM.YYYY" style={{ width: "100%" }} allowClear={false} />
          </Form.Item>
          <Form.Item
            label={c("amount")}
            name="amount"
            rules={[{ required: true, message: f("amountRequired") }]}
            style={{ flex: 1 }}
          >
            <InputNumber min={0.01} step={10} prefix="$" style={{ width: "100%" }} />
          </Form.Item>
        </div>
        <Form.Item label={f("category")} name="category" rules={[{ required: true }]}>
          <Select options={categories.map((x) => ({ value: x, label: f(catKey(x)) }))} />
        </Form.Item>
        <Form.Item label={c("description")} name="description">
          <Input placeholder={type === "Income" ? f("incomePlaceholder") : f("expensePlaceholder")} />
        </Form.Item>
        <Form.Item label={`${c("client")} (${f("optional")})`} name="clientId">
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            options={clients.map((x) => ({ value: x.id, label: x.name }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
