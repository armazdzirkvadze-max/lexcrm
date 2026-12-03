import { CustomAvatar } from "@/components/custom-avatar";
import { CaseStatusTag, PriorityTag, useOptions } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { CASE_STATUSES, CASE_TYPES, optionKey, type Case, type Client } from "@/lib/types";
import { getDateColor } from "@/utilities";
import { DeleteButton, EditButton, List, useTable } from "@refinedev/antd";
import { useList, useNavigation } from "@refinedev/core";
import { PlusOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Input, Segmented, Space, Table, Tag } from "antd";
import dayjs from "dayjs";
import { useRef, useState } from "react";
import { CaseFormModal, type CaseModalHandle } from "./form-modal";

export function CaseListPage() {
  const t = useT();
  const modal = useRef<CaseModalHandle>(null);
  const { show } = useNavigation();
  const [status, setStatus] = useState("all");
  const [q, setQ] = useState("");
  const statusOptions = useOptions(CASE_STATUSES);

  const { tableProps, setFilters } = useTable<Case>({
    resource: "cases",
    syncWithLocation: false,
    sorters: { initial: [{ field: "openDate", order: "desc" }] },
    pagination: { pageSize: 12 },
  });
  const { result: clients } = useList<Client>({ resource: "clients", pagination: { mode: "off" } });
  const clientName = (id: string) => clients?.data.find((c) => c.id === id)?.name ?? "";

  const apply = (nextStatus: string, nextQ: string) =>
    setFilters(
      [
        { field: "status", operator: "eq", value: nextStatus === "all" ? undefined : nextStatus },
        { field: "q", operator: "contains", value: nextQ || undefined },
      ],
      "replace",
    );

  return (
    <List
      title={t("cases")}
      breadcrumb={false}
      headerButtons={
        <Space wrap>
          <Input
            prefix={<SearchOutlined />}
            placeholder={t("search")}
            allowClear
            value={q}
            style={{ width: 220 }}
            onChange={(e) => {
              setQ(e.target.value);
              apply(status, e.target.value);
            }}
          />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => modal.current?.create()}>
            {t("newCase")}
          </Button>
        </Space>
      }
    >
      <Segmented
        style={{ marginBottom: 16 }}
        value={status}
        onChange={(v) => {
          setStatus(v);
          apply(v, q);
        }}
        options={[{ value: "all", label: t("all") }, ...statusOptions]}
      />
      <Table
        {...tableProps}
        rowKey="id"
        locale={{ emptyText: t("noCasesYet") }}
        onRow={(r) => ({ onClick: () => show("cases", r.id), style: { cursor: "pointer" } })}
        pagination={{ ...tableProps.pagination, showTotal: (n) => `${t("total")}: ${n}` }}
        scroll={{ x: 900 }}
      >
        <Table.Column<Case>
          dataIndex="title"
          title={t("caseTitle")}
          sorter
          render={(_, r) => (
            <Space direction="vertical" size={0}>
              <Text strong>{r.title}</Text>
              {r.caseNumber && (
                <Text type="secondary" size="xs">
                  {r.caseNumber}
                </Text>
              )}
            </Space>
          )}
        />
        <Table.Column<Case>
          dataIndex="clientId"
          title={t("client")}
          render={(id: string) =>
            clientName(id) && (
              <Space>
                <CustomAvatar name={clientName(id)} />
                <Text style={{ whiteSpace: "nowrap" }}>{clientName(id)}</Text>
              </Space>
            )
          }
        />
        <Table.Column<Case> dataIndex="type" title={t("type")} render={(v) => t(optionKey(CASE_TYPES, v))} />
        <Table.Column<Case> dataIndex="status" title={t("status")} render={(v) => <CaseStatusTag value={v} />} />
        <Table.Column<Case> dataIndex="priority" title={t("priority")} render={(v) => <PriorityTag value={v} />} />
        <Table.Column<Case>
          dataIndex="dueDate"
          title={t("dueDate")}
          sorter
          render={(v: string, r) =>
            v ? (
              <Tag color={getDateColor(v, r.status === "Closed")}>{dayjs(v).format("MMM D, YYYY")}</Tag>
            ) : (
              ""
            )
          }
        />
        <Table.Column<Case>
          title={t("actions")}
          fixed="right"
          render={(_, r) => (
            <Space onClick={(e) => e.stopPropagation()}>
              <EditButton hideText size="small" recordItemId={r.id} onClick={() => modal.current?.edit(r.id)} />
              <DeleteButton
                hideText
                size="small"
                resource="cases"
                recordItemId={r.id}
                confirmTitle={t("deleteCaseMsg")}
                confirmOkText={t("delete")}
                confirmCancelText={t("cancel")}
                successNotification={{ message: t("caseDeleted"), type: "success" }}
              />
            </Space>
          )}
        />
      </Table>
      <CaseFormModal ref={modal} />
    </List>
  );
}
