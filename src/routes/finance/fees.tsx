import { CustomAvatar } from "@/components/custom-avatar";
import { Card, Chip, PageHeader, PageSearch, StatCard, matchesQuery, type Tone } from "@/components/ui";
import { useST } from "@/components/use-t";
import { FEE_TYPES, feeLabel, sum } from "@/lib/finance";
import { entryAmount, fmtDate } from "@/lib/invoices";
import type { BillingEntry, Case, Client, FeeType, Invoice } from "@/lib/types";
import { money } from "@/utilities";
import { useList, useUpdate } from "@refinedev/core";
import { Button, Form, Input, InputNumber, Modal, Segmented, Select, Space, Table, Tooltip } from "antd";
import { CalendarClock, Clock, Pencil, Receipt, Users, Wallet } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router";
import { InvoiceCreateModal } from "./invoice-create";

const all = { pagination: { mode: "off" as const } };

const FEE_TONES: Record<FeeType, Tone> = { Hourly: "blue", Fixed: "violet", Retainer: "teal" };

interface Row {
  client: Client;
  matters: number;
  hours: number;
  unbilled: number;
  outstanding: number;
  paid: number;
  lastInvoice: string;
}

export function FeesPage() {
  const f = useST("finance");
  const c = useST("common");
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | FeeType | "none">("all");
  const [editing, setEditing] = useState<Client | null>(null);
  const [invoiceFor, setInvoiceFor] = useState<string | null>(null);

  const clients = useList<Client>({ resource: "clients", ...all, sorters: [{ field: "name", order: "asc" }] });
  const cases = useList<Case>({ resource: "cases", ...all });
  const billing = useList<BillingEntry>({ resource: "billing", ...all });
  const invoices = useList<Invoice>({ resource: "invoices", ...all });

  const C = cases.result?.data ?? [];
  const B = billing.result?.data ?? [];
  const I = invoices.result?.data ?? [];

  const rows: Row[] = (clients.result?.data ?? []).map((client) => {
    const caseIds = new Set(C.filter((x) => x.clientId === client.id).map((x) => x.id));
    const work = B.filter((b) => caseIds.has(b.caseId));
    const inv = I.filter((i) => i.clientId === client.id);
    return {
      client,
      matters: caseIds.size,
      hours: sum(work, (b) => b.hours),
      unbilled: sum(work.filter((b) => (b.status || "Draft") === "Draft"), entryAmount),
      outstanding: sum(inv.filter((i) => i.status === "Sent"), (i) => i.total),
      paid: sum(inv.filter((i) => i.status === "Paid"), (i) => i.total),
      lastInvoice: inv.reduce((d, i) => (i.issueDate > d ? i.issueDate : d), ""),
    };
  });

  const retainers = rows.filter((r) => r.client.feeType === "Retainer");
  const shown = rows.filter(
    (r) =>
      (filter === "all" || (filter === "none" ? !r.client.feeType : r.client.feeType === filter)) &&
      matchesQuery(q, r.client.name, r.client.company),
  );

  return (
    <>
      <PageHeader icon={<Users size={26} />} tone="green" title={f("feesTitle")} subtitle={f("feesSubtitle")} />

      <div className="lx-grid cols-3" style={{ marginBottom: 24 }}>
        <StatCard
          icon={<CalendarClock size={20} />}
          tone="teal"
          value={money(sum(retainers, (r) => r.client.feeAmount || 0))}
          label={f("retainerMonthly", { count: retainers.length })}
          onClick={() => setFilter("Retainer")}
        />
        <StatCard icon={<Clock size={20} />} tone="gray" value={money(sum(rows, (r) => r.unbilled))} label={f("unbilledWork")} />
        <StatCard
          icon={<Wallet size={20} />}
          tone="blue"
          value={money(sum(rows, (r) => r.outstanding))}
          label={f("outstandingTotal")}
          onClick={() => navigate("/invoices")}
        />
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <Segmented
          value={filter}
          onChange={(v) => setFilter(v as typeof filter)}
          options={[
            { value: "all", label: c("all") },
            ...FEE_TYPES.map((t) => ({ value: t, label: f(`fee_${t}`) })),
            { value: "none", label: f("feeNotSet") },
          ]}
        />
        <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <PageSearch value={q} onChange={setQ} />
        </div>
      </div>

      <Card padding={8}>
        <Table
          dataSource={shown}
          rowKey={(r) => r.client.id}
          loading={clients.query.isLoading}
          locale={{ emptyText: c("nothingHere") }}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
          scroll={{ x: 980 }}
          onRow={(r) => ({ onClick: () => navigate(`/clients/${r.client.id}`), style: { cursor: "pointer" } })}
        >
          <Table.Column<Row>
            title={c("client")}
            render={(_, r) => (
              <Space>
                <CustomAvatar name={r.client.name} shape="square" />
                <span>
                  <div style={{ fontWeight: 500 }}>{r.client.name}</div>
                  {r.client.company && <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{r.client.company}</div>}
                </span>
              </Space>
            )}
          />
          <Table.Column<Row>
            title={f("feeArrangement")}
            render={(_, r) =>
              r.client.feeType ? (
                <Tooltip title={r.client.feeNotes || undefined}>
                  <Chip tone={FEE_TONES[r.client.feeType]}>{feeLabel(r.client, f, money)}</Chip>
                </Tooltip>
              ) : (
                <span style={{ color: "var(--lx-text-3)" }}>{f("feeNotSet")}</span>
              )
            }
          />
          <Table.Column<Row> title={f("matters")} dataIndex="matters" align="center" />
          <Table.Column<Row> title={f("hours")} align="right" render={(_, r) => r.hours || ""} />
          <Table.Column<Row> title={f("unbilledWork")} align="right" render={(_, r) => (r.unbilled ? money(r.unbilled, 2) : "")} />
          <Table.Column<Row>
            title={f("status_Sent")}
            align="right"
            render={(_, r) => (r.outstanding ? <span style={{ color: "var(--lx-blue-fg)" }}>{money(r.outstanding, 2)}</span> : "")}
          />
          <Table.Column<Row> title={f("status_Paid")} align="right" render={(_, r) => (r.paid ? money(r.paid, 2) : "")} />
          <Table.Column<Row> title={f("lastInvoice")} render={(_, r) => fmtDate(r.lastInvoice)} />
          <Table.Column<Row>
            fixed="right"
            render={(_, r) => (
              <Space onClick={(e) => e.stopPropagation()}>
                <Tooltip title={f("setFee")}>
                  <Button size="small" type="text" icon={<Pencil size={15} />} aria-label={f("setFee")} onClick={() => setEditing(r.client)} />
                </Tooltip>
                <Tooltip title={f("newInvoice")}>
                  <Button size="small" type="text" icon={<Receipt size={15} />} aria-label={f("newInvoice")} onClick={() => setInvoiceFor(r.client.id)} />
                </Tooltip>
              </Space>
            )}
          />
        </Table>
      </Card>

      <FeeModal client={editing} onClose={() => setEditing(null)} />
      <InvoiceCreateModal
        open={!!invoiceFor}
        clientId={invoiceFor ?? undefined}
        onClose={() => setInvoiceFor(null)}
        onCreated={(id) => {
          setInvoiceFor(null);
          navigate(`/invoices/${id}`);
        }}
      />
    </>
  );
}

