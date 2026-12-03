import { CustomAvatar } from "@/components/custom-avatar";
import { BillingStatusTag, CaseStatusTag, PriorityTag, TaskStatusTag } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { storage } from "@/lib/firebase";
import { newId } from "@/lib/db";
import {
  CASE_TYPES,
  DOC_TAGS,
  optionKey,
  type BillingEntry,
  type Case,
  type CaseDocument,
  type CaseNote,
  type Client,
  type Task,
} from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { fileSize, getDateColor, money } from "@/utilities";
import { DeleteButton, EditButton, Show } from "@refinedev/antd";
import {
  useCreate,
  useDelete,
  useGetIdentity,
  useList,
  useNavigation,
  useOne,
  useUpdate,
} from "@refinedev/core";
import {
  CheckOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FileOutlined,
  InboxOutlined,
  LockOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import {
  App,
  Button,
  Card,
  Checkbox,
  Col,
  Descriptions,
  Empty,
  Input,
  List as AntList,
  Popconfirm,
  Row,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Timeline,
  Upload,
} from "antd";
import dayjs from "dayjs";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { useRef, useState } from "react";
import { useParams } from "react-router";
import { BillingFormModal, type BillingModalHandle } from "../billing/form-modal";
import { TaskFormModal, type TaskModalHandle } from "../tasks/form-modal";
import { CaseFormModal, type CaseModalHandle } from "./form-modal";

const MAX_FILE = 10 * 1024 * 1024;

export function CaseShowPage() {
  const t = useT();
  const { id = "" } = useParams();
  const { list, show } = useNavigation();
  const caseModal = useRef<CaseModalHandle>(null);
  const { result: record, query } = useOne<Case>({ resource: "cases", id });
  const { result: client } = useOne<Client>({
    resource: "clients",
    id: record?.clientId ?? "",
    queryOptions: { enabled: !!record?.clientId },
  });

  return (
    <Show
      isLoading={query.isLoading}
      breadcrumb={false}
      goBack={<Button type="text" onClick={() => list("cases")}>←</Button>}
      title={
        <Space wrap>
          <span>{record?.title}</span>
          <CaseStatusTag value={record?.status} />
          <PriorityTag value={record?.priority} />
        </Space>
      }
      headerButtons={
        <Space>
          <EditButton onClick={() => caseModal.current?.edit(id)}>{t("edit")}</EditButton>
          <DeleteButton
            resource="cases"
            recordItemId={id}
            confirmTitle={t("deleteCaseMsg")}
            confirmOkText={t("delete")}
            confirmCancelText={t("cancel")}
            successNotification={{ message: t("caseDeleted"), type: "success" }}
            onSuccess={() => list("cases")}
          >
            {t("delete")}
          </DeleteButton>
        </Space>
      }
    >
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={8}>
          <Card size="small" title={t("caseDetails")}>
            <Descriptions column={1} size="small">
              <Descriptions.Item label={t("client")}>
                {client ? (
                  <a onClick={() => show("clients", client.id)}>
                    <Space>
                      <CustomAvatar name={client.name} />
                      {client.name}
                    </Space>
                  </a>
                ) : (
                  "-"
                )}
              </Descriptions.Item>
              <Descriptions.Item label={t("caseNumber")}>{record?.caseNumber || "-"}</Descriptions.Item>
              <Descriptions.Item label={t("type")}>
                {record?.type ? t(optionKey(CASE_TYPES, record.type)) : "-"}
              </Descriptions.Item>
              <Descriptions.Item label={t("opened")}>
                {record?.openDate ? dayjs(record.openDate).format("MMM D, YYYY") : "-"}
              </Descriptions.Item>
              <Descriptions.Item label={t("dueDate")}>
                {record?.dueDate ? (
                  <Tag color={getDateColor(record.dueDate, record.status === "Closed")}>
                    {dayjs(record.dueDate).format("MMM D, YYYY")}
                  </Tag>
                ) : (
                  "-"
                )}
              </Descriptions.Item>
            </Descriptions>
            {record?.description && (
              <Text type="secondary" style={{ whiteSpace: "pre-wrap" }}>
                {record.description}
              </Text>
            )}
          </Card>
        </Col>
        <Col xs={24} lg={16}>
          <Card size="small" styles={{ body: { paddingTop: 0 } }}>
            <Tabs
              items={[
                { key: "notes", label: t("notesAndActivity"), children: <NotesTab caseId={id} /> },
                { key: "tasks", label: t("tasks"), children: <TasksTab caseId={id} /> },
                { key: "docs", label: t("documents"), children: <DocumentsTab caseId={id} /> },
                { key: "billing", label: t("billing"), children: <BillingTab caseId={id} /> },
              ]}
            />
          </Card>
        </Col>
      </Row>
      <CaseFormModal ref={caseModal} />
    </Show>
  );
}

function useCaseItems<T extends { id: string }>(resource: string, caseId: string, sortField: string) {
  return useList<T>({
    resource,
    pagination: { mode: "off" },
    filters: [{ field: "caseId", operator: "eq", value: caseId }],
    sorters: [{ field: sortField, order: "desc" }],
  });
}

function NotesTab({ caseId }: { caseId: string }) {
  const t = useT();
  const { data: me } = useGetIdentity<Identity>();
  const { result } = useCaseItems<CaseNote>("caseNotes", caseId, "createdAt");
  const { mutate: create, mutation } = useCreate();
  const { mutate: remove } = useDelete();
  const [text, setText] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  const notes = (result?.data ?? []).filter((n) => !n.isPrivate || n.author === me?.email);

  const submit = () => {
    if (!text.trim()) return;
    create(
      {
        resource: "caseNotes",
        values: {
          caseId,
          text: text.trim(),
          type: "note",
          isPrivate,
          author: me?.email ?? "",
          createdAt: new Date().toISOString(),
        },
        successNotification: { message: t("noteAdded"), type: "success" },
        errorNotification: { message: t("errorAddingNote"), type: "error" },
      },
      { onSuccess: () => setText("") },
    );
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="large">
      <Space.Compact direction="vertical" style={{ width: "100%" }}>
        <Input.TextArea
          rows={3}
          value={text}
          placeholder={t("addNotePlaceholder")}
          onChange={(e) => setText(e.target.value)}
        />
      </Space.Compact>
      <Space style={{ width: "100%", justifyContent: "space-between" }} wrap>
        <Checkbox checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)}>
          {t("privateOnly")}
        </Checkbox>
        <Button type="primary" onClick={submit} loading={mutation.isPending} disabled={!text.trim()}>
          {t("addNote")}
        </Button>
      </Space>
      {notes.length ? (
        <Timeline
          items={notes.map((n) => ({
            color: n.type === "activity" ? "gray" : "blue",
            children: (
              <div>
                <Space size={6} wrap>
                  <Text strong size="xs">
                    {n.author === me?.email ? t("you") : n.author}
                  </Text>
                  <Text type="secondary" size="xs">
                    {dayjs(n.createdAt).format("MMM D, HH:mm")}
                  </Text>
                  {n.type === "activity" && <Tag>{t("activity")}</Tag>}
                  {n.isPrivate && (
                    <Tag icon={<LockOutlined />} color="gold">
                      {t("private_")}
                    </Tag>
                  )}
                  {n.author === me?.email && (
                    <Popconfirm
                      title={t("delete_")}
                      okText={t("delete")}
                      cancelText={t("cancel")}
                      onConfirm={() =>
                        remove({
                          resource: "caseNotes",
                          id: n.id,
                          successNotification: { message: t("noteDeleted"), type: "success" },
                        })
                      }
                    >
                      <Button type="text" size="small" icon={<DeleteOutlined />} aria-label={t("delete")} />
                    </Popconfirm>
                  )}
                </Space>
                <div style={{ whiteSpace: "pre-wrap", marginTop: 4 }}>{n.text}</div>
              </div>
            ),
          }))}
        />
      ) : (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("noNotesYet")} />
      )}
    </Space>
  );
}

