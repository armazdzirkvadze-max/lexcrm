import { useColorMode } from "@/components/color-mode";
import { CustomAvatar } from "@/components/custom-avatar";
import { SectionTabs } from "@/components/ui";
import { useST } from "@/components/use-t";
import { languages, useChangeLocale, useLocale, type Locale } from "@/i18n";
import type { CalEvent, Case, Client, Task } from "@/lib/types";
import { FOOTER_SECTIONS, MAIN_SECTIONS, findSection, type NavSection } from "@/lib/nav";
import type { Identity } from "@/providers/auth-provider";
import { getNameInitials } from "@/utilities";
import { useGetIdentity, useList, useLogout } from "@refinedev/core";
import { Button, Divider, Dropdown, Input, Modal, Popover, Segmented } from "antd";
import dayjs from "dayjs";
import {
  Bell,
  Briefcase,
  CalendarPlus,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FilePlus,
  FileText,
  Globe,
  LogOut,
  Moon,
  NotebookPen,
  Plus,
  Receipt,
  Search,
  Sparkles,
  Sun,
  UserPlus,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { AIPanel } from "./ai-panel";
import { ChatsPanel } from "./chats";
import { ShellProvider, useShell } from "./shell-context";

export { useNewParam, useShell } from "./shell-context";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <ShellProvider>
      <ShellFrame>{children}</ShellFrame>
    </ShellProvider>
  );
}

