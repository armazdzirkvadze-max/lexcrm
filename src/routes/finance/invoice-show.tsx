import { useST } from "@/components/use-t";
import { fullProfile, profileReady, useFirm } from "@/lib/firm";
import { fmtDate, viewStatus } from "@/lib/invoices";
import type { Client, Invoice } from "@/lib/types";
import type { Identity } from "@/providers/auth-provider";
import { money } from "@/utilities";
import { useGetIdentity, useOne } from "@refinedev/core";
import { Alert, Button, Popconfirm, Result, Space, Spin } from "antd";
import { ArrowLeft, CheckCircle2, Printer, Send, Trash2, Undo2 } from "lucide-react";
import { useNavigate, useParams } from "react-router";
import { useInvoiceActions } from "./invoice-actions";
import { InvoiceStatusChip } from "./invoice-status";

// The printed invoice is always Georgian + English, whatever the app language.
const L = {
  invoice: ["ინვოისი", "Invoice"],
  number: ["ნომერი", "No."],
  issueDate: ["გამოწერის თარიღი", "Issue date"],
  dueDate: ["გადახდის ვადა", "Due date"],
  supplier: ["მიმწოდებელი", "Supplier"],
  billTo: ["მყიდველი", "Bill to"],
  description: ["აღწერა", "Description"],
  date: ["თარიღი", "Date"],
  hours: ["საათი", "Hours"],
  rate: ["განაკვეთი", "Rate"],
  amount: ["თანხა", "Amount"],
  subtotal: ["ჯამი", "Subtotal"],
  vat: ["დღგ", "VAT"],
  noVat: ["დღგ-ს გარეშე", "VAT not applied"],
  total: ["სულ გადასახდელი", "Total due"],
  currency: ["ვალუტა", "Currency"],
  notes: ["შენიშვნა", "Notes"],
  paid: ["გადახდილია", "Paid"],
  idCode: ["ს/კ", "ID code"],
  bankDetails: ["საბანკო რეკვიზიტები", "Bank details"],
  beneficiary: ["მიმღები", "Beneficiary"],
  bank: ["ბანკი", "Bank"],
  account: ["ანგარიში", "Account"],
} as const;

function Bi({ k, strong }: { k: keyof typeof L; strong?: boolean }) {
  const [ka, en] = L[k];
  return (
    <span className="lx-bi">
      <span style={strong ? { fontWeight: 600 } : undefined}>{ka}</span>
      <span className="lx-bi-en">{en}</span>
    </span>
  );
}

