import { useT } from "@/components/use-t";
import { languages, useChangeLocale, useLocale, type Locale } from "@/i18n";
import { useForgotPassword, useLogin, useRegister } from "@refinedev/core";
import { GlobalOutlined, LockOutlined, MailOutlined } from "@ant-design/icons";
import { Button, Card, Form, Input, Layout, Select, Space, theme, Typography } from "antd";
import type { ReactNode } from "react";
import { Link } from "react-router";

type Credentials = { email: string; password: string };

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const { token } = theme.useToken();
  const locale = useLocale();
  const changeLocale = useChangeLocale();
  const t = useT();
  return (
    <Layout
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        background: token.colorBgLayout,
      }}
    >
      <Space direction="vertical" align="center" size="large" style={{ width: "100%", maxWidth: 420 }}>
        <Space align="center" size={10}>
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <Typography.Title level={3} style={{ margin: 0 }}>
            LexCRM
          </Typography.Title>
        </Space>
        <Typography.Text type="secondary">{t("authTagline")}</Typography.Text>
        <Card style={{ width: "100%" }} styles={{ body: { padding: 32 } }}>
          <Typography.Title level={4} style={{ marginTop: 0, textAlign: "center", color: token.colorPrimary }}>
            {title}
          </Typography.Title>
          {subtitle && (
            <Typography.Paragraph type="secondary" style={{ textAlign: "center" }}>
              {subtitle}
            </Typography.Paragraph>
          )}
          {children}
        </Card>
        <Select<Locale>
          value={locale}
          onChange={changeLocale}
          variant="borderless"
          suffixIcon={<GlobalOutlined />}
          options={languages.map((l) => ({ value: l.id, label: l.name }))}
        />
      </Space>
    </Layout>
  );
}

function EmailField() {
  const t = useT();
  return (
    <Form.Item
      name="email"
      label={t("email")}
      rules={[
        { required: true, message: t("fillAllFields") },
        { type: "email", message: t("invalidEmail") },
      ]}
    >
      <Input size="large" prefix={<MailOutlined />} placeholder={t("emailPlaceholder")} autoComplete="email" />
    </Form.Item>
  );
}

function PasswordField({ autoComplete }: { autoComplete: string }) {
  const t = useT();
  return (
    <Form.Item
      name="password"
      label={t("password")}
      rules={[
        { required: true, message: t("fillAllFields") },
        { min: 6, message: t("passwordMinLength") },
      ]}
    >
      <Input.Password size="large" prefix={<LockOutlined />} placeholder={t("passwordPlaceholder")} autoComplete={autoComplete} />
    </Form.Item>
  );
}

export function LoginPage() {
  const t = useT();
  const { mutate: login, isPending } = useLogin<Credentials>();
  return (
    <AuthShell title={t("welcomeBack")}>
      <Form layout="vertical" requiredMark={false} onFinish={(v: Credentials) => login(v)}>
        <EmailField />
        <PasswordField autoComplete="current-password" />
        <div style={{ textAlign: "end", marginTop: -8, marginBottom: 16 }}>
          <Link to="/forgot-password">{t("forgotPassword")}</Link>
        </div>
        <Button type="primary" htmlType="submit" size="large" block loading={isPending}>
          {t("signIn")}
        </Button>
      </Form>
      <Typography.Paragraph style={{ textAlign: "center", marginTop: 24, marginBottom: 0 }}>
        {t("noAccount")} <Link to="/register">{t("signUp")}</Link>
      </Typography.Paragraph>
    </AuthShell>
  );
}

export function RegisterPage() {
  const t = useT();
  const { mutate: register, isPending } = useRegister<Credentials>();
  return (
    <AuthShell title={t("createAccount")} subtitle={t("getStarted")}>
      <Form layout="vertical" requiredMark={false} onFinish={(v: Credentials) => register(v)}>
        <EmailField />
        <PasswordField autoComplete="new-password" />
        <Button type="primary" htmlType="submit" size="large" block loading={isPending}>
          {t("signUp")}
        </Button>
      </Form>
      <Typography.Paragraph style={{ textAlign: "center", marginTop: 24, marginBottom: 0 }}>
        {t("haveAccount")} <Link to="/login">{t("signIn")}</Link>
      </Typography.Paragraph>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const t = useT();
  const { mutate: forgot, isPending } = useForgotPassword<{ email: string }>();
  return (
    <AuthShell title={t("resetPassword")} subtitle={t("weWillSendReset")}>
      <Form layout="vertical" requiredMark={false} onFinish={(v: { email: string }) => forgot(v)}>
        <EmailField />
        <Button type="primary" htmlType="submit" size="large" block loading={isPending}>
          {t("sendResetEmail")}
        </Button>
      </Form>
      <Typography.Paragraph style={{ textAlign: "center", marginTop: 24, marginBottom: 0 }}>
        <Link to="/login">{t("backToSignIn")}</Link>
      </Typography.Paragraph>
    </AuthShell>
  );
}
