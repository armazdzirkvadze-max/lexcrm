import { CustomAvatar } from "@/components/custom-avatar";
import { useShell } from "@/components/shell";
import { Card, IconTile, StatCard, type Tone } from "@/components/ui";
import { useST } from "@/components/use-t";
import { useLocale } from "@/i18n";
import { LEGAL_NEWS_RESOURCE, type LegalNews } from "@/lib/legal-news";
import type { CalEvent, Case, CaseDocument, Client, Firm, Task } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { loadFirm } from "@/providers/session";
import { useGetIdentity, useList } from "@refinedev/core";
import { Checkbox, Modal } from "antd";
import dayjs from "dayjs";
import {
  ArrowUp,
  Building2,
  Calendar,
  CheckSquare,
  ChevronRight,
  Clock,
  Cloud,
  FileText,
  LayoutGrid,
  BookOpen,
  MessageCircle,
  Paperclip,
  Receipt,
  Scale,
  ScrollText,
  Sparkles,
  Users,
  Workflow,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";

const all = { pagination: { mode: "off" as const } };

export function OverviewPage() {
  const o = useST("overview");
  const locale = useLocale();
  const navigate = useNavigate();
  const { openAI } = useShell();
  const { data: me } = useGetIdentity<Identity>();
  const tasks = useList<Task>({ resource: "tasks", ...all });
  const events = useList<CalEvent>({ resource: "events", ...all });
  const cases = useList<Case>({ resource: "cases", ...all });
  const clients = useList<Client>({ resource: "clients", ...all });
  const docs = useList<CaseDocument>({ resource: "documents", ...all, sorters: [{ field: "uploadedAt", order: "desc" }] });

  const today = dayjs().format("YYYY-MM-DD");
  const weekEnd = dayjs().endOf("week").add(1, "day").format("YYYY-MM-DD");
  const T = tasks.result?.data ?? [];
  const E = events.result?.data ?? [];
  const open = T.filter((t) => t.status !== "Done");
  const urgent = open.filter((t) => t.priority === "High").length;
  const overdue = open.filter((t) => t.dueDate && t.dueDate < today).length;
  const hearings = E.filter((e) => e.type === "Court" && e.date >= today && e.date <= weekEnd).length;
  const todays = E.filter((e) => e.date === today).sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  const activeMatters = (cases.result?.data ?? []).filter((c) => c.status === "Active").length;
  const latestDoc = docs.result?.data?.[0];

  const hour = new Date().getHours();
  const greeting = hour < 5 ? "goodEvening" : hour < 12 ? "goodMorning" : hour < 18 ? "goodAfternoon" : "goodEvening";
  const firstName = (me?.name || me?.email || "").split(/[@\s.]/)[0];
  const name = firstName ? firstName[0].toUpperCase() + firstName.slice(1) : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <div style={{ display: "flex", gap: 24, alignItems: "flex-end", flexWrap: "wrap" }}>
        <div style={{ flex: "1 1 420px", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--lx-text-2)", fontSize: 16 }}>
            {dayjs().locale(locale).format("D MMM YYYY")}
            <Weather />
          </div>
          <h1 className="lx-serif" style={{ fontSize: 56, lineHeight: 1.1, margin: "6px 0 18px", color: "var(--lx-ink)" }}>
            {o(greeting, { name })}
          </h1>
          <Quote />
        </div>
        <div className="lx-grid cols-3" style={{ flex: "1 1 640px" }}>
          <StatCard icon={<Zap size={20} />} value={urgent} label={o("urgent")} onClick={() => navigate("/tasks")} />
          <StatCard icon={<Clock size={20} />} value={overdue} label={o("overdue")} tone={overdue ? "red" : "plum"} onClick={() => navigate("/tasks")} />
          <StatCard icon={<Calendar size={20} />} value={hearings} label={o("hearingsThisWeek")} onClick={() => navigate("/calendar")} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2.3fr) minmax(280px, 1fr)", gap: 24 }} className="lx-overview-hero">
        <AIHero onAsk={(q) => openAI(q)} />
        <Card padding={24} style={{ display: "flex", flexDirection: "column" }}>
          <Link to="/calendar" className="lx-card-title" style={{ paddingBottom: 14, borderBottom: "1px solid var(--lx-border)" }}>
            <Calendar size={20} /> {o("todaysSchedule")}
            <ChevronRight size={18} style={{ marginLeft: "auto", color: "var(--lx-text-3)" }} />
          </Link>
          {todays.length === 0 ? (
            <div style={{ textAlign: "center", color: "var(--lx-text-2)", marginTop: 32, fontSize: 16 }}>{o("noMeetingsToday")}</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {todays.map((e) => (
                <div key={e.id} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span style={{ fontWeight: 600, minWidth: 48 }}>{e.time || "--:--"}</span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 500 }}>{e.title}</div>
                    {e.location && <div style={{ fontSize: 13, color: "var(--lx-text-3)" }}>{e.location}</div>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="lx-grid cols-4">
        <QuickCard to="/matters" icon={<Scale size={20} />} tone="plum" title={o("matters")} text={o("activeMatters", { count: activeMatters })} />
        <QuickCard
          to="/documents"
          icon={<FileText size={20} />}
          tone="blue"
          title={o("documents")}
          text={latestDoc ? o("latestDoc", { date: dayjs(latestDoc.uploadedAt).format("D MMM YYYY, HH:mm") }) : o("noDocuments")}
        />
        <QuickCard
          to="/calendar"
          icon={<Calendar size={20} />}
          tone="amber"
          title={o("calendar")}
          text={todays.length ? o("eventsToday", { count: todays.length }) : o("calendarFree")}
        />
        <QuickCard to="/clients" icon={<Users size={20} />} tone="green" title={o("clients")} text={o("activeClients", { count: clients.result?.data?.length ?? 0 })} />
      </div>

      <NewsStrip />
      <DigitalOffice me={me} />
      <MyDesk />
    </div>
  );
}

function Weather() {
  const [temp, setTemp] = useState<number | null>(null);
  const o = useST("overview");
  useEffect(() => {
    // Open-Meteo: free, no key. Tbilisi coordinates.
    fetch("https://api.open-meteo.com/v1/forecast?latitude=41.69&longitude=44.83&current=temperature_2m")
      .then((r) => r.json())
      .then((d: { current?: { temperature_2m?: number } }) => {
        if (typeof d.current?.temperature_2m === "number") setTemp(Math.round(d.current.temperature_2m));
      })
      .catch(() => undefined);
  }, []);
  if (temp === null) return null;
  return (
    <span className="lx-chip" style={{ background: "var(--lx-violet-bg)", color: "var(--lx-text)", height: 28, fontSize: 14 }}>
      <Cloud size={14} style={{ color: "var(--lx-violet-fg)" }} /> {temp}° {o("tbilisi")}
    </span>
  );
}

// Quote of the day; texts are translated under overview.quotes.
const QUOTE_AUTHORS = ["Seneca", "Cicero", "William E. Gladstone", "John Locke", "Seneca", "Aristotle", "Marcus Aurelius"];

function Quote() {
  const o = useST("overview");
  const i = dayjs().diff(dayjs().startOf("year"), "day") % QUOTE_AUTHORS.length;
  return (
    <blockquote style={{ margin: 0, paddingLeft: 20, borderLeft: "2px solid var(--lx-border-strong)" }}>
      <div className="lx-serif" style={{ fontStyle: "italic", fontSize: 21, color: "var(--lx-text)" }}>
        „{o(`quotes.q${i}`)}“
      </div>
      <div style={{ color: "var(--lx-text-3)", marginTop: 6 }}>{QUOTE_AUTHORS[i]}</div>
    </blockquote>
  );
}

function AIHero({ onAsk }: { onAsk: (q: string) => void }) {
  const o = useST("overview");
  const [text, setText] = useState("");
  const submit = () => {
    if (!text.trim()) return;
    onAsk(text.trim());
    setText("");
  };
  return (
    <section className="lx-ai-hero" aria-label={o("aiTitle")}>
      <div style={{ textAlign: "center" }}>
        <div className="lx-serif" style={{ fontSize: 44, display: "inline-flex", alignItems: "center", gap: 14 }}>
          <Sparkles size={26} style={{ color: "var(--lx-accent)" }} /> {o("aiTitle")}
        </div>
        <div style={{ opacity: 0.85, fontSize: 17, marginTop: 6 }}>{o("aiSubtitle")}</div>
      </div>
      <div className="lx-ai-input">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={o("aiPlaceholder")}
          aria-label={o("aiPlaceholder")}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Paperclip size={20} style={{ opacity: 0.7 }} aria-hidden />
          <button className="lx-ai-send" onClick={submit} aria-label={o("send")}>
            <ArrowUp size={22} />
          </button>
        </div>
      </div>
      <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginTop: 22 }}>
        {["suggestLaw", "suggestLetter"].map((k) => (
          <button key={k} className="lx-ai-chip" onClick={() => onAsk(o(k))}>
            <Sparkles size={15} style={{ color: "var(--lx-accent)" }} /> {o(k)}
          </button>
        ))}
      </div>
    </section>
  );
}

function QuickCard({ to, icon, tone, title, text }: { to: string; icon: ReactNode; tone: Tone; title: string; text: string }) {
  const navigate = useNavigate();
  return (
    <Card onClick={() => navigate(to)} padding="20px 22px">
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
        <IconTile icon={icon} tone={tone} size={46} />
        <span style={{ fontSize: 19, fontWeight: 600 }}>{title}</span>
        <ChevronRight size={18} style={{ marginLeft: "auto", color: "var(--lx-text-3)" }} />
      </div>
      <div style={{ color: "var(--lx-text-2)", fontSize: 16 }}>{text}</div>
    </Card>
  );
}

function NewsStrip() {
  const o = useST("overview");
  const { result } = useList<LegalNews>({
    resource: LEGAL_NEWS_RESOURCE,
    pagination: { pageSize: 8, currentPage: 1, mode: "server" },
    sorters: [{ field: "date", order: "desc" }],
  });
  const items = result?.data ?? [];
  return (
    <div className="lx-news-strip">
      <div className="lx-news-strip-label">
        <span style={{ width: 9, height: 9, borderRadius: 5, background: "#f0565b" }} />
        {o("legislationNews")}
      </div>
      <div className="lx-news-strip-items">
        {items.length === 0 && <span style={{ opacity: 0.7 }}>{o("noNews")}</span>}
        {items.map((n) => (
          <a key={n.id} href={n.url || undefined} target="_blank" rel="noreferrer">
            <span style={{ width: 6, height: 6, borderRadius: 3, background: "#c9b6f2" }} />
            {n.source && <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: "0.05em", opacity: 0.75, textTransform: "uppercase" }}>{n.source}</span>}
            <span style={{ fontWeight: 500 }}>{n.title}</span>
            <span style={{ opacity: 0.55, fontSize: 13 }}>{dayjs(n.date).format("D MMM YYYY")}</span>
          </a>
        ))}
      </div>
      <Link to="/news" className="lx-news-strip-more">
        {o("allNews")} →
      </Link>
    </div>
  );
}