export function InvoiceShowPage() {
  const f = useST("finance");
  const c = useST("common");
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const actions = useInvoiceActions();
  const { data: me } = useGetIdentity<Identity>();
  const { profile: liveProfile } = useFirm();
  const { result: inv, query } = useOne<Invoice>({ resource: "invoices", id });
  const { result: client } = useOne<Client>({
    resource: "clients",
    id: inv?.clientId ?? "",
    queryOptions: { enabled: !!inv?.clientId },
  });

  if (query.isLoading) return <Spin style={{ display: "block", margin: "80px auto" }} />;
  if (!inv)
    return (
      <Result
        status="404"
        title={f("notFound")}
        extra={<Button onClick={() => navigate("/invoices")}>{f("backToInvoices")}</Button>}
      />
    );

  const status = viewStatus(inv);
  const lines = inv.lines ?? [];
  const hasHours = lines.some((l) => l.hours);
  // Details saved with the invoice; invoices made before Settings was filled in use today's.
  const issuer = fullProfile(inv.issuer?.legalName ? inv.issuer : liveProfile);
  const firmName = issuer.legalName || me?.firmName || "";
  const hasBank = !!(issuer.iban || issuer.bankName);

  return (
    <>
      <div className="lx-no-print" style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", marginBottom: 20 }}>
        <Button type="text" icon={<ArrowLeft size={16} />} onClick={() => navigate("/invoices")}>
          {f("invoices")}
        </Button>
        <h1 className="lx-serif" style={{ margin: 0, fontSize: 28, fontWeight: 500 }}>{inv.number}</h1>
        <InvoiceStatusChip invoice={inv} />
        <Space wrap style={{ marginLeft: "auto" }}>
          {inv.status === "Draft" && (
            <Button icon={<Send size={16} />} onClick={() => actions.markSent(inv)}>
              {f("markSent")}
            </Button>
          )}
          {inv.status !== "Paid" ? (
            <Button icon={<CheckCircle2 size={16} />} onClick={() => actions.markPaid(inv)}>
              {f("markPaid")}
            </Button>
          ) : (
            <Button icon={<Undo2 size={16} />} onClick={() => actions.markUnpaid(inv)}>
              {f("markUnpaid")}
            </Button>
          )}
          <Button type="primary" icon={<Printer size={16} />} onClick={() => window.print()}>
            {f("printPdf")}
          </Button>
          <Popconfirm
            title={f("deleteInvoice")}
            description={f("deleteInvoiceMsg")}
            okText={c("delete")}
            cancelText={c("cancel")}
            okButtonProps={{ danger: true }}
            onConfirm={async () => {
              if (await actions.remove(inv)) navigate("/invoices");
            }}
          >
            <Button danger icon={<Trash2 size={16} />} aria-label={c("delete")} />
          </Popconfirm>
        </Space>
      </div>

      {!profileReady(issuer) && (
        <Alert
          className="lx-no-print"
          type="warning"
          showIcon
          message={f("issuerMissing")}
          action={
            <Button size="small" onClick={() => navigate("/settings")}>
              {f("openSettings")}
            </Button>
          }
          style={{ marginBottom: 20, maxWidth: 860 }}
        />
      )}

      <article className="lx-invoice-paper">
        <header className="lx-inv-head">
          <div>
            {issuer.logoUrl && <img className="lx-inv-logo" src={issuer.logoUrl} alt="" />}
            <div className="lx-inv-firm">{firmName}</div>
            {issuer.legalNameEn && <div className="lx-inv-firm-en">{issuer.legalNameEn}</div>}
            <div className="lx-inv-issuer">
              {issuer.idCode && (
                <div>
                  {L.idCode[0]} / {L.idCode[1]}: {issuer.idCode}
                </div>
              )}
              {issuer.address && <div>{issuer.address}</div>}
              {issuer.addressEn && <div>{issuer.addressEn}</div>}
              {[issuer.phone, issuer.email, issuer.website].filter(Boolean).join(" · ") && (
                <div>{[issuer.phone, issuer.email, issuer.website].filter(Boolean).join(" · ")}</div>
              )}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div className="lx-inv-title">
              {L.invoice[0]} <span>/ {L.invoice[1]}</span>
            </div>
            <div className="lx-inv-number">{inv.number}</div>
          </div>
        </header>

        <section className="lx-inv-meta">
          <div>
            <Bi k="billTo" strong />
            <div className="lx-inv-party">
              <div style={{ fontWeight: 600 }}>{client?.company || client?.name}</div>
              {client?.company && client.name && <div>{client.name}</div>}
              {client?.email && <div>{client.email}</div>}
              {client?.phone && <div>{client.phone}</div>}
            </div>
          </div>
          <dl className="lx-inv-dates">
            <dt><Bi k="issueDate" /></dt>
            <dd>{fmtDate(inv.issueDate)}</dd>
            <dt><Bi k="dueDate" /></dt>
            <dd>{fmtDate(inv.dueDate)}</dd>
            <dt><Bi k="currency" /></dt>
            <dd>{inv.currency || "USD"}</dd>
          </dl>
        </section>

        <table className="lx-inv-table">
          <thead>
            <tr>
              <th><Bi k="description" /></th>
              {hasHours && <th className="num"><Bi k="date" /></th>}
              {hasHours && <th className="num"><Bi k="hours" /></th>}
              {hasHours && <th className="num"><Bi k="rate" /></th>}
              <th className="num"><Bi k="amount" /></th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={i}>
                <td>{l.description}</td>
                {hasHours && <td className="num">{fmtDate(l.date)}</td>}
                {hasHours && <td className="num">{l.hours || ""}</td>}
                {hasHours && <td className="num">{l.rate ? money(l.rate, 2) : ""}</td>}
                <td className="num">{money(l.amount, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="lx-inv-totals">
          <Bi k="subtotal" />
          <span>{money(inv.subtotal, 2)}</span>
          {inv.vatRate ? (
            <>
              <span className="lx-bi">
                <span>{L.vat[0]} {inv.vatRate}%</span>
                <span className="lx-bi-en">{L.vat[1]} {inv.vatRate}%</span>
              </span>
              <span>{money(inv.vat, 2)}</span>
            </>
          ) : (
            <>
              <Bi k="noVat" />
              <span>{money(0, 2)}</span>
            </>
          )}
          <span className="lx-inv-grand"><Bi k="total" strong /></span>
          <span className="lx-inv-grand">{money(inv.total, 2)}</span>
        </div>

        {inv.notes && (
          <section style={{ marginTop: 28 }}>
            <Bi k="notes" strong />
            <div style={{ whiteSpace: "pre-wrap", marginTop: 6 }}>{inv.notes}</div>
          </section>
        )}

        {hasBank && (
          <section className="lx-inv-bank">
            <Bi k="bankDetails" strong />
            <dl>
              <dt><Bi k="beneficiary" /></dt>
              <dd>{[firmName, issuer.legalNameEn].filter(Boolean).join(" / ")}</dd>
              {issuer.bankName && (
                <>
                  <dt><Bi k="bank" /></dt>
                  <dd>{issuer.bankName}</dd>
                </>
              )}
              {issuer.iban && (
                <>
                  <dt><Bi k="account" /></dt>
                  <dd>IBAN {issuer.iban.replace(/(.{4})/g, "$1 ").trim()}</dd>
                </>
              )}
              {issuer.swift && (
                <>
                  <dt>SWIFT</dt>
                  <dd>{issuer.swift}</dd>
                </>
              )}
            </dl>
          </section>
        )}

        {issuer.footer && <footer className="lx-inv-footer">{issuer.footer}</footer>}

        {status === "Paid" && (
          <div className="lx-inv-paid">
            {L.paid[0]} / {L.paid[1]} · {fmtDate(inv.paidDate)}
          </div>
        )}
      </article>
    </>
  );
}
