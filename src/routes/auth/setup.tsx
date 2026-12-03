import { useT } from "@/components/use-t";
import { newId, newInviteCode } from "@/lib/db";
import { db } from "@/lib/firebase";
import type { Firm, Member } from "@/lib/types";
import { authReady, loadProfile } from "@/providers/session";
import { useLogout } from "@refinedev/core";
import { ArrowLeftOutlined, BankOutlined, TeamOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Form, Input, Space, Spin, Typography } from "antd";
import type { User } from "firebase/auth";
import { arrayUnion, collection, doc, getDocs, query, setDoc, updateDoc, where } from "firebase/firestore";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { AuthShell } from ".";

type Mode = "choose" | "create" | "join";

/** After sign-up: create a new firm or join one with an invite code. */
export function FirmSetupPage() {
  const t = useT();
  const navigate = useNavigate();
  const { mutate: logout } = useLogout();
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [mode, setMode] = useState<Mode>("choose");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const u = await authReady();
      if (!alive) return;
      if (!u) return navigate("/login", { replace: true });
      const profile = await loadProfile(true).catch(() => null);
      if (!alive) return;
      if (profile?.firmId) return navigate("/", { replace: true });
      setUser(u);
    })();
    return () => {
      alive = false;
    };
  }, [navigate]);

  if (!user) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <Spin size="large" />
      </div>
    );
  }

  const member = (role: Member["role"]): Member => ({
    uid: user.uid,
    email: user.email ?? "",
    role,
    joinedAt: new Date().toISOString(),
  });

  const done = async () => {
    await loadProfile(true);
    window.location.assign("/");
  };

  const createFirm = async ({ name }: { name: string }) => {
    setBusy(true);
    setError("");
    try {
      const firmId = "firm_" + newId();
      const firm: Firm = {
        id: firmId,
        name: name.trim(),
        inviteCode: newInviteCode(),
        adminId: user.uid,
        members: [member("Admin")],
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, "firms", firmId), firm);
      await setDoc(doc(db, "userProfiles", user.uid), { uid: user.uid, email: user.email, firmId, role: "Admin" });
      await done();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const joinFirm = async ({ code }: { code: string }) => {
    setBusy(true);
    setError("");
    try {
      const snap = await getDocs(query(collection(db, "firms"), where("inviteCode", "==", code.trim().toUpperCase())));
      if (snap.empty) {
        setError(t("invalidInviteCode"));
        setBusy(false);
        return;
      }
      const firm = snap.docs[0].data() as Firm;
      if (firm.members?.some((m) => m.uid === user.uid)) {
        setError(t("alreadyMember"));
        setBusy(false);
        return;
      }
      await updateDoc(doc(db, "firms", firm.id), { members: arrayUnion(member("Member")) });
      await setDoc(doc(db, "userProfiles", user.uid), { uid: user.uid, email: user.email, firmId: firm.id, role: "Member" });
      await done();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setBusy(false);
    }
  };

  const back = (
    <Button
      type="link"
      icon={<ArrowLeftOutlined />}
      onClick={() => {
        setMode("choose");
        setError("");
      }}
      style={{ padding: 0, marginTop: 16 }}
    >
      {t("back")}
    </Button>
  );

  return (
    <AuthShell
      title={mode === "create" ? t("createYourFirm") : mode === "join" ? t("joinFirm") : t("setupWorkspace")}
      subtitle={mode === "create" ? t("workspaceName") : mode === "join" ? t("inviteCodeShared") : t("createOrJoin")}
    >
      {error && <Alert type="error" message={error} showIcon style={{ marginBottom: 16 }} />}

      {mode === "choose" && (
        <Space direction="vertical" size="middle" style={{ width: "100%" }}>
          <ChoiceCard icon={<BankOutlined />} title={t("createNewFirm")} text={t("startNewWorkspace")} onClick={() => setMode("create")} />
          <ChoiceCard icon={<TeamOutlined />} title={t("joinExistingFirm")} text={t("enterInviteCode")} onClick={() => setMode("join")} />
          <Button type="link" block onClick={() => logout()}>
            {t("signOut")}
          </Button>
        </Space>
      )}

      {mode === "create" && (
        <Form layout="vertical" requiredMark={false} onFinish={createFirm}>
          <Form.Item name="name" label={t("firmName")} rules={[{ required: true, whitespace: true, message: t("enterFirmName") }]}>
            <Input size="large" placeholder={t("firmNamePlaceholder")} />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={busy}>
            {t("createFirm")}
          </Button>
          {back}
        </Form>
      )}

      {mode === "join" && (
        <Form layout="vertical" requiredMark={false} onFinish={joinFirm}>
          <Form.Item name="code" label={t("inviteCode")} rules={[{ required: true, whitespace: true, message: t("enterInviteCodeMsg") }]}>
            <Input size="large" placeholder="ABC123" style={{ textTransform: "uppercase", letterSpacing: 4, fontFamily: "monospace" }} />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={busy}>
            {t("joinFirmBtn")}
          </Button>
          {back}
        </Form>
      )}
    </AuthShell>
  );
}

function ChoiceCard({ icon, title, text, onClick }: { icon: React.ReactNode; title: string; text: string; onClick: () => void }) {
  return (
    <Card hoverable size="small" onClick={onClick}>
      <Space align="start" size="middle">
        <span style={{ fontSize: 24, color: "#1677ff" }}>{icon}</span>
        <div>
          <Typography.Text strong>{title}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{text}</Typography.Text>
        </div>
      </Space>
    </Card>
  );
}