function DigitalOffice({ me }: { me?: Identity | null }) {
  const o = useST("overview");
  const { openChats } = useShell();
  const [firm, setFirm] = useState<Firm | null>(null);
  useEffect(() => {
    loadFirm().then(setFirm).catch(() => undefined);
  }, []);
  const members = firm?.members?.length ? firm.members : me ? [{ uid: me.id, email: me.email, role: me.role, joinedAt: "" }] : [];

  return (
    <Card padding={32}>
      <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
        <h2 className="lx-serif" style={{ fontSize: 34, margin: 0, color: "var(--lx-ink)" }}>{o("digitalOffice")}</h2>
        <span className="lx-chip" style={{ background: "var(--lx-green-bg)", color: "var(--lx-green-fg)", height: 30, fontSize: 14 }}>
          <span style={{ width: 8, height: 8, borderRadius: 4, background: "currentColor" }} />
          {o("teamCount", { count: members.length })}
        </span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginBottom: 28 }}>
        {members.map((m) => (
          <div key={m.uid} style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 220 }}>
            <CustomAvatar name={m.email} size={46} />
            <div>
              <div style={{ fontWeight: 600 }}>
                {m.email.split("@")[0]}
                {m.uid === me?.id && <span style={{ color: "var(--lx-text-3)", fontWeight: 400 }}> · {o("you")}</span>}
              </div>
              <div style={{ color: "var(--lx-text-3)", fontSize: 14 }}>{m.role === "Admin" ? o("admin") : o("member")}</div>
            </div>
          </div>
        ))}
      </div>
      <button className="lx-btn-ink" onClick={openChats}>
        <Building2 size={18} /> {o("enterOffice")}
      </button>
    </Card>
  );
}

