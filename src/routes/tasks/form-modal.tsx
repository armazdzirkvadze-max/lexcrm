import { useOptions } from "@/components/tags";
import { useT } from "@/components/use-t";
import { PRIORITIES, TASK_STATUSES, type Case, type Task } from "@/lib/types";
import { dateField } from "@/utilities";
import { useModalForm, useSelect } from "@refinedev/antd";
import { Col, DatePicker, Form, Input, Modal, Row, Select } from "antd";
import { useImperativeHandle, type Ref } from "react";

export interface TaskModalHandle {
  create: (defaults?: Partial<Task>) => void;
  edit: (id: string) => void;
}

function TaskFields() {
  const t = useT();
  const statusOptions = useOptions(TASK_STATUSES);
  const priorityOptions = useOptions(PRIORITIES);
  const { selectProps: caseSelect } = useSelect<Case>({
    resource: "cases",
    optionLabel: "title",
    optionValue: "id",
    pagination: { mode: "off" },
    sorters: [{ field: "title", order: "asc" }],
  });

  return (
    <>
      <Form.Item label={t("task")} name="title" rules={[{ required: true, message: t("requiredField") }]}>
        <Input />
      </Form.Item>
      <Form.Item label={t("case_")} name="caseId">
        <Select {...caseSelect} allowClear placeholder={t("selectCase")} />
      </Form.Item>
      <Row gutter={16}>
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
        <Col xs={24} sm={8}>
          <Form.Item label={t("dueDate")} name="dueDate" {...dateField}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={t("notes")} name="notes">
        <Input.TextArea rows={3} />
      </Form.Item>
    </>
  );
}

/** Create / edit a task in a modal (Refine useModalForm). */
export function TaskFormModal({ ref }: { ref: Ref<TaskModalHandle> }) {
  const t = useT();
  const create = useModalForm<Task>({
    resource: "tasks",
    action: "create",
    redirect: false,
    successNotification: () => ({ message: t("taskAdded"), type: "success" }),
  });
  const edit = useModalForm<Task>({
    resource: "tasks",
    action: "edit",
    redirect: false,
    successNotification: () => ({ message: t("taskUpdated"), type: "success" }),
  });

  useImperativeHandle(ref, () => ({
    create: (defaults) => {
      create.show();
      create.formProps.form?.setFieldsValue({ status: "Todo", priority: "Medium", ...defaults });
    },
    edit: (id) => edit.show(id),
  }));

  return (
    <>
      <Modal {...create.modalProps} title={t("newTask")} okText={t("save")} cancelText={t("cancel")} width={560}>
        <Form
          {...create.formProps}
          layout="vertical"
          onFinish={(v) =>
            create.formProps.onFinish?.({ caseId: "", dueDate: "", notes: "", ...v })
          }
        >
          <TaskFields />
        </Form>
      </Modal>
      <Modal {...edit.modalProps} title={t("editTask")} okText={t("save")} cancelText={t("cancel")} width={560}>
        <Form {...edit.formProps} layout="vertical">
          <TaskFields />
        </Form>
      </Modal>
    </>
  );
}