function TasksTab({ caseId }: { caseId: string }) {
  const t = useT();
  const modal = useRef<TaskModalHandle>(null);
  const { result } = useCaseItems<Task>("tasks", caseId, "dueDate");
  const { mutate: update } = useUpdate();

  return (
    <>
      <Button icon={<PlusOutlined />} style={{ marginBottom: 12 }} onClick={() => modal.current?.create({ caseId })}>
        {t("addTask")}
      </Button>
      <AntList
        dataSource={result?.data ?? []}
        locale={{ emptyText: t("noTasksFound") }}
        renderItem={(task) => (
          <AntList.Item
            actions={[
              task.status !== "Done" && (
                <Button
                  key="done"
                  size="small"
                  icon={<CheckOutlined />}
                  onClick={() =>
                    update({
                      resource: "tasks",
                      id: task.id,
                      values: { status: "Done" },
                      mutationMode: "optimistic",
                      successNotification: false,
                    })
                  }
                >
                  {t("markDone")}
                </Button>
              ),
            ]}
          >
            <AntList.Item.Meta
              title={
                <a onClick={() => modal.current?.edit(task.id)} style={task.status === "Done" ? { textDecoration: "line-through" } : undefined}>
                  {task.title}
                </a>
              }
              description={
                <Space size={6} wrap>
                  <TaskStatusTag value={task.status} />
                  <PriorityTag value={task.priority} />
                  {task.dueDate && (
                    <Tag color={getDateColor(task.dueDate, task.status === "Done")}>
                      {dayjs(task.dueDate).format("MMM D")}
                    </Tag>
                  )}
                </Space>
              }
            />
          </AntList.Item>
        )}
      />
      <TaskFormModal ref={modal} />
    </>
  );
}

