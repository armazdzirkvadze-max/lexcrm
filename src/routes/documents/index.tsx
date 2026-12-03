import { useNewParam } from "@/components/shell";
import { Card, Chip, IconTile, InkButton, PageHeader, PageSearch, matchesQuery, type Tone } from "@/components/ui";
import { useST, useT } from "@/components/use-t";
import { MAX_FILE, canPreview, fileKind, removeFile, uploadFile, type FileKind } from "@/lib/documents";
import { fmtDate } from "@/lib/invoices";
import { DOC_TAGS, optionKey, type Case, type CaseDocument, type Client } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { fileSize } from "@/utilities";
import { useCreate, useDelete, useGetIdentity, useList, useUpdate } from "@refinedev/core";
import { App, Button, Form, Input, Modal, Popconfirm, Progress, Select, Space, Table, Tooltip, Upload } from "antd";
import {
  Download,
  Eye,
  File,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileType2,
  FolderOpen,
  Pencil,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router";

const all = { pagination: { mode: "off" as const } };

const KIND: Record<FileKind, { icon: ReactNode; tone: Tone }> = {
  pdf: { icon: <FileType2 size={18} />, tone: "red" },
  word: { icon: <FileText size={18} />, tone: "blue" },
  excel: { icon: <FileSpreadsheet size={18} />, tone: "green" },
  image: { icon: <FileImage size={18} />, tone: "amber" },
  other: { icon: <File size={18} />, tone: "gray" },
};

const TAG_TONES: Record<string, Tone> = {
  General: "gray",
  Contract: "violet",
  Claim: "pink",
  Evidence: "amber",
  Invoice: "green",
  Correspondence: "blue",
  "Court Filing": "red",
  Other: "gray",
};

export function DocumentsPage() {
  const d = useST("documents");
  const c = useST("common");
  const t = useT();
  const { message } = App.useApp();
  const [q, setQ] = useState("");
  const [tag, setTag] = useState<string>();
  const [clientId, setClientId] = useState<string>();
  const [caseId, setCaseId] = useState<string>();
  const [uploading, setUploading] = useState(false);
  const [editing, setEditing] = useState<CaseDocument | null>(null);
  const [preview, setPreview] = useState<CaseDocument | null>(null);
  useNewParam(() => setUploading(true));

  const docs = useList<CaseDocument>({ resource: "documents", ...all, sorters: [{ field: "uploadedAt", order: "desc" }] });
  const cases = useList<Case>({ resource: "cases", ...all, sorters: [{ field: "title", order: "asc" }] });
  const clients = useList<Client>({ resource: "clients", ...all, sorters: [{ field: "name", order: "asc" }] });
  const { mutateAsync: remove } = useDelete();

  const C = cases.result?.data ?? [];
  const caseOf = (id: string) => C.find((x) => x.id === id);
  const clientName = (id?: string) => clients.result?.data.find((x) => x.id === id)?.name ?? "";
  const list = docs.result?.data ?? [];

  const rows = list.filter((x) => {
    const cs = caseOf(x.caseId);
    return (
      (!tag || x.tag === tag) &&
      (!caseId || (caseId === "none" ? !x.caseId : x.caseId === caseId)) &&
      (!clientId || cs?.clientId === clientId) &&
      matchesQuery(q, x.name, cs?.title, cs?.caseNumber, clientName(cs?.clientId), t(optionKey(DOC_TAGS, x.tag)))
    );
  });

  const totalSize = list.reduce((s, x) => s + (x.size || 0), 0);

  const del = async (x: CaseDocument) => {
    try {
      await removeFile(x);
      await remove({ resource: "documents", id: x.id, successNotification: { message: d("deleted"), type: "success" } });
    } catch {
      message.error(d("deleteFailed"));
    }
  };

  return (
    <>
      <PageHeader
        icon={<FolderOpen size={26} />}
        tone="blue"
        title={d("documents")}
        subtitle={d("count", { count: list.length, size: fileSize(totalSize) })}
        extra={
          <InkButton icon={<UploadCloud size={18} />} onClick={() => setUploading(true)}>
            {d("upload")}
          </InkButton>
        }
      />

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
        <div style={{ flex: "1 1 260px", maxWidth: 380 }}>
          <PageSearch value={q} onChange={setQ} />
        </div>
        <Select
          allowClear
          placeholder={d("allTypes")}
          value={tag}
          onChange={setTag}
          style={{ minWidth: 170 }}
          options={DOC_TAGS.map((o) => ({ value: o.value, label: t(o.key) }))}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder={d("allClients")}
          value={clientId}
          onChange={(v) => {
            setClientId(v);
            setCaseId(undefined);
          }}
          style={{ minWidth: 190 }}
          options={(clients.result?.data ?? []).map((x) => ({ value: x.id, label: x.name }))}
        />
        <Select
          allowClear
          showSearch
          optionFilterProp="label"
          placeholder={d("allMatters")}
          value={caseId}
          onChange={setCaseId}
          style={{ minWidth: 210 }}
          options={[
            { value: "none", label: d("noMatter") },
            ...C.filter((x) => !clientId || x.clientId === clientId).map((x) => ({ value: x.id, label: x.title })),
          ]}
        />
      </div>

      <Card padding={8}>
        <Table
          dataSource={rows}
          rowKey="id"
          loading={docs.query.isLoading}
          locale={{ emptyText: list.length ? c("nothingHere") : d("empty") }}
          pagination={{ pageSize: 20, hideOnSinglePage: true }}
          scroll={{ x: 900 }}
          onRow={(r) => ({
            onClick: () => (canPreview(r) ? setPreview(r) : window.open(r.downloadURL, "_blank", "noopener")),
            style: { cursor: "pointer" },
          })}
        >
          <Table.Column<CaseDocument>
            title={c("name")}
            render={(_, r) => {
              const k = KIND[fileKind(r)];
              return (
                <div style={{ display: "flex", gap: 12, alignItems: "center", minWidth: 0 }}>
                  <IconTile icon={k.icon} tone={k.tone} size={36} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500, wordBreak: "break-word" }}>{r.name}</div>
                    <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{r.uploadedBy}</div>
                  </div>
                </div>
              );
            }}
          />
          <Table.Column<CaseDocument>
            title={c("matter")}
            render={(_, r) => {
              const cs = caseOf(r.caseId);
              if (!cs) return <span style={{ color: "var(--lx-text-3)" }}>{d("noMatter")}</span>;
              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <Link to={`/matters/${cs.id}`}>{cs.title}</Link>
                  {cs.clientId && <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{clientName(cs.clientId)}</div>}
                </div>
              );
            }}
          />
          <Table.Column<CaseDocument>
            title={d("type")}
            render={(_, r) => <Chip tone={TAG_TONES[r.tag] ?? "gray"}>{t(optionKey(DOC_TAGS, r.tag))}</Chip>}
          />
          <Table.Column<CaseDocument> title={d("size")} align="right" render={(_, r) => fileSize(r.size || 0)} />
          <Table.Column<CaseDocument> title={c("date")} render={(_, r) => fmtDate(r.uploadedAt)} />
          <Table.Column<CaseDocument>
            fixed="right"
            render={(_, r) => (
              <Space size={2} onClick={(e) => e.stopPropagation()}>
                {canPreview(r) && (
                  <Tooltip title={c("open")}>
                    <Button size="small" type="text" icon={<Eye size={15} />} aria-label={c("open")} onClick={() => setPreview(r)} />
                  </Tooltip>
                )}
                <Tooltip title={c("download")}>
                  <Button size="small" type="text" icon={<Download size={15} />} aria-label={c("download")} href={r.downloadURL} target="_blank" rel="noreferrer" />
                </Tooltip>
                <Tooltip title={c("edit")}>
                  <Button size="small" type="text" icon={<Pencil size={15} />} aria-label={c("edit")} onClick={() => setEditing(r)} />
                </Tooltip>
                <Popconfirm
                  title={d("deleteTitle")}
                  description={d("deleteMsg")}
                  okText={c("delete")}
                  cancelText={c("cancel")}
                  okButtonProps={{ danger: true }}
                  onConfirm={() => del(r)}
                >
                  <Button size="small" type="text" danger icon={<Trash2 size={15} />} aria-label={c("delete")} />
                </Popconfirm>
              </Space>
            )}
          />
        </Table>
      </Card>

      <UploadModal open={uploading} onClose={() => setUploading(false)} cases={C} defaultCaseId={caseId !== "none" ? caseId : undefined} />
      <EditModal doc={editing} cases={C} onClose={() => setEditing(null)} />
      <Modal
        open={!!preview}
        onCancel={() => setPreview(null)}
        footer={
          preview && (
            <Button icon={<Download size={15} />} href={preview.downloadURL} target="_blank" rel="noreferrer">
              {c("download")}
            </Button>
          )
        }
        title={preview?.name}
        width="min(1000px, 96vw)"
        destroyOnHidden
        styles={{ body: { padding: 0 } }}
      >
        {preview &&
          (fileKind(preview) === "image" ? (
            <img src={preview.downloadURL} alt={preview.name} style={{ display: "block", maxWidth: "100%", maxHeight: "75vh", margin: "0 auto" }} />
          ) : (
            <iframe src={preview.downloadURL} title={preview.name} style={{ width: "100%", height: "75vh", border: 0 }} />
          ))}
      </Modal>
    </>
  );
}

