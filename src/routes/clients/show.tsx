import { CustomAvatar } from "@/components/custom-avatar";
import { CaseStatusTag, PriorityTag } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { CASE_TYPES, optionKey, type BillingEntry, type Case, type Client } from "@/lib/types";
import { money } from "@/utilities";
import { DeleteButton, EditButton, Show } from "@refinedev/antd";
import { useList, useNavigation, useOne } from "@refinedev/core";
import { MailOutlined, PhoneOutlined, PlusOutlined, ShopOutlined } from "@ant-design/icons";
import { Button, Card, Col, Descriptions, Row, Space, Statistic, Table } from "antd";
import dayjs from "dayjs";
import { useRef } from "react";
import { useParams } from "react-router";
import { CaseFormModal, type CaseModalHandle } from "../cases/form-modal";
import { ClientFormModal, type ClientModalHandle } from "./form-modal";

export function ClientShowPage() {
  const t = useT();
  const { id = "" } = useParams();
  const { show, list } = useNavigation();
  const clientModal = useRef<ClientModalHandle>(null);
  const caseModal = useRef<CaseModalHandle>(null);
  const { result: client, query } = useOne<Client>({ resource: "clients", id });
  const { result: cases } = useList<Case>({
    resource: "cases",
    pagination: { mode: "off" },
    filters: [{ field: "clientId", operator: "eq", value: id }],
    sorters: [{ field: "openDate", order: "desc" }],
  });
  const { result: billing } = useList<BillingEntry>({
    resource: "billing",
    pagination: { mode: "off" },
  });

  const caseIds = new Set(cases?.data.map((c) => c.id));
  const billed = (billing?.data ?? [])
    .filter((b) => caseIds.has(b.caseId))
    .reduce((s, b) => s + (b.hours || 0) * (b.rate || 0), 0);
  const active = cases?.data.filter((c) => c.status === "Active").length ?? 0;

  return (
    <Show
      isLoading={query.isLoading}
      breadcrumb={false}
      title={
        <Space>
          <CustomAvatar name={client?.name} shape="square" size="large" />
          <span>{client?.name}</span>
        </Space>
      }
      headerButtons={
        <Space>
          <EditButton onClick={() => clientModal.current?.edit(id)}>{t("edit")}</EditButton>
          <DeleteButton
            resource="clients"
            recordItemId={id}
            confirmTitle={t("deleteClientMsg")}
            confirmOkText={t("delete")}
            confirmCancelText={t("cancel")}
            successNotification={{ message: t("clientDeleted"), type: "success" }}
            onSuccess={() => list("clients")}
          >
            {t("delete")}
          </DeleteButton>
        </Space>
      }
    >
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={8}>
          <Card size="small" title={t("client")}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label={<MailOutlined />}>{client?.email || "-"}</Descriptions.Item>
              <Descriptions.Item label={<PhoneOutlined />}>{client?.phone || "-"}</Descriptions.Item>
              <Descriptions.Item label={<ShopOutlined />}>{client?.company || "-"}</Descriptions.Item>
              <Descriptions.Item label={t("since")}>
                {client?.createdAt ? dayjs(client.createdAt).format("MMM D, YYYY") : "-"}
              </Descriptions.Item>
            </Descriptions>
            {client?.notes && (
              <Text type="secondary" style={{ whiteSpace: "pre-wrap" }}>
                {client.notes}
              </Text>
            )}
          </Card>
          <Row gutter={16} style={{ marginTop: 24 }}>
            <Col span={12}>
              <Card size="small">
                <Statistic title={t("activeCases")} value={active} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <Statistic title={t("totalBilled")} value={money(billed)} />
              </Card>
            </Col>
          </Row>
        </Col>
        <Col xs={24} lg={16}>
          <Card
            size="small"
            title={t("cases")}
            extra={
              <Button
                size="small"
                icon={<PlusOutlined />}
                onClick={() => caseModal.current?.create({ clientId: id })}
              >
                {t("newCase")}
              </Button>
            }
          >
            <Table
              dataSource={cases?.data}
              rowKey="id"
              size="small"
              pagination={false}
              locale={{ emptyText: t("noCasesYet") }}
              onRow={(r) => ({ onClick: () => show("cases", r.id), style: { cursor: "pointer" } })}
              scroll={{ x: 560 }}
            >
              <Table.Column<Case> dataIndex="title" title={t("caseTitle")} render={(v) => <Text strong>{v}</Text>} />
              <Table.Column<Case> dataIndex="caseNumber" title={t("caseNumber")} />
              <Table.Column<Case> dataIndex="type" title={t("type")} render={(v) => t(optionKey(CASE_TYPES, v))} />
              <Table.Column<Case> dataIndex="status" title={t("status")} render={(v) => <CaseStatusTag value={v} />} />
              <Table.Column<Case> dataIndex="priority" title={t("priority")} render={(v) => <PriorityTag value={v} />} />
            </Table>
          </Card>
        </Col>
      </Row>
      <ClientFormModal ref={clientModal} />
      <CaseFormModal ref={caseModal} />
    </Show>
  );
}