const DESK_TILES: { key: string; icon: ReactNode; tone: Tone; to: string }[] = [
  { key: "court", icon: <Scale size={24} />, tone: "red", to: "/court-cases" },
  { key: "playbooks", icon: <Workflow size={24} />, tone: "blue", to: "/templates" },
  { key: "knowledgeBase", icon: <BookOpen size={24} />, tone: "violet", to: "/knowledge" },
  { key: "finance", icon: <Receipt size={24} />, tone: "green", to: "/invoices" },
  { key: "messages", icon: <MessageCircle size={24} />, tone: "teal", to: "/messages" },
  { key: "tasks", icon: <CheckSquare size={24} />, tone: "pink", to: "/tasks" },
  { key: "templates", icon: <ScrollText size={24} />, tone: "amber", to: "/templates" },
  { key: "lawAndAi", icon: <Sparkles size={24} />, tone: "plum", to: "/law-ai" },
];

const DESK_KEY = "lexcrm-desk";

function MyDesk() {
  const o = useST("overview");
  const navigate = useNavigate();
  const [arranging, setArranging] = useState(false);
  const [hidden, setHidden] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DESK_KEY) ?? "[]") as string[];
    } catch {
      return [];
    }
  });
  const save = (next: string[]) => {
    setHidden(next);
    try {
      localStorage.setItem(DESK_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked */
    }
  };
  const tiles = useMemo(() => DESK_TILES.filter((t) => !hidden.includes(t.key)), [hidden]);

  return (
    <section>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 16 }}>
        <h2 style={{ fontSize: 22, fontWeight: 600, margin: 0 }}>{o("myDesk")}</h2>
        <button
          onClick={() => setArranging(true)}
          style={{ marginLeft: "auto", border: 0, background: "transparent", cursor: "pointer", display: "inline-flex", gap: 8, alignItems: "center", fontSize: 16, fontWeight: 500, color: "var(--lx-text)" }}
        >
          <LayoutGrid size={18} /> {o("arrange")}
        </button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(170px, 1fr))", gap: 18 }}>
        {tiles.map((t) => (
          <Card key={t.key} onClick={() => navigate(t.to)} padding="20px 12px" style={{ textAlign: "center" }}>
            <IconTile icon={t.icon} tone={t.tone} size={68} radius={20} />
            <div style={{ marginTop: 14, fontWeight: 600, fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {o(`desk.${t.key}`)}
            </div>
          </Card>
        ))}
      </div>
      <Modal open={arranging} title={o("arrangeTitle")} onCancel={() => setArranging(false)} onOk={() => setArranging(false)} cancelButtonProps={{ style: { display: "none" } }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {DESK_TILES.map((t) => (
            <Checkbox
              key={t.key}
              checked={!hidden.includes(t.key)}
              onChange={(e) => save(e.target.checked ? hidden.filter((h) => h !== t.key) : [...hidden, t.key])}
            >
              {o(`desk.${t.key}`)}
            </Checkbox>
          ))}
        </div>
      </Modal>
    </section>
  );
}
