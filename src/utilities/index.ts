import dayjs from "dayjs";

export const getNameInitials = (name = "", count = 2) =>
  name
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, count);

/** Stable color per name, same idea as the Refine CRM avatars. */
export function getRandomColorFromString(text = "") {
  const colors = [
    // Muted, earthy tones (ink, olive, slate, khaki, plum, clay, teal).
    "#2f2a2e", "#6b6a3a", "#3f5a73", "#7a6a45", "#6b4a7c", "#8a5a4a",
    "#3f6b66", "#4a4f63", "#7c5a82", "#5c6b46",
  ];
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = text.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
}

/** Tag color for a due date: overdue red, within 3 days orange. */
export function getDateColor(date?: string, done = false) {
  if (!date || done) return "default";
  const d = dayjs(date);
  const today = dayjs().startOf("day");
  if (d.isBefore(today)) return "error";
  if (d.isBefore(today.add(3, "day"))) return "warning";
  return "default";
}

export const money = (n: number, decimals = 0) =>
  "$" +
  (n || 0).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

/** Form.Item helpers so "YYYY-MM-DD" strings work with DatePicker. */
export const dateField = {
  getValueProps: (v?: string) => ({ value: v ? dayjs(v) : undefined }),
  normalize: (d?: dayjs.Dayjs | null) => (d ? d.format("YYYY-MM-DD") : ""),
};

export const fileSize = (bytes: number) =>
  bytes < 1024
    ? bytes + " B"
    : bytes < 1048576
      ? (bytes / 1024).toFixed(1) + " KB"
      : (bytes / 1048576).toFixed(1) + " MB";
