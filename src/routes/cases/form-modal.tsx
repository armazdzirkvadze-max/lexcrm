import { useOptions } from "@/components/tags";
import { useT } from "@/components/use-t";
import { CASE_STATUSES, CASE_TYPES, PRIORITIES, type Case, type Client } from "@/lib/types";
import { dateField } from "@/utilities";
import { useModalForm, useSelect } from "@refinedev/antd";
import { Col, DatePicker, Form, Input, Modal, Row, Select } from "antd";
import dayjs from "dayjs";
import { useImperativeHandle, type Ref } from "react";

export interface CaseModalHandle {
  create: (defaults?: Partial<Case>) => void;
  edit: (id: string) => void;
}

function CaseFields() {
  const t = useT();
  const typeOptions = useOptions(CASE_TYPES);
  const statusOptions = useOptions(CASE_STATUSES);
  const priorityOptions = useOptions(PRIORITIES);
  const { selectProps: clientSelect } = useSelect<Client>({
    resource: "clients",
    optionLabel: "name",
    optionValue: "id",
    pagination: { mode: "off" },
    sorters: [{ field: "name", order: "asc" }],
  });
  const req = [{ required: true, message: t("requiredField") }];

  return (
    <>
      <Form.Item label={t("caseTitle")} name="title" rules={req}>
        <Input />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form.Item label={t("client")} name="clientId" rules={req}>
            <Select {...clientSelect} placeholder={t("selectClient")} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item label={t("caseNumber")} name="caseNumber">
            <Input />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item label={t("type")} name="type">
            <Select options={typeOptions} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          <Form.Item label={t("status")} name="status">
            <Select options={statusOptions} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          <Form.Item label={t("priority")} name="priority">
            <Select options={priorityOptions} />
          </Form.Item>
        </Col>
        <Col xs={12}>
          <Form.Item label={t("opened")} name="openDate" {...dateField}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={12}>
          <Form.Item label={t("dueDate")} name="dueDate" {...dateField}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={t("description")} name="description">
        <Input.TextArea rows={4} />
      </Form.Item>
    </>
  );
}

/** Create / edit a case in a modal (Refine useModalForm). */
export function CaseFormModal({ ref }: { ref: Ref<CaseModalHandle> }) {
  const t = useT();
  const create = useModalForm<Case>({
    resource: "cases",
    action: "create",
    redirect: false,
    successNotification: () => ({ message: t("caseCreated"), type: "success" }),
  });
  const edit = useModalForm<Case>({
    resource: "cases",
    action: "edit",
    redirect: false,
    successNotification: () => ({ message: t("caseUpdated"), type: "success" }),
  });

  useImperativeHandle(ref, () => ({
    create: (defaults) => {
      create.show();
      create.formProps.form?.setFieldsValue({
        type: "Civil Litigation",
        status: "Active",
        priority: "Medium",
        openDate: dayjs().format("YYYY-MM-DD"),
        ...defaults,
      });
    },
    edit: (id) => edit.show(id),
  }));

  return (
    <>
      <Modal {...create.modalProps} title={t("newCase")} okText={t("save")} cancelText={t("cancel")} width={640}>
        <Form
          {...create.formProps}
          layout="vertical"
          onFinish={(v) =>
            create.formProps.onFinish?.({ caseNumber: "", description: "", dueDate: "", ...v })
          }
        >
          <CaseFields />
        </Form>
      </Modal>
      <Modal {...edit.modalProps} title={t("editCase")} okText={t("save")} cancelText={t("cancel")} width={640}>
        <Form {...edit.formProps} layout="vertical">
          <CaseFields />
        </Form>
      </Modal>
    </>
  );
}
