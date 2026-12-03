import { CustomAvatar } from "@/components/custom-avatar";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import type { Case, Client } from "@/lib/types";
import { DeleteButton, EditButton, List, useTable } from "@refinedev/antd";
import { useList, useNavigation, type HttpError } from "@refinedev/core";
import { MailOutlined, PhoneOutlined, PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Form, Input, Space, Table } from "antd";
import dayjs from "dayjs";
import { useRef } from "react";
import { ClientFormModal, type ClientModalHandle } from "./form-modal";

export function ClientListPage() {
  const t = useT();
  const modal = useRef<ClientModalHandle>(null);
  const { show } = useNavigation();
  const { tableProps, searchFormProps } = useTable<Client, HttpError, { q?: string }>({
    resource: "clients",
    syncWithLocation: false,
    sorters: { initial: [{ field: "name", order: "asc" }] },
    pagination: { pageSize: 12 },
    onSearch: (v) => [{ field: "q", operator: "contains", value: v.q }],
  });
  const { result: cases } = useList<Case>({ resource: "cases", pagination: { mode: "off" } });
  const caseCount = (id: string) => cases?.data.filter((c) => c.clientId === id).length ?? 0;

  return (
    <List
      title={t("clients")}
      breadcrumb={false}
      headerButtons={
        <Space wrap>
          <Form {...searchFormProps} layout="inline">
            <Form.Item name="q" noStyle>
              <Input
                prefix={<SearchOutlined />}
                placeholder={t("search")}
                allowClear
                style={{ width: 240 }}
                onChange={(e) => searchFormProps.form?.setFieldValue("q", e.target.value)}
                onPressEnter={() => searchFormProps.form?.submit()}
                onClear={() => searchFormProps.form?.submit()}
              />
            </Form.Item>
          </Form>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => modal.current?.create()}>
            {t("addClient")}
          </Button>
        </Space>
      }
    >
      <Table
        {...tableProps}
        rowKey="id"
        locale={{ emptyText: t("noClientsYet") }}
        onRow={(r) => ({ onClick: () => show("clients", String(r.id)), style: { cursor: "pointer" } })}
        pagination={{ ...tableProps.pagination, showTotal: (n) => `${t("total")}: ${n}` }}
        scroll={{ x: 760 }}
      >
        <Table.Column<Client>
          dataIndex="name"
          title={t("name")}
          sorter
          render={(_, r) => (
            <Space>
              <CustomAvatar name={r.name} shape="square" />
              <Text strong style={{ whiteSpace: "nowrap" }}>{r.name}</Text>
            </Space>
          )}
        />
        <Table.Column<Client> dataIndex="company" title={t("company")} sorter />
        <Table.Column<Client>
          title={t("email")}
          render={(_, r) => (
            <Space direction="vertical" size={0}>
              {r.email && <Text size="xs"><MailOutlined /> {r.email}</Text>}
              {r.phone && <Text size="xs" type="secondary"><PhoneOutlined /> {r.phone}</Text>}
            </Space>
          )}
        />
        <Table.Column<Client> title={t("cases")} align="center" render={(_, r) => caseCount(r.id)} />
        <Table.Column<Client>
          dataIndex="createdAt"
          title={t("since")}
          sorter
          render={(v?: string) => (v ? dayjs(v).format("MMM D, YYYY") : "")}
        />
        <Table.Column<Client>
          title={t("actions")}
          fixed="right"
          render={(_, r) => (
            <Space onClick={(e) => e.stopPropagation()}>
              <EditButton hideText size="small" recordItemId={r.id} onClick={() => modal.current?.edit(r.id)} />
              <DeleteButton
                hideText
                size="small"
                recordItemId={r.id}
                resource="clients"
                confirmTitle={t("deleteClientMsg")}
                confirmOkText={t("delete")}
                confirmCancelText={t("cancel")}
                successNotification={{ message: t("clientDeleted"), type: "success" }}
              />
            </Space>
          )}
        />
      </Table>
      <ClientFormModal ref={modal} />
    </List>
  );
}
