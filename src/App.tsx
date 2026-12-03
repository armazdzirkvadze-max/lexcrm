import { ColorModeProvider } from "@/components/color-mode";
import { AppShell } from "@/components/shell";
import { useLocale } from "@/i18n";
import i18n from "@/i18n/config";
import { findSection } from "@/lib/nav";
import { authProvider } from "@/providers/auth-provider";
import { dataProvider, liveProvider } from "@/providers/data-provider";
import { i18nProvider } from "@/providers/i18n-provider";
import { ApprovalsPage } from "@/routes/approvals";
import { ForgotPasswordPage, LoginPage, RegisterPage } from "@/routes/auth";
import { FirmSetupPage } from "@/routes/auth/setup";
import { CalendarPage } from "@/routes/calendar";
import { ClarificationsPage } from "@/routes/clarifications";
import { ClientsPage } from "@/routes/clients";
import { CompanyRegistrationPage } from "@/routes/company-registration";
import { ConsultationsPage } from "@/routes/consultations";
import { CourtCasesPage } from "@/routes/court-cases";
import { CourtDecisionsPage } from "@/routes/court-decisions";
import { DocumentsPage } from "@/routes/documents";
import { FeesPage } from "@/routes/finance/fees";
import { InvoicesPage } from "@/routes/finance/invoices";
import { LedgerPage } from "@/routes/finance/ledger";
import { MonthlyReportPage } from "@/routes/finance/monthly";
import { FirmKnowledgePage } from "@/routes/firm-knowledge";
import { InsightsPage } from "@/routes/insights";
import { KnowledgeOverviewPage } from "@/routes/knowledge";
import { LawAIPage } from "@/routes/law-ai";
import { LawLibraryPage } from "@/routes/laws";
import { MattersPage } from "@/routes/matters";
import { MessagesPage } from "@/routes/messages";
import { LegislativeNewsPage } from "@/routes/news";
import { NotesPage } from "@/routes/notes";
import { OverviewPage } from "@/routes/overview";
import { ClientReportsPage } from "@/routes/reports";
import { SettingsPage } from "@/routes/settings";
import { SignaturesPage } from "@/routes/signatures";
import { SubscriptionPage } from "@/routes/subscription";
import { SupportPage } from "@/routes/support";
import { TaskListPage } from "@/routes/tasks/list";
import { TeamPage } from "@/routes/team";
import { TemplatesPage } from "@/routes/templates";
import { ErrorComponent, useNotificationProvider } from "@refinedev/antd";
import { Authenticated, Refine, type ResourceProps } from "@refinedev/core";
import routerProvider, {
  DocumentTitleHandler,
  UnsavedChangesNotifier,
} from "@refinedev/react-router";
import { App as AntdApp } from "antd";
import enUS from "antd/locale/en_US";
import kaGE from "antd/locale/ka_GE";
import ruRU from "antd/locale/ru_RU";
import trTR from "antd/locale/tr_TR";
import dayjs from "dayjs";
import "dayjs/locale/ka";
import "dayjs/locale/ru";
import "dayjs/locale/tr";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";

const ANTD_LOCALES = { en: enUS, ka: kaGE, ru: ruRU, tr: trTR };

// Refine resources: only used for data and show/list URLs. The menu is the
// custom rail in components/shell (see lib/nav.ts).
const RESOURCES: ResourceProps[] = [
  { name: "clients", list: "/clients", show: "/clients/:id" },
  { name: "cases", list: "/matters", show: "/matters/:id" },
  { name: "tasks", list: "/tasks" },
  { name: "events", list: "/calendar" },
  { name: "billing", list: "/invoices" },
  { name: "invoices", list: "/invoices", show: "/invoices/:id" },
  { name: "ledger", list: "/ledger" },
];

export default function App() {
  const locale = useLocale();
  dayjs.locale(locale);

  return (
    <BrowserRouter>
      <ColorModeProvider locale={ANTD_LOCALES[locale]}>
        <AntdApp>
          <Refine
            routerProvider={routerProvider}
            dataProvider={dataProvider}
            liveProvider={liveProvider}
            authProvider={authProvider}
            i18nProvider={i18nProvider}
            notificationProvider={useNotificationProvider}
            resources={RESOURCES}
            options={{
              syncWithLocation: true,
              warnWhenUnsavedChanges: true,
              liveMode: "auto",
              disableTelemetry: true,
              title: { text: "LexCRM" },
            }}
          >
            <Routes>
              <Route
                element={
                  <Authenticated key="app">
                    <AppShell>
                      <Outlet />
                    </AppShell>
                  </Authenticated>
                }
              >
                <Route index element={<OverviewPage />} />
                <Route path="/clients/*" element={<ClientsPage />} />
                <Route path="/matters/*" element={<MattersPage />} />
                <Route path="/consultations/*" element={<ConsultationsPage />} />
                <Route path="/reports/*" element={<ClientReportsPage />} />
                <Route path="/insights/*" element={<InsightsPage />} />
                <Route path="/court-cases/*" element={<CourtCasesPage />} />
                <Route path="/documents/*" element={<DocumentsPage />} />
                <Route path="/approvals/*" element={<ApprovalsPage />} />
                <Route path="/signatures/*" element={<SignaturesPage />} />
                <Route path="/templates/*" element={<TemplatesPage />} />
                <Route path="/law-ai/*" element={<LawAIPage />} />
                <Route path="/company-registration/*" element={<CompanyRegistrationPage />} />
                <Route path="/knowledge/*" element={<KnowledgeOverviewPage />} />
                <Route path="/laws/*" element={<LawLibraryPage />} />
                <Route path="/news/*" element={<LegislativeNewsPage />} />
                <Route path="/court-decisions/*" element={<CourtDecisionsPage />} />
                <Route path="/clarifications/*" element={<ClarificationsPage />} />
                <Route path="/firm-knowledge/*" element={<FirmKnowledgePage />} />
                <Route path="/messages/*" element={<MessagesPage />} />
                <Route path="/invoices/*" element={<InvoicesPage />} />
                <Route path="/fees/*" element={<FeesPage />} />
                <Route path="/monthly-report/*" element={<MonthlyReportPage />} />
                <Route path="/ledger/*" element={<LedgerPage />} />
                <Route path="/tasks/*" element={<TaskListPage />} />
                <Route path="/calendar/*" element={<CalendarPage />} />
                <Route path="/notes/*" element={<NotesPage />} />
                <Route path="/settings/*" element={<SettingsPage />} />
                <Route path="/team/*" element={<TeamPage />} />
                <Route path="/subscription/*" element={<SubscriptionPage />} />
                <Route path="/support/*" element={<SupportPage />} />
                {/* Old addresses from the previous LexCRM. */}
                <Route path="/cases/*" element={<Navigate to="/matters" replace />} />
                <Route path="/billing" element={<Navigate to="/invoices" replace />} />
                <Route path="*" element={<ErrorComponent />} />
              </Route>

              <Route
                element={
                  <Authenticated key="auth" fallback={<Outlet />}>
                    <Navigate to="/" replace />
                  </Authenticated>
                }
              >
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              </Route>
              <Route path="/setup" element={<FirmSetupPage />} />
            </Routes>
            <UnsavedChangesNotifier />
            <DocumentTitleHandler
              handler={({ pathname }) => {
                const { section, tab } = findSection(pathname ?? "/");
                const key = tab?.key ?? section?.key;
                return key ? `${i18n.t(`app.nav.${key}`)} · LexCRM` : "LexCRM";
              }}
            />
          </Refine>
        </AntdApp>
      </ColorModeProvider>
    </BrowserRouter>
  );
}