function DocumentsTab({ caseId }: { caseId: string }) {
  const t = useT();
  const { message } = App.useApp();
  const { data: me } = useGetIdentity<Identity>();
  const { result } = useCaseItems<CaseDocument>("documents", caseId, "uploadedAt");
  const { mutateAsync: create } = useCreate();
  const { mutateAsync: remove } = useDelete();
  const [tag, setTag] = useState("General");
  const [uploading, setUploading] = useState(false);

  const tagOptions = DOC_TAGS.map((o) => ({ value: o.value, label: t(o.key) }));

  const upload = async (file: File) => {
    if (!me?.firmId) return;
    if (file.size > MAX_FILE) {
      message.error(`${file.name} ${t("tooLarge")}`);
      return;
    }
    setUploading(true);
    try {
      const storagePath = `firms/${me.firmId}/cases/${caseId}/${newId()}_${file.name}`;
      const storageRef = ref(storage, storagePath);
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);
      await create({
        resource: "documents",
        values: {
          caseId,
          name: file.name,
          size: file.size,
          type: file.type,
          tag,
          storagePath,
          downloadURL,
          uploadedBy: me.email,
          uploadedAt: new Date().toISOString(),
        },
        successNotification: { message: `1 ${t("filesUploaded")}`, type: "success" },
      });
      await create({
        resource: "caseNotes",
        values: {
          caseId,
          text: `${t("uploadedDocument")}: ${file.name}`,
          type: "activity",
          isPrivate: false,
          author: me.email,
          createdAt: new Date().toISOString(),
        },
        successNotification: false,
      });
    } catch (e) {
      console.error(e);
      message.error(t("errorUploadingFile"));
    }
    setUploading(false);
  };

  const removeDoc = async (d: CaseDocument) => {
    try {
      if (d.storagePath) await deleteObject(ref(storage, d.storagePath)).catch(() => undefined);
      await remove({
        resource: "documents",
        id: d.id,
        successNotification: { message: t("documentDeleted"), type: "success" },
      });
    } catch {
      message.error(t("errorDeletingDocument"));
    }
  };

  return (
    <Space direction="vertical" style={{ width: "100%" }} size="middle">
      <Space wrap>
        <Text type="secondary">{t("tagForUploads")}</Text>
        <Select value={tag} onChange={setTag} options={tagOptions} style={{ minWidth: 160 }} />
      </Space>
      <Upload.Dragger
        multiple
        showUploadList={false}
        disabled={uploading}
        beforeUpload={(file) => {
          void upload(file);
          return false;
        }}
      >
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">{uploading ? t("uploading") : t("uploadDocuments")}</p>
        <p className="ant-upload-hint">{t("uploadHint")}</p>
      </Upload.Dragger>
      <Table
        dataSource={result?.data ?? []}
        rowKey="id"
        size="small"
        pagination={false}
        locale={{ emptyText: t("noDocumentsYet") }}
        scroll={{ x: 520 }}
      >
        <Table.Column<CaseDocument>
          dataIndex="name"
          title={t("name")}
          render={(v, d) => (
            <Space>
              <FileOutlined />
              <a href={d.downloadURL} target="_blank" rel="noreferrer">
                {v}
              </a>
            </Space>
          )}
        />
        <Table.Column<CaseDocument> dataIndex="tag" title={t("type")} render={(v) => <Tag>{t(optionKey(DOC_TAGS, v))}</Tag>} />
        <Table.Column<CaseDocument> dataIndex="size" title="" render={(v) => fileSize(v)} />
        <Table.Column<CaseDocument> dataIndex="uploadedAt" title={t("date")} render={(v) => dayjs(v).format("MMM D, YYYY")} />
        <Table.Column<CaseDocument>
          render={(_, d) => (
            <Space>
              <Button size="small" type="text" icon={<DownloadOutlined />} href={d.downloadURL} target="_blank" aria-label={t("download")} />
              <Popconfirm
                title={t("deleteDocument")}
                description={t("deleteDocumentMsg")}
                okText={t("delete")}
                cancelText={t("cancel")}
                onConfirm={() => removeDoc(d)}
              >
                <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t("delete")} />
              </Popconfirm>
            </Space>
          )}
        />
      </Table>
    </Space>
  );
}