interface Pending {
  uid: string;
  name: string;
  percent: number;
  status: "uploading" | "done" | "error";
}

function UploadModal({
  open,
  onClose,
  cases,
  defaultCaseId,
}: {
  open: boolean;
  onClose: () => void;
  cases: Case[];
  defaultCaseId?: string;
}) {
  const d = useST("documents");
  const c = useST("common");
  const t = useT();
  const { message } = App.useApp();
  const { data: me } = useGetIdentity<Identity>();
  const { mutateAsync: create } = useCreate();
  const [caseId, setCaseId] = useState<string>("");
  const [tag, setTag] = useState("General");
  const [files, setFiles] = useState<Pending[]>([]);
  const busy = files.some((f) => f.status === "uploading");

  const patch = (uid: string, p: Partial<Pending>) => setFiles((xs) => xs.map((x) => (x.uid === uid ? { ...x, ...p } : x)));

  const send = async (file: File & { uid: string }) => {
    if (!me?.firmId) return;
    if (file.size > MAX_FILE) {
      message.error(d("tooLarge", { name: file.name }));
      return;
    }
    // Read the choices now, so a later change only affects later files.
    const target = caseId;
    const label = tag;
    setFiles((xs) => [...xs, { uid: file.uid, name: file.name, percent: 0, status: "uploading" }]);
    try {
      const values = await uploadFile(file, { firmId: me.firmId, caseId: target, tag: label, uploadedBy: me.email }, (p) =>
        patch(file.uid, { percent: p }),
      );
      await create({ resource: "documents", values, successNotification: false });
      if (target)
        await create({
          resource: "caseNotes",
          values: {
            caseId: target,
            text: `${t("uploadedDocument")}: ${file.name}`,
            type: "activity",
            isPrivate: false,
            author: me.email,
            createdAt: new Date().toISOString(),
          },
          successNotification: false,
        });
      patch(file.uid, { status: "done", percent: 100 });
    } catch (e) {
      console.error(e);
      patch(file.uid, { status: "error" });
    }
  };

  const close = () => {
    if (busy) return;
    const done = files.filter((f) => f.status === "done").length;
    if (done) message.success(d("uploaded", { count: done }));
    setFiles([]);
    onClose();
  };

  return (
    <Modal
      open={open}
      title={d("upload")}
      onCancel={close}
      afterOpenChange={(o) => o && setCaseId(defaultCaseId ?? "")}
      footer={
        <Button type="primary" onClick={close} disabled={busy}>
          {files.length ? c("close") : c("cancel")}
        </Button>
      }
      width={620}
      destroyOnHidden
      maskClosable={!busy}
    >
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <div style={{ flex: "2 1 240px" }}>
          <div style={{ marginBottom: 6, color: "var(--lx-text-2)" }}>{c("matter")}</div>
          <Select
            showSearch
            optionFilterProp="label"
            value={caseId}
            onChange={setCaseId}
            style={{ width: "100%" }}
            options={[{ value: "", label: d("noMatter") }, ...cases.map((x) => ({ value: x.id, label: x.title }))]}
          />
        </div>
        <div style={{ flex: "1 1 160px" }}>
          <div style={{ marginBottom: 6, color: "var(--lx-text-2)" }}>{d("type")}</div>
          <Select value={tag} onChange={setTag} style={{ width: "100%" }} options={DOC_TAGS.map((o) => ({ value: o.value, label: t(o.key) }))} />
        </div>
      </div>

      <Upload.Dragger
        multiple
        showUploadList={false}
        beforeUpload={(file) => {
          void send(file as File & { uid: string });
          return false;
        }}
      >
        <p style={{ margin: "8px 0", color: "var(--lx-text-2)" }}>
          <UploadCloud size={36} strokeWidth={1.5} />
        </p>
        <p className="ant-upload-text">{d("dropHere")}</p>
        <p className="ant-upload-hint">{d("dropHint")}</p>
      </Upload.Dragger>

      {files.length > 0 && (
        <div style={{ marginTop: 16, display: "flex", flexDirection: "column", gap: 8 }}>
          {files.map((f) => (
            <div key={f.uid}>
              <div style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</div>
              <Progress
                percent={f.percent}
                size="small"
                status={f.status === "error" ? "exception" : f.status === "done" ? "success" : "active"}
              />
            </div>
          ))}
          {files.some((f) => f.status === "error") && <div style={{ color: "var(--lx-red-fg)" }}>{d("uploadFailed")}</div>}
        </div>
      )}
    </Modal>
  );
}

