import { useNewParam } from "@/components/shell";
import { Card, Chip, EmptyState, IconTile, InkButton, PageHeader, PageSearch, matchesQuery } from "@/components/ui";
import { useST } from "@/components/use-t";
import { fmtDate } from "@/lib/invoices";
import {
  AUTO_FIELDS,
  MAX_TEMPLATE,
  TEMPLATE_CATEGORIES,
  catLabel,
  deleteTemplateFile,
  downloadBlob,
  findFields,
  loadTemplateFile,
  saveTemplateFile,
  templateError,
  type Template,
} from "@/lib/templates";
import type { Identity } from "@/providers/auth-provider";
import { dataProvider } from "@/providers/data-provider";
import { useGetIdentity, useInvalidate, useList, useUpdate } from "@refinedev/core";
import { App, Button, Collapse, Form, Input, Modal, Popconfirm, Segmented, Select, Space, Tooltip, Upload } from "antd";
import { Copy, Download, FileText, LayoutTemplate, Pencil, Trash2, UploadCloud, Wand2 } from "lucide-react";
import { useState } from "react";
import { FillModal } from "./fill-modal";

const all = { pagination: { mode: "off" as const } };

export function TemplatesPage() {
  const tp = useST("templates");
  const c = useST("common");
  const { message } = App.useApp();
  const invalidate = useInvalidate();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [filling, setFilling] = useState<Template | null>(null);
  useNewParam(() => setUploading(true));

  const templates = useList<Template>({ resource: "templates", ...all, sorters: [{ field: "name", order: "asc" }] });
  const list = templates.result?.data ?? [];
  const usedCats = TEMPLATE_CATEGORIES.filter((x) => list.some((t) => t.category === x));
  const shown = list.filter((t) => (cat === "all" || t.category === cat) && matchesQuery(q, t.name, t.description, t.fileName));

  const downloadOriginal = async (t: Template) => {
    try {
      const buf = await loadTemplateFile(t);
      downloadBlob(new Blob([buf]), t.fileName);
    } catch (e) {
      console.error(e);
      message.error(tp("loadFailed"));
    }
  };

  const remove = async (t: Template) => {
    try {
      await deleteTemplateFile(t);
      await dataProvider.deleteOne({ resource: "templates", id: t.id });
      await invalidate({ resource: "templates", invalidates: ["list"] });
      message.success(tp("deleted"));
    } catch {
      message.error(tp("deleteFailed"));
    }
  };

  return (
    <>
      <PageHeader
        icon={<LayoutTemplate size={26} />}
        tone="violet"
        title={tp("templates")}
        subtitle={tp("subtitle")}
        extra={
          <InkButton icon={<UploadCloud size={18} />} onClick={() => setUploading(true)}>
            {tp("upload")}
          </InkButton>
        }
      />

      <FieldGuide />

      {list.length > 0 && (
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", margin: "20px 0 16px" }}>
          {usedCats.length > 1 && (
            <Segmented
              value={cat}
              onChange={(v) => setCat(v as string)}
              options={[{ value: "all", label: c("all") }, ...usedCats.map((x) => ({ value: x, label: tp(catLabel(x)) }))]}
            />
          )}
          <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
            <PageSearch value={q} onChange={setQ} />
          </div>
        </div>
      )}

      {!templates.query.isLoading && list.length === 0 ? (
        <Card style={{ marginTop: 20 }}>
          <EmptyState
            icon={<LayoutTemplate size={28} />}
            tone="violet"
            title={tp("emptyTitle")}
            text={tp("emptyText")}
            action={
              <InkButton icon={<UploadCloud size={18} />} onClick={() => setUploading(true)}>
                {tp("upload")}
              </InkButton>
            }
          />
        </Card>
      ) : (
        <div className="lx-grid cols-auto">
          {shown.map((t) => {
            const auto = t.fields.filter((f) => (AUTO_FIELDS as readonly string[]).includes(f)).length;
            return (
              <Card key={t.id} padding={20} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <IconTile icon={<FileText size={20} />} tone="blue" size={42} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 16, wordBreak: "break-word" }}>{t.name}</div>
                    <div style={{ marginTop: 4 }}>
                      <Chip tone="violet">{tp(catLabel(t.category))}</Chip>
                    </div>
                  </div>
                </div>
                {t.description && <div style={{ color: "var(--lx-text-2)", fontSize: 14 }}>{t.description}</div>}
                <div style={{ fontSize: 13, color: "var(--lx-text-3)" }}>
                  {tp("fieldsSummary", { total: t.fields.length, auto })} · {fmtDate(t.uploadedAt)}
                </div>
                <div style={{ display: "flex", gap: 6, marginTop: "auto", flexWrap: "wrap" }}>
                  <Button type="primary" icon={<Wand2 size={15} />} onClick={() => setFilling(t)}>
                    {tp("fillIn")}
                  </Button>
                  <Tooltip title={tp("downloadOriginal")}>
                    <Button icon={<Download size={15} />} aria-label={tp("downloadOriginal")} onClick={() => downloadOriginal(t)} />
                  </Tooltip>
                  <Tooltip title={c("edit")}>
                    <Button icon={<Pencil size={15} />} aria-label={c("edit")} onClick={() => setEditing(t)} />
                  </Tooltip>
                  <Popconfirm
                    title={tp("deleteTitle")}
                    okText={c("delete")}
                    cancelText={c("cancel")}
                    okButtonProps={{ danger: true }}
                    onConfirm={() => remove(t)}
                  >
                    <Button danger icon={<Trash2 size={15} />} aria-label={c("delete")} />
                  </Popconfirm>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <UploadModal open={uploading} onClose={() => setUploading(false)} />
      <EditModal template={editing} onClose={() => setEditing(null)} />
      <FillModal template={filling} onClose={() => setFilling(null)} />
    </>
  );
}

/** The list of markers the CRM fills in automatically, with copy buttons. */
function FieldGuide() {
  const tp = useST("templates");
  const { message } = App.useApp();
  const copy = async (k: string) => {
    try {
      await navigator.clipboard.writeText(`{${k}}`);
      message.success(tp("copied", { marker: `{${k}}` }));
    } catch {
      /* clipboard blocked: the marker is visible anyway */
    }
  };
  return (
    <Collapse
      bordered={false}
      style={{ background: "var(--lx-surface)", borderRadius: 16, border: "1px solid var(--lx-border)" }}
      items={[
        {
          key: "guide",
          label: <span style={{ fontWeight: 600 }}>{tp("guideTitle")}</span>,
          children: (
            <>
              <p style={{ marginTop: 0, color: "var(--lx-text-2)" }}>{tp("guideText")}</p>
              <div className="lx-field-grid">
                {AUTO_FIELDS.map((k) => (
                  <button key={k} type="button" className="lx-field-chip" onClick={() => copy(k)} title={tp("copy")}>
                    <code>{`{${k}}`}</code>
                    <span>{tp(`fld_${k}`)}</span>
                    <Copy size={13} />
                  </button>
                ))}
              </div>
              <p style={{ marginBottom: 0, color: "var(--lx-text-2)" }}>{tp("guideOther")}</p>
            </>
          ),
        },
      ]}
    />
  );
}

interface UploadValues {
  name: string;
  category: string;
  description: string;
}

function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const tp = useST("templates");
  const c = useST("common");
  const { message } = App.useApp();
  const invalidate = useInvalidate();
  const { data: me } = useGetIdentity<Identity>();
  const [form] = Form.useForm<UploadValues>();
  const [file, setFile] = useState<{ file: File; buf: ArrayBuffer; fields: string[] } | null>(null);
  const [saving, setSaving] = useState(false);

  const pick = async (f: File) => {
    if (!f.name.toLowerCase().endsWith(".docx")) {
      message.error(tp("onlyDocx"));
      return;
    }
    if (f.size > MAX_TEMPLATE) {
      message.error(tp("tooLarge"));
      return;
    }
    const buf = await f.arrayBuffer();
    try {
      const fields = findFields(buf);
      setFile({ file: f, buf, fields });
      if (!form.getFieldValue("name")) form.setFieldValue("name", f.name.replace(/\.docx$/i, ""));
    } catch (e) {
      Modal.error({ title: tp("brokenMarkers"), content: templateError(e) });
    }
  };

  const save = async () => {
    if (!file) {
      message.error(tp("chooseFile"));
      return;
    }
    const v = await form.validateFields();
    setSaving(true);
    let id = "";
    try {
      const { data } = await dataProvider.create<Template>({
        resource: "templates",
        variables: {
          name: v.name.trim(),
          category: v.category,
          description: (v.description ?? "").trim(),
          fileName: file.file.name,
          size: file.file.size,
          fields: file.fields,
          chunks: 0,
          uploadedBy: me?.email ?? "",
          uploadedAt: new Date().toISOString(),
        },
      });
      id = String(data.id);
      const chunks = await saveTemplateFile(id, file.buf);
      await dataProvider.update({ resource: "templates", id, variables: { chunks } });
      await invalidate({ resource: "templates", invalidates: ["list"] });
      message.success(tp("uploaded"));
      close();
    } catch (e) {
      console.error(e);
      if (id) await dataProvider.deleteOne({ resource: "templates", id }).catch(() => undefined);
      message.error(tp("uploadFailed"));
    } finally {
      setSaving(false);
    }
  };

  const close = () => {
    setFile(null);
    form.resetFields();
    onClose();
  };

  return (
    <Modal
      open={open}
      title={tp("upload")}
      onCancel={close}
      onOk={save}
      okText={tp("save")}
      cancelText={c("cancel")}
      confirmLoading={saving}
      destroyOnHidden
      width={600}
    >
      <Upload.Dragger
        accept=".docx"
        showUploadList={false}
        beforeUpload={(f) => {
          void pick(f);
          return false;
        }}
        style={{ marginBottom: 16 }}
      >
        <p style={{ margin: "8px 0", color: "var(--lx-text-2)" }}>
          <UploadCloud size={32} strokeWidth={1.5} />
        </p>
        <p className="ant-upload-text">{file ? file.file.name : tp("dropDocx")}</p>
        <p className="ant-upload-hint">
          {file ? tp("foundFields", { count: file.fields.length }) : tp("dropHint")}
        </p>
      </Upload.Dragger>
      {file && file.fields.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
          {file.fields.map((f) => (
            <Chip key={f} tone={(AUTO_FIELDS as readonly string[]).includes(f) ? "green" : "amber"}>
              {`{${f}}`}
            </Chip>
          ))}
        </div>
      )}
      <Form form={form} layout="vertical" requiredMark={false} initialValues={{ category: "Contracts" }}>
        <Form.Item label={c("name")} name="name" rules={[{ required: true, whitespace: true, message: tp("nameRequired") }]}>
          <Input />
        </Form.Item>
        <Form.Item label={tp("category")} name="category">
          <Select options={TEMPLATE_CATEGORIES.map((x) => ({ value: x, label: tp(catLabel(x)) }))} />
        </Form.Item>
        <Form.Item label={c("description")} name="description">
          <Input.TextArea rows={2} placeholder={tp("descriptionPlaceholder")} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

function EditModal({ template, onClose }: { template: Template | null; onClose: () => void }) {
  const tp = useST("templates");
  const c = useST("common");
  const [form] = Form.useForm<UploadValues>();
  const { mutateAsync, mutation } = useUpdate();

  const save = async () => {
    const v = await form.validateFields();
    await mutateAsync({
      resource: "templates",
      id: template!.id,
      values: { name: v.name.trim(), category: v.category, description: (v.description ?? "").trim() },
      successNotification: { message: tp("saved"), type: "success" },
    });
    onClose();
  };

  return (
    <Modal
      open={!!template}
      title={tp("editTitle")}
      onCancel={onClose}
      onOk={save}
      okText={c("save")}
      cancelText={c("cancel")}
      confirmLoading={mutation.isPending}
      destroyOnHidden
      afterOpenChange={(o) => o && template && form.setFieldsValue(template)}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item label={c("name")} name="name" rules={[{ required: true, whitespace: true, message: tp("nameRequired") }]}>
          <Input />
        </Form.Item>
        <Form.Item label={tp("category")} name="category">
          <Select options={TEMPLATE_CATEGORIES.map((x) => ({ value: x, label: tp(catLabel(x)) }))} />
        </Form.Item>
        <Form.Item label={c("description")} name="description">
          <Input.TextArea rows={2} />
        </Form.Item>
      </Form>
      <Space style={{ color: "var(--lx-text-3)", fontSize: 13 }}>{tp("replaceHint")}</Space>
    </Modal>
  );
}