function ShellFrame({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { panel, aiPrompt, close, openAI } = useShell();
  const a = useST("ai");
  const isOverview = pathname === "/";
  return (
    <div className="lx-shell">
      <Rail />
      <div className="lx-main">
        <TopBar showSearch={!isOverview} />
        <main className="lx-content">
          {!isOverview && <SectionTabs />}
          {children}
        </main>
      </div>
      {panel === "chats" && <ChatsPanel onClose={close} />}
      {panel === "ai" && <AIPanel initialPrompt={aiPrompt} onClose={close} />}
      {!isOverview && panel !== "ai" && (
        <button className="lx-ai-fab" onClick={() => openAI()}>
          <span className="lx-ai-fab-icon">
            <Sparkles size={20} />
          </span>
          {a("assistant")}
        </button>
      )}
    </div>
  );
}

function useOverdueCount() {
  const { result } = useList<Task>({ resource: "tasks", pagination: { mode: "off" } });
  const today = dayjs().format("YYYY-MM-DD");
  return (result?.data ?? []).filter((t) => t.status !== "Done" && t.dueDate && t.dueDate < today).length;
}

function Rail() {
  const n = useST("nav");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { panel, openChats } = useShell();
  const { section: current } = findSection(pathname);
  const locale = useLocale();
  const changeLocale = useChangeLocale();
  const overdue = useOverdueCount();

  const button = (s: NavSection) => {
    const Icon = s.icon;
    const active = s.panel ? panel === "chats" : current?.key === s.key;
    return (
      <button
        key={s.key}
        className={`lx-rail-btn${active ? " is-active" : ""}`}
        title={n(s.key)}
        aria-label={n(s.key)}
        aria-current={active && !s.panel ? "page" : undefined}
        onClick={() => (s.panel ? openChats() : navigate(s.path))}
      >
        <Icon size={24} strokeWidth={1.7} />
        {s.key === "overview" && overdue > 0 && <span className="lx-rail-badge">{overdue}</span>}
      </button>
    );
  };

  return (
    <nav className="lx-rail" aria-label="LexCRM">
      <Link to="/" className="lx-rail-logo" aria-label="LexCRM">
        <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden>
          <circle cx="17" cy="17" r="14" stroke="currentColor" strokeWidth="2.6" />
          <path d="M12 10v14h10" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>
      {MAIN_SECTIONS.map(button)}
      <div className="lx-rail-sep" />
      <div className="lx-rail-spacer" />
      {FOOTER_SECTIONS.map(button)}
      <Dropdown
        trigger={["click"]}
        placement="topLeft"
        menu={{
          selectedKeys: [locale],
          items: languages.map((l) => ({ key: l.id, label: l.name })),
          onClick: ({ key }) => changeLocale(key as Locale),
        }}
      >
        <button className="lx-rail-lang" aria-label={n("language")}>
          <Globe size={18} />
          {locale.toUpperCase()}
        </button>
      </Dropdown>
    </nav>
  );
}

function TopBar({ showSearch }: { showSearch: boolean }) {
  const n = useST("nav");
  const s = useST("shell");
  const navigate = useNavigate();
  const [searching, setSearching] = useState(false);

  return (
    <header className="lx-topbar">
      {showSearch && (
        <>
          <div className="lx-topbar-nav">
            <button onClick={() => navigate(-1)}>
              <ChevronLeft size={18} /> {s("back")}
            </button>
            <button onClick={() => navigate(1)} aria-label={s("forward")}>
              <ChevronRight size={18} />
            </button>
          </div>
          <button className="lx-search" onClick={() => setSearching(true)}>
            <Search size={20} />
            {s("searchOrAsk")}
          </button>
        </>
      )}
      <div className="lx-topbar-actions">
        <button className="lx-icon-btn" title={n("notes")} aria-label={n("notes")} onClick={() => navigate("/notes")}>
          <FileText size={22} strokeWidth={1.7} />
        </button>
        <CreateMenu />
        <Notifications />
        <UserMenu />
      </div>
      <GlobalSearch open={searching} onClose={() => setSearching(false)} />
    </header>
  );
}

function CreateMenu() {
  const s = useST("shell");
  const navigate = useNavigate();
  const items: { key: string; icon: ReactNode; to: string }[] = [
    { key: "newClient", icon: <UserPlus size={16} />, to: "/clients?new=1" },
    { key: "newMatter", icon: <Briefcase size={16} />, to: "/matters?new=1" },
    { key: "newTask", icon: <CheckSquare size={16} />, to: "/tasks?new=1" },
    { key: "newEvent", icon: <CalendarPlus size={16} />, to: "/calendar?new=1" },
    { key: "newDocument", icon: <FilePlus size={16} />, to: "/documents?new=1" },
    { key: "newInvoice", icon: <Receipt size={16} />, to: "/invoices?new=1" },
    { key: "newNote", icon: <NotebookPen size={16} />, to: "/notes?new=1" },
  ];
  return (
    <Dropdown
      trigger={["click"]}
      placement="bottomRight"
      menu={{
        items: items.map((i) => ({ key: i.key, icon: i.icon, label: s(i.key) })),
        onClick: ({ key }) => navigate(items.find((i) => i.key === key)!.to),
      }}
    >
      <button className="lx-btn-ink">
        <Plus size={18} /> {s("create")}
      </button>
    </Dropdown>
  );
}

function Notifications() {
  const s = useST("shell");
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const tasks = useList<Task>({ resource: "tasks", pagination: { mode: "off" } });
  const events = useList<CalEvent>({ resource: "events", pagination: { mode: "off" } });
  const today = dayjs().format("YYYY-MM-DD");
  const soon = dayjs().add(3, "day").format("YYYY-MM-DD");

  const items = useMemo(() => {
    const out: { key: string; title: string; meta: string; to: string; tone: string }[] = [];
    for (const t of tasks.result?.data ?? []) {
      if (t.status === "Done" || !t.dueDate) continue;
      if (t.dueDate < today) out.push({ key: "t" + t.id, title: t.title, meta: s("overdueSince", { date: dayjs(t.dueDate).format("D MMM") }), to: "/tasks", tone: "red" });
      else if (t.dueDate <= soon) out.push({ key: "t" + t.id, title: t.title, meta: s("dueOn", { date: dayjs(t.dueDate).format("D MMM") }), to: "/tasks", tone: "amber" });
    }
    for (const e of events.result?.data ?? []) {
      if (e.date >= today && e.date <= soon)
        out.push({ key: "e" + e.id, title: e.title, meta: `${dayjs(e.date).format("D MMM")} ${e.time ?? ""}`, to: "/calendar", tone: "violet" });
    }
    return out;
  }, [tasks.result, events.result, today, soon, s]);

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      styles={{ body: { padding: 0 } }}
      content={
        <div style={{ width: 340 }}>
          <div style={{ padding: "14px 16px", fontWeight: 600, borderBottom: "1px solid var(--lx-border)" }}>
            {s("notifications")}
          </div>
          <div style={{ maxHeight: 380, overflowY: "auto" }}>
            {items.length === 0 && (
              <div style={{ padding: 24, textAlign: "center", color: "var(--lx-text-3)" }}>{s("allCaughtUp")}</div>
            )}
            {items.map((i) => (
              <button
                key={i.key}
                className="lx-list-row"
                style={{ padding: "10px 16px" }}
                onClick={() => {
                  setOpen(false);
                  navigate(i.to);
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 4, flex: "0 0 8px", background: `var(--lx-${i.tone}-fg)` }} />
                <span style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{i.title}</div>
                  <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{i.meta}</div>
                </span>
              </button>
            ))}
          </div>
        </div>
      }
    >
      <button className="lx-icon-btn" aria-label={s("notifications")}>
        <Bell size={22} strokeWidth={1.7} />
        {items.length > 0 && <span className="lx-dot" />}
      </button>
    </Popover>
  );
}

