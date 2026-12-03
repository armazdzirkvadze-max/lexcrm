import { KanbanAddCardButton, KanbanBoard, KanbanColumn, KanbanItem } from "@/components/kanban";
import { PriorityTag } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { TASK_STATUSES, type Case, type Task, type TaskStatus } from "@/lib/types";
import { getDateColor } from "@/utilities";
import { useDelete, useList, useUpdate } from "@refinedev/core";
import type { DragEndEvent } from "@dnd-kit/core";
import {
  ClockCircleOutlined,
  DeleteOutlined,
  EditOutlined,
  FolderOutlined,
  MoreOutlined,
} from "@ant-design/icons";
import { Button, Card, Dropdown, Skeleton, Space, Tag, Typography } from "antd";
import dayjs from "dayjs";
import { memo, useRef } from "react";
import { TaskFormModal, type TaskModalHandle } from "./form-modal";

const COLUMN_COLORS: Record<TaskStatus, string> = {
  Todo: "#8c8c8c",
  "In Progress": "#1677ff",
  Done: "#52c41a",
};

export function TaskListPage() {
  const t = useT();
  const modal = useRef<TaskModalHandle>(null);
  const { result: tasks, query } = useList<Task>({
    resource: "tasks",
    pagination: { mode: "off" },
    sorters: [{ field: "dueDate", order: "asc" }],
  });
  const { result: cases } = useList<Case>({ resource: "cases", pagination: { mode: "off" } });
  const { mutate: update } = useUpdate();

  const caseTitle = (id: string) => cases?.data.find((c) => c.id === id)?.title ?? "";

  const onDragEnd = (e: DragEndEvent) => {
    const status = e.over?.id as TaskStatus;
    const id = String(e.active.id);
    if (!status || e.active.data.current?.status === status) return;
    update({
      resource: "tasks",
      id,
      values: { status },
      mutationMode: "optimistic",
      successNotification: false,
      errorNotification: { message: t("errorUpdatingTask"), type: "error" },
    });
  };

  return (
    <>
      <Typography.Title level={4} style={{ marginTop: 0 }}>
        {t("tasks")}
      </Typography.Title>
      {query.isLoading ? (
        <Space align="start" size={24} wrap>
          {TASK_STATUSES.map((s) => (
            <Card key={s.value} style={{ width: 300 }}>
              <Skeleton active />
            </Card>
          ))}
        </Space>
      ) : (
        <KanbanBoard onDragEnd={onDragEnd}>
          {TASK_STATUSES.map((col) => {
            const items = tasks?.data.filter((x) => (x.status || "Todo") === col.value) ?? [];
            return (
              <KanbanColumn
                key={col.value}
                id={col.value}
                title={t(col.key)}
                color={COLUMN_COLORS[col.value]}
                count={items.length}
                onAddClick={() => modal.current?.create({ status: col.value })}
              >
                {items.map((task) => (
                  <KanbanItem key={task.id} id={task.id} data={{ status: task.status }}>
                    <TaskCard
                      task={task}
                      caseTitle={caseTitle(task.caseId)}
                      onEdit={() => modal.current?.edit(task.id)}
                    />
                  </KanbanItem>
                ))}
                {!items.length && (
                  <KanbanAddCardButton onClick={() => modal.current?.create({ status: col.value })}>
                    {t("addTask")}
                  </KanbanAddCardButton>
                )}
              </KanbanColumn>
            );
          })}
        </KanbanBoard>
      )}
      <TaskFormModal ref={modal} />
    </>
  );
}

const TaskCard = memo(function TaskCard({
  task,
  caseTitle,
  onEdit,
}: {
  task: Task;
  caseTitle: string;
  onEdit: () => void;
}) {
  const t = useT();
  const { mutate: remove } = useDelete();
  const done = task.status === "Done";

  return (
    <Card
      size="small"
      onClick={onEdit}
      styles={{ header: { borderBottom: "none" } }}
      title={
        <Text ellipsis={{ tooltip: task.title }} delete={done}>
          {task.title}
        </Text>
      }
      extra={
        <Dropdown
          trigger={["click"]}
          menu={{
            onClick: (e) => e.domEvent.stopPropagation(),
            items: [
              { key: "edit", label: t("edit"), icon: <EditOutlined />, onClick: onEdit },
              {
                key: "delete",
                danger: true,
                label: t("delete"),
                icon: <DeleteOutlined />,
                onClick: () =>
                  remove({
                    resource: "tasks",
                    id: task.id,
                    mutationMode: "undoable",
                    successNotification: { message: t("taskDeleted"), type: "success" },
                  }),
              },
            ],
          }}
        >
          <Button
            type="text"
            shape="circle"
            icon={<MoreOutlined style={{ transform: "rotate(90deg)" }} />}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          />
        </Dropdown>
      }
    >
      <Space size={6} wrap>
        {caseTitle && (
          <Text type="secondary" size="xs" ellipsis style={{ maxWidth: 200 }}>
            <FolderOutlined /> {caseTitle}
          </Text>
        )}
      </Space>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: caseTitle ? 8 : 0 }}>
        <PriorityTag value={task.priority} />
        {task.dueDate && (
          <Tag
            icon={<ClockCircleOutlined />}
            color={getDateColor(task.dueDate, done)}
            style={{ marginInlineEnd: 0 }}
          >
            {dayjs(task.dueDate).format("MMM D")}
          </Tag>
        )}
      </div>
    </Card>
  );
});
