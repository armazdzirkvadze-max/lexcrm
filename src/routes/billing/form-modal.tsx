import { useOptions } from "@/components/tags";
import { useT } from "@/components/use-t";
import { BILLING_STATUSES, type BillingEntry, type Case, type Client } from "@/lib/types";
import { dateField, money } from "@/utilities";
import { useModalForm, useSelect } from "@refinedev/antd";
import { useList } from "@refinedev/core";
import { Col, DatePicker, Form, Input, InputNumber, Modal, Row, Select, Typography } from "antd";
import dayjs from "dayjs";
import { useImperativeHandle, type Ref } from "react";

export interface BillingModalHandle {
  create: (defaults?: Partial<BillingEntry>) => void;
  edit: (id: string) => void;
}

/** The client's hourly rate for a case, if one is set on Clients & fees. */
function useHourlyRate() {
  const { result: cases } = useList<Case>({ resource: "cases", pagination: { mode: "off" } });
  const { result: clients } = useList<Client>({ resource: "clients", pagination: { mode: "off" } });
  return (caseId?: string) => {
    const clientId = cases?.data.find((x) => x.id === caseId)?.clientId;
    const cl = clients?.data.find((x) => x.id === clientId);
    return cl?.feeType === "Hourly" && cl.feeAmount ? cl.feeAmount : undefined;
  };
}

function BillingFields({ isNew }: { isNew?: boolean }) {
  const t = useT();
  const hourlyRate = useHourlyRate();
  const statusOptions = useOptions(BILLING_STATUSES);
  const { selectProps: caseSelect } = useSelect<Case>({
    resource: "cases",
    optionLabel: "title",
    optionValue: "id",
    pagination: { mode: "off" },
    sorters: [{ field: "title", order: "asc" }],
  });
  const form = Form.useFormInstance();
  const hours: number = Form.useWatch("hours", form) ?? 0;
  const rate: number = Form.useWatch("rate", form) ?? 0;

  return (
    <>
      <Form.Item label={t("case_")} name="caseId" rules={[{ required: true, message: t("requiredField") }]}>
        <Select
          {...caseSelect}
          placeholder={t("selectCase")}
          onChange={(v, o) => {
            caseSelect.onChange?.(v, o);
            // New entry: use the client's agreed hourly rate.
            const r = isNew ? hourlyRate(v as unknown as string) : undefined;
            if (r) form.setFieldValue("rate", r);
          }}
        />
      </Form.Item>
      <Form.Item label={t("description")} name="description" rules={[{ required: true, message: t("requiredField") }]}>
        <Input />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={12} sm={6}>
          <Form.Item label={t("hours")} name="hours">
            <InputNumber min={0} step={0.25} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={6}>
          <Form.Item label={t("rate")} name="rate">
            <InputNumber min={0} prefix="$" style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={6}>
          <Form.Item label={t("date")} name="date" {...dateField}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={6}>
          <Form.Item label={t("status")} name="status">
            <Select options={statusOptions} />
          </Form.Item>
        </Col>
      </Row>
      <Typography.Text type="secondary">
        {t("amount")}: <Typography.Text strong>{money(hours * rate, 2)}</Typography.Text>
      </Typography.Text>
    </>
  );
}

/** Create / edit a billing entry in a modal (Refine useModalForm). */
export function BillingFormModal({ ref }: { ref: Ref<BillingModalHandle> }) {
  const t = useT();
  const create = useModalForm<BillingEntry>({
    resource: "billing",
    action: "create",
    redirect: false,
    successNotification: () => ({ message: t("billingAdded"), type: "success" }),
  });
  const edit = useModalForm<BillingEntry>({
    resource: "billing",
    action: "edit",
    redirect: false,
    successNotification: () => ({ message: t("billingUpdated"), type: "success" }),
  });

  const hourlyRate = useHourlyRate();

  useImperativeHandle(ref, () => ({
    create: (defaults) => {
      create.show();
      create.formProps.form?.setFieldsValue({
        hours: 1,
        rate: hourlyRate(defaults?.caseId) ?? 250,
        status: "Draft",
        date: dayjs().format("YYYY-MM-DD"),
        ...defaults,
      });
    },
    edit: (id) => edit.show(id),
  }));

  return (
    <>
      <Modal {...create.modalProps} title={t("newBillingEntry")} okText={t("save")} cancelText={t("cancel")} width={600}>
        <Form {...create.formProps} layout="vertical">
          <BillingFields isNew />
        </Form>
      </Modal>
      <Modal {...edit.modalProps} title={t("editEntry")} okText={t("save")} cancelText={t("cancel")} width={600}>
        <Form {...edit.formProps} layout="vertical">
          <BillingFields />
        </Form>
      </Modal>
    </>
  );
}