function EditModal({ doc, cases, onClose }: { doc: CaseDocument | null; cases: Case[]; onClose: () => void }) {
  const d = useST("documents");
  const c = useST("common");
  const t = useT();
  const [form] = Form.useForm<Pick<CaseDocument, "name" | "tag" | "caseId">>();
  const { mutateAsync, mutation } = useUpdate();

  const save = async () => {
    const v = await form.validateFields();
    await mutateAsync({
      resource: "documents",
      id: doc!.id,
      values: { name: v.name.trim(), tag: v.tag, caseId: v.caseId ?? "" },
      successNotification: { message: d("saved"), type: "success" },
    });
    onClose();
  };

  return (
    <Modal
      open={!!doc}
      title={d("editTitle")}
      onCancel={onClose}
      onOk={save}
      okText={c("save")}
      cancelText={c("cancel")}
      confirmLoading={mutation.isPending}
      destroyOnHidden
      afterOpenChange={(o) => o && doc && form.setFieldsValue({ name: doc.name, tag: doc.tag, caseId: doc.caseId ?? "" })}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item label={c("name")} name="name" rules={[{ required: true, whitespace: true }]}>
          <Input />
        </Form.Item>
        <Form.Item label={d("type")} name="tag">
          <Select options={DOC_TAGS.map((o) => ({ value: o.value, label: t(o.key) }))} />
        </Form.Item>
        <Form.Item label={c("matter")} name="caseId">
          <Select
            showSearch
            optionFilterProp="label"
            options={[{ value: "", label: d("noMatter") }, ...cases.map((x) => ({ value: x.id, label: x.title }))]}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
