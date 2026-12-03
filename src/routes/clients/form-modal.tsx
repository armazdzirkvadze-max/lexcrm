import { useT } from "@/components/use-t";
import type { Client } from "@/lib/types";
import { useModalForm } from "@refinedev/antd";
import { Form, Input, Modal } from "antd";
import { useImperativeHandle, type Ref } from "react";

export interface ClientModalHandle {
  create: () => void;
  edit: (id: string) => void;
}

/** Create / edit a client in a modal (Refine useModalForm). */
export function ClientFormModal({ ref }: { ref: Ref<ClientModalHandle> }) {
  const t = useT();
  const create = useModalForm<Client>({
    resource: "clients",
    action: "create",
    redirect: false,
    successNotification: () => ({ message: t("clientAdded"), type: "success" }),
  });
  const edit = useModalForm<Client>({
    resource: "clients",
    action: "edit",
    redirect: false,
    successNotification: () => ({ message: t("clientUpdated"), type: "success" }),
  });

  useImperativeHandle(ref, () => ({
    create: () => create.show(),
    edit: (id) => edit.show(id),
  }));

  const fields = (
    <>
      <Form.Item label={t("name")} name="name" rules={[{ required: true, message: t("requiredField") }]}>
        <Input />
      </Form.Item>
      <Form.Item label={t("email")} name="email" rules={[{ type: "email", message: t("invalidEmail") }]}>
        <Input />
      </Form.Item>
      <Form.Item label={t("phone")} name="phone">
        <Input />
      </Form.Item>
      <Form.Item label={t("company")} name="company">
        <Input />
      </Form.Item>
      <Form.Item label={t("notes")} name="notes">
        <Input.TextArea rows={3} />
      </Form.Item>
    </>
  );

  return (
    <>
      <Modal {...create.modalProps} title={t("newClient")} okText={t("save")} cancelText={t("cancel")} width={560}>
        <Form
          {...create.formProps}
          layout="vertical"
          onFinish={(v) =>
            create.formProps.onFinish?.({
              name: "", email: "", phone: "", company: "", notes: "",
              ...v,
              createdAt: new Date().toISOString(),
            })
          }
        >
          {fields}
        </Form>
      </Modal>
      <Modal {...edit.modalProps} title={t("editClient")} okText={t("save")} cancelText={t("cancel")} width={560}>
        <Form {...edit.formProps} layout="vertical">
          {fields}
        </Form>
      </Modal>
    </>
  );
}
