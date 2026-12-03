import { AreaChart } from "@/components/area-chart";
import { CustomAvatar } from "@/components/custom-avatar";
import { CaseStatusTag, PriorityTag, eventColor } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import type { BillingEntry, CalEvent, Case, CaseNote, Client, Task } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { getDateColor, money } from "@/utilities";
import { useGetIdentity, useList, useNavigation } from "@refinedev/core";
import {
  CalendarOutlined,
  CheckSquareOutlined,
  DollarOutlined,
  FolderOpenOutlined,
  LineChartOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { Badge, Card, Col, Empty, List, Row, Skeleton, Space, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { ReactNode } from "react";
import { Link } from "react-router";

const all = { pagination: { mode: "off" as const } };

export function DashboardPage() {
  const t = useT();
  const { show } = useNavigation();
  const { data: me } = useGetIdentity<Identity>();
  const clients = useList<Client>({ resource: "clients", ...all });
  const cases = useList<Case>({ resource: "cases", ...all });
  const tasks = useList<Task>({ resource: "tasks", ...all });
  const billing = useList<BillingEntry>({ resource: "billing", ...all });
  const events = useList<CalEvent>({ resource: "events", ...all });
  const notes = useList<CaseNote>({
    resource: "caseNotes",
    ...all,
    sorters: [{ field: "createdAt", order: "desc" }],
  });

  const loading = [clients, cases, tasks, billing].some((q) => q.query.isLoading);
  const C = cases.result?.data ?? [];
  const T = tasks.result?.data ?? [];
  const B = billing.result?.data ?? [];
  const caseTitle = (id: string) => C.find((c) => c.id === id)?.title ?? "";

  // Last 6 months, oldest first.
  const months = Array.from({ length: 6 }, (_, i) => dayjs().subtract(5 - i, "month"));
  const perMonth = (pick: (m: string) => number) =>
    months.map((m) => ({ label: m.format("MMM"), value: pick(m.format("YYYY-MM")) }));
  const billedSeries = perMonth((m) =>
    B.filter((b) => b.date?.startsWith(m)).reduce((s, b) => s + (b.hours || 0) * (b.rate || 0), 0),
  );
  const casesSeries = perMonth((m) => C.filter((c) => (c.openDate ?? "") <= `${m}-31`).length);
  const clientsSeries = perMonth(
    (m) => (clients.result?.data ?? []).filter((c) => (c.createdAt ?? "").slice(0, 7) <= m).length,
  );
  const tasksSeries = perMonth((m) => T.filter((x) => x.dueDate?.startsWith(m)).length);

  const openTasks = T.filter((x) => x.status !== "Done");
  const outstanding = B.filter((b) => b.status !== "Paid").reduce((s, b) => s + (b.hours || 0) * (b.rate || 0), 0);

  const today = dayjs().format("YYYY-MM-DD");
  const upcoming = (events.result?.data ?? [])
    .filter((e) => e.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 6);
  const activity = (notes.result?.data ?? []).filter((n) => !n.isPrivate || n.author === me?.email).slice(0, 8);
  const priority = openTasks
    .slice()
    .sort((a, b) => (a.dueDate || "9999").localeCompare(b.dueDate || "9999"))
    .filter((x) => x.priority === "High" || (x.dueDate && x.dueDate <= dayjs().add(7, "day").format("YYYY-MM-DD")))
    .slice(0, 6);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? t("goodMorning") : hour < 18 ? t("goodAfternoon") : t("goodEvening");

  return (
    <>
      <Typography.Title level={4} style={{ marginTop: 0, marginBottom: 4 }}>
        {greeting}
      </Typography.Title>
      <Typography.Paragraph type="secondary">{t("practiceToday")}</Typography.Paragraph>

      <Row gutter={[24, 24]}>
        <CountCard
          loading={loading}
          title={t("activeCases")}
          value={C.filter((c) => c.status === "Active").length}
          icon={<FolderOpenOutlined />}
          color="#1677FF"
          series={casesSeries}
        />
        <CountCard
          loading={loading}
          title={t("openTasks")}
          value={openTasks.length}
          icon={<CheckSquareOutlined />}
          color="#FA541C"
          series={tasksSeries}
        />
        <CountCard
          loading={loading}
          title={t("clients")}
          value={clients.result?.data.length ?? 0}
          icon={<TeamOutlined />}
          color="#52C41A"
          series={clientsSeries}
        />
        <CountCard
          loading={loading}
          title={t("unpaidInvoices")}
          value={money(outstanding)}
          icon={<DollarOutlined />}
          color="#722ED1"
          series={billedSeries}
        />
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} xl={8}>
          <Card
            style={{ height: "100%" }}
            title={<CardTitle icon={<CalendarOutlined />}>{t("upcomingEvents")}</CardTitle>}
            extra={<Link to="/calendar">{t("viewAll")}</Link>}
          >
            {events.query.isLoading ? (
              <Skeleton active />
            ) : upcoming.length ? (
              <List
                dataSource={upcoming}
                renderItem={(e) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<Badge color={eventColor(e.type)} />}
                      title={
                        <Text size="xs" type="secondary">
                          {dayjs(e.date).format("ddd, MMM D")}
                          {e.time ? ` · ${e.time}` : ""}
                        </Text>
                      }
                      description={<Text strong>{e.title}</Text>}
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("noUpcomingEvents")} />
            )}
          </Card>
        </Col>
        <Col xs={24} xl={16}>
          <Card
            style={{ height: "100%" }}
            title={<CardTitle icon={<LineChartOutlined />}>{t("billedPerMonth")}</CardTitle>}
          >
            {loading ? (
              <Skeleton active paragraph={{ rows: 6 }} />
            ) : (
              <AreaChart data={billedSeries} color="#1677FF" height={300} format={(n) => money(n)} />
            )}
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
        <Col xs={24} xl={16}>
          <Card title={<CardTitle icon={<UnorderedListOutlined />}>{t("activityAndNotes")}</CardTitle>}>
            {notes.query.isLoading ? (
              <Skeleton active avatar />
            ) : activity.length ? (
              <List
                dataSource={activity}
                renderItem={(n) => (
                  <List.Item>
                    <List.Item.Meta
                      avatar={<CustomAvatar name={n.author} size={40} />}
                      title={<Text size="xs" type="secondary">{dayjs(n.createdAt).format("MMM D, HH:mm")}</Text>}
                      description={
                        <Space size={4} wrap>
                          <Text strong>{n.author === me?.email ? t("you") : n.author}</Text>
                          <Text type="secondary">·</Text>
                          <Text ellipsis style={{ maxWidth: 420 }}>{n.text}</Text>
                          {caseTitle(n.caseId) && (
                            <Tag style={{ cursor: "pointer" }} onClick={() => show("cases", n.caseId)}>
                              {caseTitle(n.caseId)}
                            </Tag>
                          )}
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("noNotesYet")} />
            )}
          </Card>
        </Col>
        <Col xs={24} xl={8}>
          <Card title={<CardTitle icon={<CheckSquareOutlined />}>{t("priorityTasks")}</CardTitle>}>
            {priority.length ? (
              <List
                dataSource={priority}
                renderItem={(x) => (
                  <List.Item>
                    <List.Item.Meta
                      title={x.title}
                      description={
                        <Space size={6} wrap>
                          <PriorityTag value={x.priority} />
                          {x.dueDate && (
                            <Tag color={getDateColor(x.dueDate)}>
                              {t("due")} {dayjs(x.dueDate).format("MMM D")}
                            </Tag>
                          )}
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("noTasksFound")} />
            )}
          </Card>
        </Col>
      </Row>

      <Card
        style={{ marginTop: 24 }}
        title={<CardTitle icon={<FolderOpenOutlined />}>{t("recentCases")}</CardTitle>}
        extra={<Link to="/cases">{t("viewAll")}</Link>}
      >
        <Table
          dataSource={C.slice()
            .sort((a, b) => (b.openDate ?? "").localeCompare(a.openDate ?? ""))
            .slice(0, 5)}
          rowKey="id"
          size="small"
          pagination={false}
          loading={cases.query.isLoading}
          scroll={{ x: 560 }}
          onRow={(r) => ({ onClick: () => show("cases", r.id), style: { cursor: "pointer" } })}
        >
          <Table.Column<Case> dataIndex="title" title={t("caseTitle")} render={(v) => <Text strong>{v}</Text>} />
          <Table.Column<Case> dataIndex="caseNumber" title={t("caseNumber")} />
          <Table.Column<Case> dataIndex="status" title={t("status")} render={(v) => <CaseStatusTag value={v} />} />
          <Table.Column<Case> dataIndex="priority" title={t("priority")} render={(v) => <PriorityTag value={v} />} />
          <Table.Column<Case>
            dataIndex="openDate"
            title={t("opened")}
            render={(v) => (v ? dayjs(v).format("MMM D, YYYY") : "")}
          />
        </Table>
      </Card>
    </>
  );
}

const CardTitle = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => (
  <Space>
    {icon}
    <Text size="sm" strong>
      {children}
    </Text>
  </Space>
);

function CountCard({
  title,
  value,
  icon,
  color,
  series,
  loading,
}: {
  title: string;
  value: ReactNode;
  icon: ReactNode;
  color: string;
  series: { label: string; value: number }[];
  loading: boolean;
}) {
  return (
    <Col xs={24} sm={12} xl={6}>
      <Card size="small" style={{ height: 112 }} styles={{ body: { padding: "10px 12px" } }}>
        <Space>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 32,
              height: 32,
              borderRadius: "50%",
              background: `${color}1f`,
              color,
              fontSize: 16,
            }}
          >
            {icon}
          </span>
          <Text type="secondary" size="md">
            {title}
          </Text>
        </Space>
        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: 12, marginTop: 6 }}>
          <Text size="xxl" strong style={{ whiteSpace: "nowrap", paddingInlineStart: 40, fontVariantNumeric: "tabular-nums" }}>
            {loading ? <Skeleton.Button active size="small" style={{ width: 64 }} /> : value}
          </Text>
          <div style={{ width: "45%", height: 44 }}>
            <AreaChart data={series} color={color} compact height={44} />
          </div>
        </div>
      </Card>
    </Col>
  );
}