function FeeModal({ client, onClose }: { client: Client | null; onClose: () => void }) {
  const f = useST("finance");
  const c = useST("common");
  const [form] = Form.useForm<Pick<Client, "feeType" | "feeAmount" | "feeNotes">>();
  const { mutateAsync, mutation } = useUpdate();
  const type = Form.useWatch("feeType", form);

  const save = async () => {
    const v = await form.validateFields();
    await mutateAsync({
      resource: "clients",
      id: client!.id,
      values: { feeType: v.feeType || "", feeAmount: v.feeType ? (v.feeAmount ?? 0) : 0, feeNotes: v.feeNotes ?? "" },
      successNotification: { message: f("feeSaved"), type: "success" },
    });
    onClose();
  };

  return (
    <Modal
      open={!!client}
      title={client ? `${f("setFee")} · ${client.name}` : ""}
      onCancel={onClose}
      onOk={save}
      okText={c("save")}
      cancelText={c("cancel")}
      confirmLoading={mutation.isPending}
      destroyOnHidden
      afterOpenChange={(open) =>
        open &&
        client &&
        form.setFieldsValue({ feeType: client.feeType || "", feeAmount: client.feeAmount, feeNotes: client.feeNotes ?? "" })
      }
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item label={f("feeArrangement")} name="feeType">
          <Select
            options={[{ value: "", label: f("feeNotSet") }, ...FEE_TYPES.map((t) => ({ value: t, label: f(`fee_${t}`) }))]}
          />
        </Form.Item>
        {type && (
          <Form.Item
            label={f(`fee_${type}_amount`)}
            name="feeAmount"
            rules={[{ required: true, message: f("feeAmountRequired") }]}
          >
            <InputNumber min={0} prefix="$" style={{ width: "100%" }} />
          </Form.Item>
        )}
        <Form.Item label={c("notes")} name="feeNotes">
          <Input.TextArea rows={2} placeholder={f("feeNotesPlaceholder")} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
