import { useST } from "@/components/use-t";
import {
  DEFAULT_TERM_DAYS,
  DEFAULT_VAT,
  fmtDate,
  lineFromEntry,
  nextNumber,
  round2,
  today,
  totals,
} from "@/lib/invoices";
import { useFirm } from "@/lib/firm";
import type { BillingEntry, Case, Client, Invoice, InvoiceLine } from "@/lib/types";
import { dateField, money } from "@/utilities";
import { useList } from "@refinedev/core";
import { Button, Col, DatePicker, Empty, Form, Input, InputNumber, Modal, Row, Select, Space, Table } from "antd";
import dayjs from "dayjs";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useInvoiceActions } from "./invoice-actions";

const all = { pagination: { mode: "off" as const } };

interface FormValues {
  clientId?: string;
  issueDate: string;
  dueDate: string;
  vatRate: number;
  notes: string;
  extra: { description?: string; amount?: number }[];
}

/** "New invoice": pick a client, tick their unbilled lines, add any extra lines. */
export function InvoiceCreateModal({
  open,
  onClose,
  onCreated,
  clientId: presetClient,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: string) => void;
  clientId?: string;
}) {
  const f = useST("finance");
  const c = useST("common");
  const [form] = Form.useForm<FormValues>();
  const actions = useInvoiceActions();
  const { profile, firm } = useFirm();
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  const clients = useList<Client>({ resource: "clients", ...all, sorters: [{ field: "name", order: "asc" }] });
  const cases = useList<Case>({ resource: "cases", ...all });
  const billing = useList<BillingEntry>({ resource: "billing", ...all, sorters: [{ field: "date", order: "asc" }] });
  const invoices = useList<Invoice>({ resource: "invoices", ...all });

  const clientId = Form.useWatch("clientId", form);
  const issueDate = Form.useWatch("issueDate", form) ?? today();
  const vatRate = Form.useWatch("vatRate", form) ?? DEFAULT_VAT;
  const extra = Form.useWatch("extra", form) ?? [];

  const client = clients.result?.data.find((x) => x.id === clientId);
  const caseTitle = (id: string) => cases.result?.data.find((x) => x.id === id)?.title ?? "";

  // The client's billing lines that are not on an invoice yet.
  const unbilled = useMemo(() => {
    if (!clientId) return [];
    const caseIds = new Set((cases.result?.data ?? []).filter((x) => x.clientId === clientId).map((x) => x.id));
    return (billing.result?.data ?? []).filter((b) => caseIds.has(b.caseId) && (b.status || "Draft") === "Draft");
  }, [clientId, cases.result, billing.result]);

  // Choosing a client ticks all of their unbilled lines.
  useEffect(() => {
    setSelected(unbilled.map((b) => b.id));
  }, [unbilled]);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue({
      clientId: presetClient,
      issueDate: today(),
      dueDate: dayjs().add(profile.termDays ?? DEFAULT_TERM_DAYS, "day").format("YYYY-MM-DD"),
      vatRate: profile.vatRate ?? DEFAULT_VAT,
      notes: "",
      extra: [],
    });
    // Re-run when the firm loads so its defaults apply.
     
  }, [open, presetClient, form, firm?.id]);

  const lines: InvoiceLine[] = [
    ...unbilled.filter((b) => selected.includes(b.id)).map(lineFromEntry),
    ...extra
      .filter((x) => x?.description?.trim() && x.amount)
      .map((x) => ({
        entryId: "",
        caseId: "",
        description: x.description!.trim(),
        date: "",
        hours: 0,
        rate: 0,
        amount: round2(x.amount!),
      })),
  ];
  const sum = totals(lines, vatRate);
  const number = nextNumber(invoices.result?.data ?? [], issueDate);

  const submit = async () => {
    const v = await form.validateFields();
    if (!lines.length) return;
    setSaving(true);
    const id = await actions.create({
      number,
      clientId: v.clientId!,
      issueDate: v.issueDate,
      dueDate: v.dueDate,
      status: "Draft",
      currency: "USD",
      vatRate: v.vatRate,
      lines,
      ...sum,
      notes: v.notes ?? "",
      paidDate: "",
      createdAt: new Date().toISOString(),
      issuer: profile,
    });
    setSaving(false);
    if (id) onCreated(id);
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={`${f("newInvoice")} · ${number}`}
      width={820}
      destroyOnHidden
      footer={[
        <Button key="cancel" onClick={onClose}>
          {c("cancel")}
        </Button>,
        <Button key="ok" type="primary" loading={saving} disabled={!lines.length} onClick={submit}>
          {f("createInvoice")}
        </Button>,
      ]}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Row gutter={16}>
          <Col xs={24} md={12}>
            <Form.Item label={c("client")} name="clientId" rules={[{ required: true, message: f("pickClient") }]}>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder={f("pickClient")}
                options={(clients.result?.data ?? []).map((x) => ({ value: x.id, label: x.company ? `${x.name} (${x.company})` : x.name }))}
              />
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item label={f("issueDate")} name="issueDate" {...dateField} rules={[{ required: true }]}>
              <DatePicker format="DD.MM.YYYY" style={{ width: "100%" }} allowClear={false} />
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item label={f("dueDate")} name="dueDate" {...dateField} rules={[{ required: true }]}>
              <DatePicker format="DD.MM.YYYY" style={{ width: "100%" }} allowClear={false} />
            </Form.Item>
          </Col>
          <Col xs={12} md={4}>
            <Form.Item label={f("vat")} name="vatRate">
              <Select
                options={[
                  { value: 18, label: "18%" },
                  { value: 0, label: f("noVat") },
                ]}
              />
            </Form.Item>
          </Col>
        </Row>

        <div style={{ fontWeight: 600, marginBottom: 8 }}>{f("unbilledLines")}</div>
        {!clientId ? (
          <div style={{ color: "var(--lx-text-3)", marginBottom: 16 }}>{f("pickClientFirst")}</div>
        ) : unbilled.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={f("noUnbilled")} style={{ marginBottom: 16 }} />
        ) : (
          <Table
            size="small"
            rowKey="id"
            dataSource={unbilled}
            pagination={false}
            scroll={{ x: 600, y: 260 }}
            style={{ marginBottom: 16 }}
            rowSelection={{ selectedRowKeys: selected, onChange: (keys) => setSelected(keys as string[]) }}
          >
            <Table.Column<BillingEntry> title={c("date")} dataIndex="date" width={110} render={fmtDate} />
            <Table.Column<BillingEntry>
              title={c("description")}
              render={(_, b) => (
                <>
                  <div>{b.description}</div>
                  <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{caseTitle(b.caseId)}</div>
                </>
              )}
            />
            <Table.Column<BillingEntry> title={f("hours")} dataIndex="hours" align="right" width={80} />
            <Table.Column<BillingEntry> title={f("rate")} dataIndex="rate" align="right" width={90} render={(v) => money(v, 2)} />
            <Table.Column<BillingEntry> title={c("amount")} align="right" width={110} render={(_, b) => money((b.hours || 0) * (b.rate || 0), 2)} />
          </Table>
        )}

        <div style={{ fontWeight: 600, marginBottom: 8 }}>{f("extraLines")}</div>
        <Form.List name="extra">
          {(fields, { add, remove }) => (
            <>
              {fields.map((field) => (
                <Row gutter={8} key={field.key} align="middle" style={{ marginBottom: 8 }}>
                  <Col flex="auto">
                    <Form.Item name={[field.name, "description"]} noStyle>
                      <Input placeholder={f("extraPlaceholder")} />
                    </Form.Item>
                  </Col>
                  <Col flex="140px">
                    <Form.Item name={[field.name, "amount"]} noStyle>
                      <InputNumber min={0} prefix="$" style={{ width: "100%" }} placeholder={c("amount")} />
                    </Form.Item>
                  </Col>
                  <Col flex="32px">
                    <Button type="text" icon={<Trash2 size={16} />} aria-label={c("delete")} onClick={() => remove(field.name)} />
                  </Col>
                </Row>
              ))}
              <Space wrap style={{ marginBottom: 16 }}>
                <Button icon={<Plus size={16} />} onClick={() => add({})}>
                  {f("addLine")}
                </Button>
                {client?.feeType === "Retainer" && !!client.feeAmount && (
                  <Button
                    icon={<CalendarClock size={16} />}
                    onClick={() =>
                      add({
                        description: f("retainerLine", { month: dayjs(issueDate).format("MM.YYYY") }),
                        amount: client.feeAmount,
                      })
                    }
                  >
                    {f("addRetainer", { amount: money(client.feeAmount) })}
                  </Button>
                )}
              </Space>
            </>
          )}
        </Form.List>

        <Form.Item label={c("notes")} name="notes">
          <Input.TextArea rows={2} placeholder={f("notesPlaceholder")} />
        </Form.Item>

        <div className="lx-invoice-sum">
          <span>{f("subtotal")}</span>
          <span>{money(sum.subtotal, 2)}</span>
          <span>
            {f("vat")} {vatRate}%
          </span>
          <span>{money(sum.vat, 2)}</span>
          <strong>{f("totalDue")}</strong>
          <strong>{money(sum.total, 2)}</strong>
        </div>
      </Form>
    </Modal>
  );
}
