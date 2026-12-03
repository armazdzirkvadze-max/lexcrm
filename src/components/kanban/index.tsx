// Kanban board adapted from Refine's CRM example (MIT, Refine Development Inc.).
import {
  DndContext,
  DragOverlay,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type UseDraggableArguments,
} from "@dnd-kit/core";
import { PlusOutlined } from "@ant-design/icons";
import { Badge, Button, Space, theme } from "antd";
import type { ReactNode } from "react";
import { Text } from "../text";

export const KanbanBoard = ({
  onDragEnd,
  children,
}: {
  onDragEnd: (event: DragEndEvent) => void;
  children: ReactNode;
}) => {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { distance: 5 } }),
  );
  return (
    <div className="kanban-scroll">
      <DndContext
        sensors={sensors}
        onDragEnd={(e) => {
          if (e.over) onDragEnd(e);
        }}
      >
        {children}
      </DndContext>
    </div>
  );
};

export const KanbanColumn = ({
  id,
  title,
  count,
  color,
  onAddClick,
  children,
}: {
  id: string;
  title: string;
  count: number;
  color?: string;
  onAddClick?: () => void;
  children: ReactNode;
}) => {
  const { token } = theme.useToken();
  const { isOver, setNodeRef, active } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className="kanban-column">
      <Space style={{ width: "100%", justifyContent: "space-between", padding: 12 }}>
        <Space>
          {color && (
            <span
              style={{ width: 8, height: 8, borderRadius: 4, background: color, display: "inline-block" }}
            />
          )}
          <Text size="xs" strong style={{ textTransform: "uppercase", whiteSpace: "nowrap" }}>
            {title}
          </Text>
          {!!count && <Badge count={count} color="cyan" />}
        </Space>
        {onAddClick && (
          <Button shape="circle" icon={<PlusOutlined />} onClick={onAddClick} aria-label="+" />
        )}
      </Space>
      <div
        style={{
          flex: 1,
          overflowY: active ? "unset" : "auto",
          border: "2px dashed transparent",
          borderColor: isOver ? token.colorBorder : "transparent",
          borderRadius: 6,
          padding: 4,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{children}</div>
      </div>
    </div>
  );
};

export const KanbanItem = ({
  id,
  data,
  children,
}: {
  id: string;
  data?: UseDraggableArguments["data"];
  children: ReactNode;
}) => {
  const { attributes, listeners, setNodeRef, active } = useDraggable({ id, data });
  return (
    <div style={{ position: "relative" }}>
      <div
        ref={setNodeRef}
        {...listeners}
        {...attributes}
        style={{
          opacity: active ? (active.id === id ? 1 : 0.5) : 1,
          borderRadius: 8,
          cursor: "grab",
        }}
      >
        {children}
      </div>
      {active?.id === id && (
        <DragOverlay zIndex={1000}>
          <div
            style={{
              borderRadius: 8,
              cursor: "grabbing",
              boxShadow:
                "0px 9px 28px 8px rgba(0,0,0,0.05), 0px 3px 6px -4px rgba(0,0,0,0.12), 0px 6px 16px 0px rgba(0,0,0,0.08)",
            }}
          >
            {children}
          </div>
        </DragOverlay>
      )}
    </div>
  );
};

export const KanbanAddCardButton = ({
  onClick,
  children,
}: {
  onClick: () => void;
  children: ReactNode;
}) => (
  <Button size="large" icon={<PlusOutlined />} style={{ margin: 16, backgroundColor: "transparent" }} onClick={onClick}>
    {children}
  </Button>
);