function UserMenu() {
  const s = useST("shell");
  const n = useST("nav");
  const navigate = useNavigate();
  const { data: me } = useGetIdentity<Identity>();
  const { mutate: logout } = useLogout();
  const { mode, setMode } = useColorMode();
  const [open, setOpen] = useState(false);
  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };
  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      styles={{ body: { padding: 0 } }}
      content={
        <div style={{ width: 260 }}>
          <div style={{ padding: "14px 16px", display: "flex", gap: 12, alignItems: "center" }}>
            <CustomAvatar name={me?.email} size={40} />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis" }}>{me?.email}</div>
              <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{me?.firmName}</div>
            </div>
          </div>
          <Divider style={{ margin: 0 }} />
          <div style={{ padding: "10px 16px" }}>
            <Segmented
              block
              value={mode}
              onChange={(v) => setMode(v as "light" | "dark")}
              options={[
                { value: "light", label: s("light"), icon: <Sun size={14} /> },
                { value: "dark", label: s("dark"), icon: <Moon size={14} /> },
              ]}
            />
          </div>
          <Divider style={{ margin: 0 }} />
          <div style={{ padding: 4 }}>
            <Button type="text" block style={{ justifyContent: "flex-start" }} onClick={() => go("/settings")}>
              {n("settings")}
            </Button>
            <Button type="text" block style={{ justifyContent: "flex-start" }} onClick={() => go("/team")}>
              {n("team")}
            </Button>
            <Button type="text" danger block icon={<LogOut size={15} />} style={{ justifyContent: "flex-start" }} onClick={() => logout()}>
              {s("signOut")}
            </Button>
          </div>
        </div>
      }
    >
      <button className="lx-avatar-btn" aria-label={s("account")}>
        {getNameInitials(me?.email ?? "", 1)}
      </button>
    </Popover>
  );
}

/** "Search or ask AI": finds clients, matters and tasks, or hands the text to the assistant. */
function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useST("shell");
  const navigate = useNavigate();
  const { openAI } = useShell();
  const [q, setQ] = useState("");
  const enabled = open;
  const clients = useList<Client>({ resource: "clients", pagination: { mode: "off" }, queryOptions: { enabled } });
  const cases = useList<Case>({ resource: "cases", pagination: { mode: "off" }, queryOptions: { enabled } });
  const tasks = useList<Task>({ resource: "tasks", pagination: { mode: "off" }, queryOptions: { enabled } });
  const needle = q.trim().toLowerCase();
  const has = (...v: unknown[]) => v.some((x) => String(x ?? "").toLowerCase().includes(needle));

  const groups = needle
    ? [
        { label: s("clients"), items: (clients.result?.data ?? []).filter((c) => has(c.name, c.email, c.company)).slice(0, 5).map((c) => ({ id: c.id, title: c.name, sub: c.company || c.email, to: `/clients/${c.id}` })) },
        { label: s("matters"), items: (cases.result?.data ?? []).filter((c) => has(c.title, c.caseNumber)).slice(0, 5).map((c) => ({ id: c.id, title: c.title, sub: c.caseNumber, to: `/matters/${c.id}` })) },
        { label: s("tasks"), items: (tasks.result?.data ?? []).filter((t) => has(t.title)).slice(0, 5).map((t) => ({ id: t.id, title: t.title, sub: t.dueDate, to: "/tasks" })) },
      ].filter((g) => g.items.length)
    : [];

  const finish = (fn: () => void) => {
    setQ("");
    onClose();
    fn();
  };

  return (
    <Modal open={open} onCancel={onClose} footer={null} closable={false} width={640} styles={{ content: { padding: 0 } }} destroyOnHidden>
      <div style={{ padding: 16, borderBottom: "1px solid var(--lx-border)" }}>
        <Input
          autoFocus
          size="large"
          variant="borderless"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          prefix={<Search size={20} style={{ color: "var(--lx-text-3)" }} />}
          placeholder={s("searchOrAsk")}
          onPressEnter={() => {
            const first = groups[0]?.items[0];
            if (first) finish(() => navigate(first.to));
            else if (q.trim()) finish(() => openAI(q.trim()));
          }}
        />
      </div>
      <div style={{ maxHeight: 420, overflowY: "auto", padding: "8px 0" }}>
        {q.trim() && (
          <button className="lx-list-row" onClick={() => finish(() => openAI(q.trim()))}>
            <Sparkles size={18} style={{ color: "var(--lx-plum-fg)" }} />
            <span>
              {s("askAI")}: <b>{q.trim()}</b>
            </span>
          </button>
        )}
        {groups.map((g) => (
          <div key={g.label}>
            <div style={{ padding: "10px 20px 4px", fontSize: 12, fontWeight: 600, color: "var(--lx-text-3)", textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {g.label}
            </div>
            {g.items.map((i) => (
              <button key={i.id} className="lx-list-row" onClick={() => finish(() => navigate(i.to))}>
                <span style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 500 }}>{i.title}</div>
                  {i.sub && <div style={{ fontSize: 12, color: "var(--lx-text-3)" }}>{i.sub}</div>}
                </span>
              </button>
            ))}
          </div>
        ))}
        {needle && groups.length === 0 && (
          <div style={{ padding: "12px 20px", color: "var(--lx-text-3)" }}>{s("noMatches")}</div>
        )}
        {!needle && <div style={{ padding: "12px 20px", color: "var(--lx-text-3)" }}>{s("searchHint")}</div>}
      </div>
    </Modal>
  );
}
