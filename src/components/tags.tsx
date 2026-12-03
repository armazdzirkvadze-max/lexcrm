import {
  BILLING_STATUSES,
  CASE_STATUSES,
  EVENT_TYPES,
  PRIORITIES,
  TASK_STATUSES,
  optionKey,
  type Option,
} from "@/lib/types";
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  MinusCircleOutlined,
  PlayCircleOutlined,
} from "@ant-design/icons";
import { Tag } from "antd";
import type { ReactNode } from "react";
import { useT } from "./use-t";

const COLORS: Record<string, string> = {
  Active: "green",
  Pending: "gold",
  Closed: "default",
  High: "red",
  Medium: "orange",
  Low: "blue",
  Todo: "default",
  "In Progress": "processing",
  Done: "success",
  Draft: "default",
  Invoiced: "processing",
  Paid: "success",
  Meeting: "blue",
  Court: "red",
  Deadline: "orange",
  Deposition: "purple",
  Other: "default",
};

const ICONS: Record<string, ReactNode> = {
  Active: <PlayCircleOutlined />,
  Pending: <ClockCircleOutlined />,
  Closed: <MinusCircleOutlined />,
  Paid: <CheckCircleOutlined />,
};

function makeTag(options: Option[]) {
  return function StatusTag({ value }: { value?: string }) {
    const t = useT();
    if (!value) return null;
    return (
      <Tag color={COLORS[value]} icon={ICONS[value]} style={{ marginInlineEnd: 0 }}>
        {t(optionKey(options, value))}
      </Tag>
    );
  };
}

export const CaseStatusTag = makeTag(CASE_STATUSES);
export const PriorityTag = makeTag(PRIORITIES);
export const TaskStatusTag = makeTag(TASK_STATUSES);
export const BillingStatusTag = makeTag(BILLING_STATUSES);
export const EventTypeTag = makeTag(EVENT_TYPES);

export const eventColor = (type?: string) =>
  ({
    Meeting: "#1677ff",
    Court: "#f5222d",
    Deadline: "#fa8c16",
    Deposition: "#722ed1",
  })[type ?? ""] ?? "#8c8c8c";

/** Select options with translated labels. */
export function useOptions(options: Option[]) {
  const t = useT();
  return options.map((o) => ({ value: o.value, label: t(o.key) }));
}
