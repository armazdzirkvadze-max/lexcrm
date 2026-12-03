import { CustomAvatar } from "@/components/custom-avatar";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { db } from "@/lib/firebase";
import type { Firm } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { useGetIdentity } from "@refinedev/core";
import { CopyOutlined, CrownOutlined, DeleteOutlined } from "@ant-design/icons";
import { App, Button, Card, Col, List, Popconfirm, Row, Statistic, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { deleteDoc, doc, onSnapshot, updateDoc } from "firebase/firestore";
import { useEffect, useState } from "react";

export function TeamPage() {
  const t = useT();
  const { message } = App.useApp();
  const { data: me } = useGetIdentity<Identity>();
  const [firm, setFirm] = useState<Firm | null>(null);

  useEffect(() => {
    if (!me?.firmId) return;
    return onSnapshot(doc(db, "firms", me.firmId), (snap) =>
      setFirm(snap.exists() ? (snap.data() as Firm) : null),
    );
  }, [me?.firmId]);

  const isAdmin = me?.role === "Admin";
  const members = firm?.members ?? [];

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(firm?.inviteCode ?? "");
      message.success(t("copied"));
    } catch {
      message.error(t("copyFailed"));
    }
  };

  const removeMember = async (uid: string) => {
    if (!firm || uid === firm.adminId) return;
    try {
      await updateDoc(doc(db, "firms", firm.id), {
        members: members.filter((m) => m.uid !== uid),
      });
      await deleteDoc(doc(db, "userProfiles", uid));
    } catch (e) {
      message.error(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        {t("team")}
      </Typography.Title>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} md={8}>
          <Card size="small">
            <Statistic title={t("firmName")} value={firm?.name ?? ""} loading={!firm} />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card size="small">
            <Statistic title={t("members")} value={members.length} loading={!firm} />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card size="small">
            <Statistic
              title={t("yourRole")}
              value={me?.role === "Admin" ? t("admin") : t("member")}
              loading={!me}
            />
          </Card>
        </Col>
      </Row>
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={8}>
          <Card size="small" title={t("inviteCodeLabel")}>
            <Typography.Title level={2} copyable={false} style={{ letterSpacing: 6, margin: "8px 0 16px", fontFamily: "monospace" }}>
              {firm?.inviteCode}
            </Typography.Title>
            <Button icon={<CopyOutlined />} onClick={copyCode} block>
              {t("copyCode")}
            </Button>
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card size="small" title={t("teamMembers")}>
            <List
              loading={!firm}
              dataSource={members}
              renderItem={(m) => (
                <List.Item
                  actions={
                    isAdmin && m.uid !== firm?.adminId && m.uid !== me?.id
                      ? [
                          <Popconfirm
                            key="rm"
                            title={t("removeMember")}
                            okText={t("delete")}
                            cancelText={t("cancel")}
                            onConfirm={() => removeMember(m.uid)}
                          >
                            <Button type="text" danger icon={<DeleteOutlined />} aria-label={t("removeMember")} />
                          </Popconfirm>,
                        ]
                      : []
                  }
                >
                  <List.Item.Meta
                    avatar={<CustomAvatar name={m.email} size="large" />}
                    title={
                      <>
                        {m.email} {m.uid === me?.id && <Text type="secondary">({t("you")})</Text>}
                      </>
                    }
                    description={`${t("joined")} ${dayjs(m.joinedAt).format("MMM D, YYYY")}`}
                  />
                  <Tag color={m.role === "Admin" ? "gold" : "default"} icon={m.role === "Admin" ? <CrownOutlined /> : undefined}>
                    {m.role === "Admin" ? t("admin") : t("member")}
                  </Tag>
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </>
  );
}
