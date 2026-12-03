import {
  BookOpen,
  CheckSquare,
  CircleHelp,
  CreditCard,
  FileText,
  Home,
  MessageCircle,
  Receipt,
  Scale,
  Settings,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

// The app is organised like Clerix: a dark icon rail of sections, and each
// section has pill tabs (sub-pages) at the top of the page. Labels are keys
// under "app.nav" in src/messages/sections/nav/<lng>.json.

export interface NavTab {
  key: string;
  path: string;
}

export interface NavSection {
  key: string;
  icon: LucideIcon;
  /** First tab's path (or the page itself when there are no tabs). */
  path: string;
  tabs?: NavTab[];
  /** Opens the chats panel instead of navigating. */
  panel?: "chats";
}

export const MAIN_SECTIONS: NavSection[] = [
  { key: "overview", icon: Home, path: "/" },
  {
    key: "clientsSection",
    icon: Users,
    path: "/clients",
    tabs: [
      { key: "clients", path: "/clients" },
      { key: "matters", path: "/matters" },
      { key: "consultation", path: "/consultations" },
      { key: "reports", path: "/reports" },
      { key: "insights", path: "/insights" },
    ],
  },
  { key: "courtCases", icon: Scale, path: "/court-cases" },
  {
    key: "documentsSection",
    icon: FileText,
    path: "/documents",
    tabs: [
      { key: "documents", path: "/documents" },
      { key: "approvals", path: "/approvals" },
      { key: "signatures", path: "/signatures" },
      { key: "templates", path: "/templates" },
      { key: "lawAndAi", path: "/law-ai" },
      { key: "companyRegistration", path: "/company-registration" },
    ],
  },
  {
    key: "knowledgeBase",
    icon: BookOpen,
    path: "/knowledge",
    tabs: [
      { key: "kbOverview", path: "/knowledge" },
      { key: "lawLibrary", path: "/laws" },
      { key: "legislativeNews", path: "/news" },
      { key: "courtDecisions", path: "/court-decisions" },
      { key: "clarifications", path: "/clarifications" },
      { key: "firmKnowledge", path: "/firm-knowledge" },
    ],
  },
  { key: "chats", icon: MessageCircle, path: "/messages", panel: "chats" },
  {
    key: "finance",
    icon: Receipt,
    path: "/invoices",
    tabs: [
      { key: "invoices", path: "/invoices" },
      { key: "clientsAndFees", path: "/fees" },
      { key: "monthlyReport", path: "/monthly-report" },
      { key: "incomeAndExpenses", path: "/ledger" },
    ],
  },
  {
    key: "work",
    icon: CheckSquare,
    path: "/tasks",
    tabs: [
      { key: "tasks", path: "/tasks" },
      { key: "calendar", path: "/calendar" },
      { key: "notes", path: "/notes" },
    ],
  },
];

export const FOOTER_SECTIONS: NavSection[] = [
  { key: "settings", icon: Settings, path: "/settings" },
  { key: "team", icon: User, path: "/team" },
  { key: "subscription", icon: CreditCard, path: "/subscription" },
  { key: "support", icon: CircleHelp, path: "/support" },
];

const ALL = [...MAIN_SECTIONS, ...FOOTER_SECTIONS];

/** Does `pathname` belong to `path` ("/clients" owns "/clients/abc")? */
export const pathMatches = (pathname: string, path: string) =>
  path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(path + "/");

/** The section (and tab) a URL belongs to. */
export function findSection(pathname: string) {
  for (const section of ALL) {
    const tab = section.tabs?.find((t) => pathMatches(pathname, t.path));
    if (tab) return { section, tab };
    if (pathMatches(pathname, section.path)) return { section, tab: undefined };
  }
  return { section: undefined, tab: undefined };
}
