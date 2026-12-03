import { useNewParam } from "@/components/shell";
import { Card, Chip, EmptyState, InkButton, PageHeader, PageSearch, matchesQuery, toneStyle, type Tone } from "@/components/ui";
import { useST } from "@/components/use-t";
import type { Case, CaseNote } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { useCreate, useDelete, useGetIdentity, useList, useUpdate } from "@refinedev/core";
import { Button, Checkbox, Form, Input, Modal, Popconfirm, Segmented, Select, Tooltip } from "antd";
import dayjs from "dayjs";
import { Lock, NotebookPen, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

const all = { pagination: { mode: "off" as const } };

/** A note on the Notes page (matter notes live in caseNotes). */
interface Note {
  id: string;
  firmId?: string;
  title: string;
  body: string;
  color: Tone;
  pinned: boolean;
  caseId: string;
  isPrivate: boolean;
  author: string;
  createdAt: string;
  updatedAt: string;
}

const COLORS: Tone[] = ["gray", "amber", "green", "blue", "violet", "pink"];
const when = (iso?: string) => (iso ? dayjs(iso).format("DD.MM.YYYY HH:mm") : "");

export function NotesPage() {
  const n = useST("notes");
  const { data: me } = useGetIdentity<Identity>();
  const [view, setView] = useState<"notes" | "matter">("notes");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Partial<Note> | null>(null);
  useNewParam(() => {
    setView("notes");
    setEditing({});
  });

  const notes = useList<Note>({ resource: "notes", ...all, sorters: [{ field: "updatedAt", order: "desc" }] });
  const matterNotes = useList<CaseNote>({ resource: "caseNotes", ...all, sorters: [{ field: "createdAt", order: "desc" }] });
  const cases = useList<Case>({ resource: "cases", ...all, sorters: [{ field: "title", order: "asc" }] });
  const { mutate: update } = useUpdate();
  const { mutate: remove } = useDelete();

  const caseOf = (id: string) => cases.result?.data.find((x) => x.id === id);
  // Private notes are shown only to the person who wrote them.
  const visible = (notes.result?.data ?? []).filter((x) => !x.isPrivate || x.author === me?.email);
  const shown = visible
    .filter((x) => matchesQuery(q, x.title, x.body, caseOf(x.caseId)?.title))
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  const fromMatters = (matterNotes.result?.data ?? []).filter(
    (x) => x.type === "note" && (!x.isPrivate || x.author === me?.email) && matchesQuery(q, x.text, caseOf(x.caseId)?.title),
  );

  const togglePin = (x: Note) =>
    update({ resource: "notes", id: x.id, values: { pinned: !x.pinned }, successNotification: false });

  return (
    <>
      <PageHeader
        icon={<NotebookPen size={26} />}
        tone="amber"
        title={n("notes")}
        subtitle={n("subtitle")}
        extra={
          <InkButton icon={<Plus size={18} />} onClick={() => setEditing({})}>
            {n("newNote")}
          </InkButton>
        }
      />

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center", marginBottom: 20 }}>
        <Segmented
          value={view}
          onChange={(v) => setView(v as typeof view)}
          options={[
            { value: "notes", label: n("myNotes", { count: visible.length }) },
            { value: "matter", label: n("matterNotes", { count: (matterNotes.result?.data ?? []).filter((x) => x.type === "note").length }) },
          ]}
        />
        <div style={{ flex: "1 1 260px", maxWidth: 420 }}>
          <PageSearch value={q} onChange={setQ} />
        </div>
      </div>

      {view === "notes" ? (
        !notes.query.isLoading && visible.length === 0 ? (
          <Card>
            <EmptyState
              icon={<NotebookPen size={28} />}
              tone="amber"
              title={n("emptyTitle")}
              text={n("emptyText")}
              action={
                <InkButton icon={<Plus size={18} />} onClick={() => setEditing({})}>
                  {n("newNote")}
                </InkButton>
              }
            />
          </Card>
        ) : (
          <div className="lx-notes-grid">
            {shown.map((x) => {
              const cs = caseOf(x.caseId);
              return (
                <div
                  key={x.id}
                  className="lx-note"
                  style={{ ...toneStyle(x.color || "gray"), color: "var(--lx-text)" }}
                  role="button"
                  tabIndex={0}
                  onClick={() => setEditing(x)}
                  onKeyDown={(e) => e.key === "Enter" && setEditing(x)}
                >
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <div style={{ fontWeight: 600, fontSize: 16, flex: 1, wordBreak: "break-word" }}>{x.title || n("untitled")}</div>
                    <span onClick={(e) => e.stopPropagation()} style={{ display: "flex", gap: 2 }}>
                      <Tooltip title={x.pinned ? n("unpin") : n("pin")}>
                        <Button
                          size="small"
                          type="text"
                          icon={x.pinned ? <PinOff size={15} /> : <Pin size={15} />}
                          aria-label={x.pinned ? n("unpin") : n("pin")}
                          onClick={() => togglePin(x)}
                        />
                      </Tooltip>
                      <Popconfirm
                        title={n("deleteTitle")}
                        okText={n("delete")}
                        cancelText={n("cancel")}
                        okButtonProps={{ danger: true }}
                        onConfirm={() => remove({ resource: "notes", id: x.id, successNotification: { message: n("deleted"), type: "success" } })}
                      >
                        <Button size="small" type="text" icon={<Trash2 size={15} />} aria-label={n("delete")} />
                      </Popconfirm>
                    </span>
                  </div>
                  {x.body && <div className="lx-note-body">{x.body}</div>}
                  <div className="lx-note-meta">
                    {x.pinned && <Pin size={12} />}
                    {x.isPrivate && <Lock size={12} />}
                    {cs && (
                      <Link to={`/matters/${cs.id}`} onClick={(e) => e.stopPropagation()}>
                        {cs.title}
                      </Link>
                    )}
                    <span style={{ marginLeft: "auto" }}>{when(x.updatedAt)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <Card padding={8}>
          {fromMatters.length === 0 ? (
            <EmptyState title={n("noMatterNotes")} text={n("noMatterNotesText")} />
          ) : (
            fromMatters.map((x) => {
              const cs = caseOf(x.caseId);
              return (
                <div key={x.id} style={{ padding: "14px 16px", borderBottom: "1px solid var(--lx-border)" }}>
                  <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 6 }}>
                    {cs ? <Link to={`/matters/${cs.id}`} style={{ fontWeight: 600 }}>{cs.title}</Link> : <span>{n("noMatter")}</span>}
                    {x.isPrivate && <Chip tone="gray" icon={<Lock size={11} />}>{n("private")}</Chip>}
                    <span style={{ marginLeft: "auto", fontSize: 12, color: "var(--lx-text-3)" }}>
                      {x.author} · {when(x.createdAt)}
                    </span>
                  </div>
                  <div style={{ whiteSpace: "pre-wrap" }}>{x.text}</div>
                </div>
              );
            })
          )}
        </Card>
      )}

      <NoteModal note={editing} cases={cases.result?.data ?? []} onClose={() => setEditing(null)} />
    </>
  );
}

function NoteModal({ note, cases, onClose }: { note: Partial<Note> | null; cases: Case[]; onClose: () => void }) {
  const n = useST("notes");
  const { data: me } = useGetIdentity<Identity>();
  const [form] = Form.useForm<Note>();
  const { mutateAsync: create, mutation: creating } = useCreate();
  const { mutateAsync: update, mutation: updating } = useUpdate();
  const color = (Form.useWatch("color", form) ?? "gray") as Tone;

  const save = async () => {
    const v = await form.validateFields();
    const values = {
      title: (v.title ?? "").trim(),
      body: (v.body ?? "").trim(),
      color: v.color ?? "gray",
      caseId: v.caseId ?? "",
      isPrivate: !!v.isPrivate,
      updatedAt: new Date().toISOString(),
    };
    if (!values.title && !values.body) return onClose();
    if (note?.id) {
      await update({ resource: "notes", id: note.id, values, successNotification: false });
    } else {
      await create({
        resource: "notes",
        values: { ...values, pinned: false, author: me?.email ?? "", createdAt: values.updatedAt },
        successNotification: false,
      });
    }
    onClose();
  };

  const mine = !note?.id || note.author === me?.email;

  return (
    <Modal
      open={!!note}
      title={note?.id ? n("editNote") : n("newNote")}
      onCancel={onClose}
      onOk={save}
      okText={n("save")}
      cancelText={n("cancel")}
      confirmLoading={creating.isPending || updating.isPending}
      destroyOnHidden
      width={620}
      afterOpenChange={(o) =>
        o && form.setFieldsValue({ color: "gray", caseId: "", isPrivate: false, ...note } as Note)
      }
      styles={{ content: { ...toneStyle(color), color: "var(--lx-text)" }, header: { background: "transparent" } }}
    >
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item name="title" style={{ marginBottom: 8 }}>
          <Input variant="borderless" placeholder={n("titlePlaceholder")} style={{ fontSize: 18, fontWeight: 600, paddingInline: 0 }} autoFocus />
        </Form.Item>
        <Form.Item name="body">
          <Input.TextArea variant="borderless" placeholder={n("bodyPlaceholder")} autoSize={{ minRows: 6, maxRows: 18 }} style={{ paddingInline: 0 }} />
        </Form.Item>
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
          <Form.Item name="color" noStyle>
            <ColorPicker />
          </Form.Item>
          <Form.Item name="caseId" noStyle>
            <Select
              showSearch
              optionFilterProp="label"
              style={{ minWidth: 220, flex: "1 1 220px" }}
              options={[{ value: "", label: n("noMatter") }, ...cases.map((x) => ({ value: x.id, label: x.title }))]}
            />
          </Form.Item>
          <Form.Item name="isPrivate" valuePropName="checked" noStyle>
            <Checkbox disabled={!mine}>{n("onlyMe")}</Checkbox>
          </Form.Item>
        </div>
        {note?.author && (
          <div style={{ marginTop: 14, fontSize: 12, color: "var(--lx-text-3)" }}>
            {note.author} · {when(note.createdAt)}
          </div>
        )}
      </Form>
    </Modal>
  );
}

function ColorPicker({ value, onChange }: { value?: Tone; onChange?: (v: Tone) => void }) {
  const n = useST("notes");
  return (
    <div style={{ display: "flex", gap: 6 }} role="radiogroup" aria-label={n("color")}>
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={value === c}
          aria-label={c}
          onClick={() => onChange?.(c)}
          style={{
            ...toneStyle(c),
            width: 24,
            height: 24,
            borderRadius: 12,
            cursor: "pointer",
            border: value === c ? "2px solid var(--lx-ink)" : "1px solid var(--lx-border-strong)",
          }}
        />
      ))}
    </div>
  );
}
