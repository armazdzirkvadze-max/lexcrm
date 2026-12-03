import { useColorMode } from "@/components/color-mode";
import { Card, PageHeader } from "@/components/ui";
import { useST } from "@/components/use-t";
import { languages, useChangeLocale, useLocale, type Locale } from "@/i18n";
import { LOGO_MAX_BYTES, LOGO_TYPES, fullProfile, useFirm } from "@/lib/firm";
import type { FirmProfile } from "@/lib/types";
import { Alert, App, Button, Col, Form, Input, InputNumber, Popconfirm, Row, Segmented, Select, Spin, Upload } from "antd";
import { ImageUp, Moon, Settings, Sun, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

/** Logo: uploads straight away (no need to press Save). */
function LogoCard() {
  const s = useST("settings");
  const { message } = App.useApp();
  const { isAdmin, profile, uploadLogo, removeLogo } = useFirm();
  const [busy, setBusy] = useState(false);

  const pick = async (file: File) => {
    if (!LOGO_TYPES.includes(file.type)) {
      message.error(s("logoWrongType"));
      return;
    }
    if (file.size > LOGO_MAX_BYTES) {
      message.error(s("logoTooBig"));
      return;
    }
    setBusy(true);
    try {
      await uploadLogo(file);
      message.success(s("logoSaved"));
    } catch (e) {
      console.error(e);
      message.error(s("logoFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={s("logo")}>
      <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        <div className="lx-logo-box">
          {profile.logoUrl ? (
            <img src={profile.logoUrl} alt={s("logo")} />
          ) : (
            <span style={{ color: "var(--lx-text-3)", fontSize: 13 }}>{s("noLogo")}</span>
          )}
        </div>
        <div style={{ flex: "1 1 260px" }}>
          <p style={{ color: "var(--lx-text-2)", marginTop: 0 }}>{s("logoHint")}</p>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Upload
              accept={LOGO_TYPES.join(",")}
              showUploadList={false}
              disabled={!isAdmin || busy}
              beforeUpload={(file) => {
                void pick(file);
                return false;
              }}
            >
              <Button icon={<ImageUp size={16} />} loading={busy} disabled={!isAdmin}>
                {profile.logoUrl ? s("replaceLogo") : s("uploadLogo")}
              </Button>
            </Upload>
            {profile.logoUrl && (
              <Popconfirm
                title={s("removeLogo")}
                description={s("removeLogoMsg")}
                disabled={!isAdmin}
                onConfirm={() => removeLogo().catch(() => message.error(s("logoFailed")))}
              >
                <Button danger icon={<Trash2 size={16} />} disabled={!isAdmin}>
                  {s("removeLogo")}
                </Button>
              </Popconfirm>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}

export function SettingsPage() {
  const s = useST("settings");
  const sh = useST("shell");
  const { message } = App.useApp();
  const { firm, loading, isAdmin, profile, saveProfile } = useFirm();
  const [form] = Form.useForm<FirmProfile>();
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const locale = useLocale();
  const changeLocale = useChangeLocale();
  const { mode, setMode } = useColorMode();

  // Load saved values once the firm arrives (and again after a change elsewhere, if untouched).
  useEffect(() => {
    if (firm && !dirty) form.setFieldsValue(profile);
  }, [firm]);

  const save = async () => {
    const v = await form.validateFields();
    setSaving(true);
    try {
      // Trim text so stray spaces don't print on invoices.
      const clean = Object.fromEntries(
        Object.entries(fullProfile(v)).map(([k, x]) => [k, typeof x === "string" ? x.trim() : x]),
      ) as unknown as FirmProfile;
      clean.iban = clean.iban.replace(/\s+/g, "").toUpperCase();
      clean.swift = clean.swift.replace(/\s+/g, "").toUpperCase();
      clean.termDays = clean.termDays ?? 14;
      clean.vatRate = clean.vatRate ?? 18;
      // The logo is saved by its own upload button, not by this form.
      const { logoUrl: _u, logoPath: _p, ...fields } = clean;
      await saveProfile(fields);
      form.setFieldsValue(clean);
      setDirty(false);
      message.success(s("saved"));
    } catch (e) {
      console.error(e);
      message.error(s("saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spin style={{ display: "block", margin: "80px auto" }} />;

  return (
    <>
      <PageHeader
        icon={<Settings size={26} />}
        tone="gray"
        title={s("settings")}
        subtitle={firm?.name}
        extra={
          isAdmin && (
            <Button type="primary" size="large" loading={saving} disabled={!dirty} onClick={save}>
              {s("save")}
            </Button>
          )
        }
      />

      {!isAdmin && <Alert type="info" showIcon message={s("adminOnly")} style={{ marginBottom: 20 }} />}

      <Form
        form={form}
        layout="vertical"
        disabled={!isAdmin}
        requiredMark={false}
        onValuesChange={() => setDirty(true)}
        style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 980 }}
      >
        <LogoCard />
        <Card title={s("firmDetails")}>
          <p style={{ color: "var(--lx-text-2)", marginTop: 0 }}>{s("firmDetailsHint")}</p>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item label={s("legalName")} name="legalName" extra={s("legalNameHint")}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label={s("legalNameEn")} name="legalNameEn">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item
                label={s("idCode")}
                name="idCode"
                rules={[{ pattern: /^\d{9}$|^\d{11}$/, message: s("idCodeInvalid") }]}
              >
                <Input inputMode="numeric" maxLength={11} />
              </Form.Item>
            </Col>
            <Col xs={0} md={12} />
            <Col xs={24} md={12}>
              <Form.Item label={s("address")} name="address">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item label={s("addressEn")} name="addressEn">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label={s("phone")} name="phone">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label={s("email")} name="email" rules={[{ type: "email", message: s("emailInvalid") }]}>
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={8}>
              <Form.Item label={s("website")} name="website">
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title={s("bankDetails")}>
          <Row gutter={16}>
            <Col xs={24} md={8}>
              <Form.Item label={s("bankName")} name="bankName">
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={10}>
              <Form.Item
                label="IBAN"
                name="iban"
                rules={[{ pattern: /^\s*[A-Za-z]{2}\d{2}[A-Za-z0-9\s]{10,30}\s*$/, message: s("ibanInvalid") }]}
              >
                <Input />
              </Form.Item>
            </Col>
            <Col xs={24} md={6}>
              <Form.Item label="SWIFT / BIC" name="swift">
                <Input />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        <Card title={s("invoiceDefaults")}>
          <Row gutter={16}>
            <Col xs={12} md={6}>
              <Form.Item label={s("termDays")} name="termDays">
                <InputNumber min={0} max={365} style={{ width: "100%" }} />
              </Form.Item>
            </Col>
            <Col xs={12} md={6}>
              <Form.Item label={s("defaultVat")} name="vatRate">
                <Select
                  options={[
                    { value: 18, label: "18%" },
                    { value: 0, label: s("noVat") },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item label={s("footer")} name="footer" extra={s("footerHint")}>
                <Input.TextArea rows={3} />
              </Form.Item>
            </Col>
          </Row>
        </Card>
      </Form>

      <Card title={s("preferences")} style={{ marginTop: 20, maxWidth: 980 }}>
        <Row gutter={[24, 16]}>
          <Col xs={24} md={12}>
            <div style={{ marginBottom: 8, color: "var(--lx-text-2)" }}>{s("language")}</div>
            <Select
              value={locale}
              style={{ width: "100%", maxWidth: 280 }}
              options={languages.map((l) => ({ value: l.id, label: l.name }))}
              onChange={(v) => changeLocale(v as Locale)}
            />
          </Col>
          <Col xs={24} md={12}>
            <div style={{ marginBottom: 8, color: "var(--lx-text-2)" }}>{s("theme")}</div>
            <Segmented
              value={mode}
              onChange={(v) => setMode(v as "light" | "dark")}
              options={[
                { value: "light", label: sh("light"), icon: <Sun size={14} /> },
                { value: "dark", label: sh("dark"), icon: <Moon size={14} /> },
              ]}
            />
          </Col>
        </Row>
      </Card>
    </>
  );
}
