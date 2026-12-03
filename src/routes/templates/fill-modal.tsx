import { Chip } from "@/components/ui";
import { useST, useT } from "@/components/use-t";
import { uploadFile } from "@/lib/documents";
import { useFirm } from "@/lib/firm";
import { today } from "@/lib/invoices";
import {
  AUTO_FIELDS,
  CATEGORY_DOC_TAG,
  autoValues,
  downloadBlob,
  fill,
  loadTemplateFile,
  safeName,
  templateError,
  type Template,
} from "@/lib/templates";
import type { Case, Client } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { useCreate, useGetIdentity, useList } from "@refinedev/core";
import { Alert, App, Button, Col, Form, Input, Modal, Row, Select, Spin } from "antd";
import { Download, FolderInput } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const all = { pagination: { mode: "off" as const } };
const isAuto = (k: string) => (AUTO_FIELDS as readonly string[]).includes(k);

/** Pick a matter (or a client), check the values, then download or save the filled Word file. */
export function FillModal({ template, onClose }: { template: Template | null; onClose: () => void }) {
  const tp = useST("templates");
  const c = useST("common");
  const t = useT();
  const { message } = App.useApp();
  const { data: me } = useGetIdentity<Identity>();
  const { profile } = useFirm();
  const { mutateAsync: create } = useCreate();
  const [form] = Form.useForm<Record<string, string>>();
  const [buf, setBuf] = useState<ArrayBuffer | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [caseId, setCaseId] = useState<string>();
  const [clientId, setClientId] = useState<string>();
  const [fileName, setFileName] = useState("");
  const [busy, setBusy] = useState<"download" | "save" | null>(null);

  const cases = useList<Case>({ resource: "cases", ...all, sorters: [{ field: "title", order: "asc" }] });
  const clients = useList<Client>({ resource: "clients", ...all, sorters: [{ field: "name", order: "asc" }] });
  const matter = cases.result?.data.find((x) => x.id === caseId);
  const client = clients.result?.data.find((x) => x.id === (matter?.clientId || clientId));

  const fields = useMemo(() => {
    const f = template?.fields ?? [];
    // Markers the user must type first, then the automatic ones.
    return [...f.filter((k) => !isAuto(k)), ...f.filter(isAuto)];
  }, [template]);

  // Load the .docx when the window opens.
  useEffect(() => {
    if (!template) return;
    setBuf(null);
    setLoadError(false);
    setCaseId(undefined);
    setClientId(undefined);
    form.resetFields();
    loadTemplateFile(template)
      .then(setBuf)
      .catch((e) => {
        console.error(e);
        setLoadError(true);
      });
  }, [template, form]);

  // Choosing a matter or client refills the automatic fields (typed fields are kept).
  useEffect(() => {
    if (!template) return;
    const auto = autoValues({ client, matter, profile, userEmail: me?.email, t });
    form.setFieldsValue(Object.fromEntries(fields.filter(isAuto).map((k) => [k, auto[k] ?? ""])));
    setFileName(safeName([template.name, client?.name || matter?.title, today()].filter(Boolean).join(" - ")));
     
  }, [template, buf, matter?.id, client?.id, profile.legalName, me?.email]);

  const values = Form.useWatch([], form) ?? {};
  const empty = fields.filter((k) => !String(values[k] ?? "").trim()).length;

  const build = () => {
    const v = form.getFieldsValue(true) as Record<string, string>;
    return fill(buf!, Object.fromEntries(fields.map((k) => [k, v[k] ?? ""])));
  };
  const outName = () => `${safeName(fileName) || safeName(template!.name)}.docx`;

  const download = () => {
    setBusy("download");
    try {
      downloadBlob(build(), outName());
    } catch (e) {
      Modal.error({ title: tp("fillFailed"), content: templateError(e) });
    }
    setBusy(null);
  };

  const saveToMatter = async () => {
    if (!matter || !me?.firmId) return;
    setBusy("save");
    try {
      const file = new File([build()], outName(), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
      const values = await uploadFile(file, {
        firmId: me.firmId,
        caseId: matter.id,
        tag: CATEGORY_DOC_TAG[template!.category] ?? "General",
        uploadedBy: me.email,
      });
      await create({ resource: "documents", values, successNotification: false });
      await create({
        resource: "caseNotes",
        values: {
          caseId: matter.id,
          text: `${t("uploadedDocument")}: ${file.name}`,
          type: "activity",
          isPrivate: false,
          author: me.email,
          createdAt: new Date().toISOString(),
        },
        successNotification: false,
      });
      message.success(tp("savedToMatter", { matter: matter.title }));
      onClose();
    } catch (e) {
      console.error(e);
      message.error(tp("saveToMatterFailed"));
    }
    setBusy(null);
  };

  return (
    <Modal
      open={!!template}
      title={template ? `${tp("fillIn")} · ${template.name}` : ""}
      onCancel={onClose}
      width={760}
      destroyOnHidden
      footer={
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
          <Button onClick={onClose}>{c("cancel")}</Button>
          <Button icon={<Download size={15} />} disabled={!buf} loading={busy === "download"} onClick={download}>
            {tp("downloadWord")}
          </Button>
          <Button
            type="primary"
            icon={<FolderInput size={15} />}
            disabled={!buf || !matter}
            loading={busy === "save"}
            onClick={saveToMatter}
            title={!matter ? tp("pickMatterToSave") : undefined}
          >
            {tp("saveToMatter")}
          </Button>
        </div>
      }
    >
      {loadError ? (
        <Alert type="error" showIcon message={tp("loadFailed")} />
      ) : !buf ? (
        <Spin style={{ display: "block", margin: "40px auto" }} />
      ) : (
        <>
          <Row gutter={12} style={{ marginBottom: 8 }}>
            <Col xs={24} md={14}>
              <div style={{ marginBottom: 6, color: "var(--lx-text-2)" }}>{c("matter")}</div>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={tp("pickMatter")}
                value={caseId}
                onChange={setCaseId}
                style={{ width: "100%" }}
                options={(cases.result?.data ?? []).map((x) => ({ value: x.id, label: x.caseNumber ? `${x.title} (${x.caseNumber})` : x.title }))}
              />
            </Col>
            <Col xs={24} md={10}>
              <div style={{ marginBottom: 6, color: "var(--lx-text-2)" }}>{c("client")}</div>
              <Select
                allowClear
                showSearch
                optionFilterProp="label"
                placeholder={tp("pickClient")}
                disabled={!!matter}
                value={matter?.clientId || clientId}
                onChange={setClientId}
                style={{ width: "100%" }}
                options={(clients.result?.data ?? []).map((x) => ({ value: x.id, label: x.name }))}
              />
            </Col>
          </Row>

          {fields.length === 0 ? (
            <Alert type="info" showIcon message={tp("noFields")} style={{ margin: "16px 0" }} />
          ) : (
            <>
              <div style={{ margin: "16px 0 8px", color: "var(--lx-text-2)" }}>
                {empty ? tp("emptyCount", { count: empty }) : tp("allFilled")}
              </div>
              <div style={{ maxHeight: "46vh", overflowY: "auto", paddingRight: 4 }}>
                <Form form={form} layout="vertical" requiredMark={false}>
                  <Row gutter={12}>
                    {fields.map((k) => (
                      <Col xs={24} md={12} key={k}>
                        <Form.Item
                          name={k}
                          label={
                            <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                              {isAuto(k) ? tp(`fld_${k}`) : k.replace(/_/g, " ")}
                              <Chip tone={isAuto(k) ? "green" : "amber"} style={{ fontSize: 11, padding: "0 6px" }}>
                                {isAuto(k) ? tp("auto") : tp("typeIn")}
                              </Chip>
                            </span>
                          }
                          style={{ marginBottom: 12 }}
                        >
                          {k.includes("description") || k.includes("text") ? <Input.TextArea autoSize={{ minRows: 1, maxRows: 4 }} /> : <Input />}
                        </Form.Item>
                      </Col>
                    ))}
                  </Row>
                </Form>
              </div>
            </>
          )}

          <div style={{ marginTop: 8 }}>
            <div style={{ marginBottom: 6, color: "var(--lx-text-2)" }}>{tp("fileName")}</div>
            <Input value={fileName} onChange={(e) => setFileName(e.target.value)} suffix=".docx" />
          </div>
        </>
      )}
    </Modal>
  );
}