function BillingTab({ caseId }: { caseId: string }) {
  const t = useT();
  const modal = useRef<BillingModalHandle>(null);
  const { result } = useCaseItems<BillingEntry>("billing", caseId, "date");
  const entries = result?.data ?? [];
  const total = entries.reduce((s, b) => s + (b.hours || 0) * (b.rate || 0), 0);

  return (
    <>
      <Space style={{ width: "100%", justifyContent: "space-between", marginBottom: 12 }} wrap>
        <Button icon={<PlusOutlined />} onClick={() => modal.current?.create({ caseId })}>
          {t("addEntry")}
        </Button>
        <Text strong>
          {t("total")}: {money(total, 2)}
        </Text>
      </Space>
      <Table
        dataSource={entries}
        rowKey="id"
        size="small"
        pagination={false}
        scroll={{ x: 520 }}
        onRow={(r) => ({ onClick: () => modal.current?.edit(r.id), style: { cursor: "pointer" } })}
      >
        <Table.Column<BillingEntry> dataIndex="date" title={t("date")} render={(v) => (v ? dayjs(v).format("MMM D, YYYY") : "")} />
        <Table.Column<BillingEntry> dataIndex="description" title={t("description")} />
        <Table.Column<BillingEntry> dataIndex="hours" title={t("hours")} align="right" />
        <Table.Column<BillingEntry>
          title={t("amount")}
          align="right"
          render={(_, b) => money((b.hours || 0) * (b.rate || 0), 2)}
        />
        <Table.Column<BillingEntry> dataIndex="status" title={t("status")} render={(v) => <BillingStatusTag value={v} />} />
      </Table>
      <BillingFormModal ref={modal} />
    </>
  );
}
