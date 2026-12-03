// Shared building blocks for every LexCRM page (Clerix-style look).
// Styles live in src/index.css under the "lx-" prefix.
import { findSection } from "@/lib/nav";
import { Input } from "antd";
import { Search } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { useST } from "./use-t";

export type Tone =
  | "plum"
  | "violet"
  | "blue"
  | "teal"
  | "green"
  | "amber"
  | "red"
  | "pink"
  | "gray";

export const toneStyle = (tone: Tone): CSSProperties => ({
  background: `var(--lx-${tone}-bg)`,
  color: `var(--lx-${tone}-fg)`,
});

/** Rounded pastel square holding an icon. */
export function IconTile({
  icon,
  tone = "plum",
  size = 48,
  radius,
}: {
  icon: ReactNode;
  tone?: Tone;
  size?: number;
  radius?: number;
}) {
  return (
    <span
      className="lx-tile"
      style={{ ...toneStyle(tone), width: size, height: size, borderRadius: radius ?? size * 0.3 }}
    >
      {icon}
    </span>
  );
}

/** Small colored label ("Paid", "Urgent", a category). */
export function Chip({
  tone = "gray",
  children,
  icon,
  style,
}: {
  tone?: Tone;
  children: ReactNode;
  icon?: ReactNode;
  style?: CSSProperties;
}) {
  return (
    <span className="lx-chip" style={{ ...toneStyle(tone), ...style }}>
      {icon}
      {children}
    </span>
  );
}

/** White rounded card. Pass onClick to make the whole card a link. */
export function Card({
  children,
  title,
  extra,
  onClick,
  flat,
  style,
  className = "",
  padding,
}: {
  children?: ReactNode;
  title?: ReactNode;
  extra?: ReactNode;
  onClick?: () => void;
  flat?: boolean;
  style?: CSSProperties;
  className?: string;
  padding?: number | string;
}) {
  return (
    <div
      className={`lx-card${flat ? " is-flat" : ""}${onClick ? " is-link" : ""} ${className}`}
      style={{ ...(padding !== undefined ? { padding } : null), ...style }}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" ? onClick() : undefined) : undefined}
    >
      {(title || extra) && (
        <div className="lx-card-title">
          {title}
          {extra && <div style={{ marginLeft: "auto" }}>{extra}</div>}
        </div>
      )}
      {children}
    </div>
  );
}

/** Number tile: "0 Urgent", "12 matters". */
export function StatCard({
  icon,
  value,
  label,
  tone = "plum",
  onClick,
}: {
  icon: ReactNode;
  value: ReactNode;
  label: ReactNode;
  tone?: Tone;
  onClick?: () => void;
}) {
  return (
    <Card className="lx-stat" padding="18px 20px" onClick={onClick}>
      <IconTile icon={icon} tone={tone} />
      <div style={{ minWidth: 0 }}>
        <div className="lx-stat-value">{value}</div>
        <div className="lx-stat-label">{label}</div>
      </div>
    </Card>
  );
}

/**
 * Page title block: pastel icon tile, serif title, grey subtitle and
 * actions on the right.
 */
export function PageHeader({
  icon,
  tone = "pink",
  title,
  subtitle,
  extra,
}: {
  icon?: ReactNode;
  tone?: Tone;
  title: ReactNode;
  subtitle?: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="lx-page-header">
      {icon && <IconTile icon={icon} tone={tone} size={60} radius={18} />}
      <div style={{ minWidth: 0 }}>
        <h1 className="lx-page-title">{title}</h1>
        {subtitle && <div className="lx-page-sub">{subtitle}</div>}
      </div>
      {extra && <div className="lx-page-header-extra">{extra}</div>}
    </div>
  );
}

/** Pill tabs of the current section (Clients · Matters · Consultation ...). */
export function SectionTabs() {
  const { pathname } = useLocation();
  const n = useST("nav");
  const { section, tab } = findSection(pathname);
  if (!section?.tabs) return null;
  return (
    <nav className="lx-tabs" aria-label={n(section.key)}>
      {section.tabs.map((x) => (
        <Link
          key={x.key}
          to={x.path}
          className={`lx-tab${x.key === tab?.key ? " is-active" : ""}`}
          aria-current={x.key === tab?.key ? "page" : undefined}
        >
          {n(x.key)}
        </Link>
      ))}
    </nav>
  );
}

/** Centered message for empty lists. */
export function EmptyState({
  icon,
  tone = "plum",
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  tone?: Tone;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="lx-empty">
      {icon && <IconTile icon={icon} tone={tone} size={64} radius={20} />}
      <h3>{title}</h3>
      {text && <div style={{ maxWidth: 460, margin: "0 auto" }}>{text}</div>}
      {action && <div style={{ marginTop: 20 }}>{action}</div>}
    </div>
  );
}

/** "Search on this page" box. */
export function PageSearch({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const c = useST("common");
  return (
    <div className="lx-page-search">
      <Input
        allowClear
        value={value}
        onChange={(e) => onChange(e.target.value)}
        prefix={<Search size={18} style={{ color: "var(--lx-text-3)" }} />}
        placeholder={placeholder ?? c("searchOnPage")}
      />
    </div>
  );
}

/** Dark pill button (primary action in headers). */
export function InkButton({
  children,
  icon,
  onClick,
  small,
  type = "button",
}: {
  children: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
  small?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} className={`lx-btn-ink${small ? " is-sm" : ""}`} onClick={onClick}>
      {icon}
      {children}
    </button>
  );
}

/** Text-search helper for "Search on this page". */
export const matchesQuery = (q: string, ...fields: unknown[]) => {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  return fields.some((f) => String(f ?? "").toLowerCase().includes(needle));
};
