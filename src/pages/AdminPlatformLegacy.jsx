import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  adminAction,
  getAdminList,
  getAdminRecord,
  getPlatformSettings,
  savePlatformSettings,
} from "../api/platformApi";
import { Plus, Search, SearchX, UserCheck } from "lucide-react";
import Overview from "../components/admin/Overview";
import TokenGrant from "../components/admin/TokenGrant";
import UserProfile from "../components/admin/UserProfile";
import { LoadState } from "../components/admin/LoadState";
import { useLoad } from "../components/admin/useLoad";
import { Avatar, BackLink, Empty, Notice, PageHead, Status, When } from "../components/booking/ui";
import { bookingStatus, formatBoth, formatDateTime, formatMoney, formatTokens, statusLabel } from "../utils/bookingFormat";
import "../styles/bookings.css";
import "../styles/admin.css";

const who = (user) => (user ? <>{user.fullName || "Unnamed"}<br /><small className="bk-muted">{user.email}</small></> : "—");
const when = (value) => <When value={value} />;

const state = (value, text) => <Status value={value}>{text || statusLabel(value)}</Status>;
const bookingState = (row) => (row.appointment?.status && row.appointment.status !== "CONFIRMED" ? row.appointment.status : row.closedReason || row.status);

const VIEWS = {
  users: {
    label: "Users and roles", short: "Users", search: "Name or email", detail: "users",
    filters: [["", "All roles"], ["USER", "Members"], ["PRACTITIONER", "Practitioners"], ["RESORT_OWNER", "Resort owners"], ["SUPER_ADMIN", "Super admins"]],
    columns: [["User", (row) => <span className="ad-person"><Avatar name={row.fullName || "Unnamed"} /><span>{who(row)}</span></span>], ["Role", (row) => <span className="ad-role">{statusLabel(row.role)}</span>], ["Wallet", (row) => <span className="ad-money">{formatTokens(row.tokenWallet?.balance)}</span>], ["Joined", (row) => when(row.createdAt)]],
  },
  practitioners: {
    label: "Practitioners", search: "Name or email", detail: "practitioners",
    filters: [["", "All"], ["PENDING_REVIEW", "Pending review"], ["APPROVED", "Approved"], ["REJECTED", "Rejected"], ["SUSPENDED", "Suspended"], ["DRAFT", "Draft"]],
    columns: [["Practitioner", (row) => who(row.user)], ["Approval", (row) => state(row.approvalStatus)], ["Visible", (row) => (row.isVisible ? "Yes" : "No")], ["Profile price", (row) => formatMoney(row.sessionPrice, row.currency || "INR")]],
  },
  bookings: {
    label: "Bookings", search: "Name, email or topic", detail: "bookings",
    filters: [["", "All"], ["PENDING", "Awaiting confirmation"], ["TIME_PROPOSED", "Time suggested"], ["RESCHEDULE_REQUESTED", "Reschedule requested"], ["CONFIRMED", "Confirmed"], ["DECLINED", "Declined"], ["CLOSED", "Closed"], ["EXPIRED", "Expired"]],
    columns: [["Created", (row) => when(row.createdAt)], ["Member", (row) => who(row.user)], ["Practitioner", (row) => who(row.practitioner.user)], ["Status", (row) => state(bookingState(row), bookingStatus(bookingState(row)))], ["Session", (row) => when(row.appointment?.scheduledStart || row.requestedStart)], ["Payment", (row) => (row.payment ? `${formatTokens(row.payment.amount)} ${statusLabel(row.payment.status).toLowerCase()}` : "—")]],
  },
  payments: {
    label: "Payments, held funds and refunds", short: "Payments", search: "Payer or provider", detail: "payments",
    filters: [["", "All payments"], ["HELD", "Held funds"], ["RELEASED", "Released"], ["REFUNDS", "Refunds"], ["DISPUTED", "Disputed"]],
    columns: [["Date", (row) => when(row.createdAt)], ["Payer", (row) => who(row.payer)], ["Provider", (row) => who(row.providerUser)], ["Total", (row) => formatBoth(row.amount, row.tokenRateInr)], ["Fee", (row) => `${Number(row.feePercent)}% = ${formatTokens(row.status === "REFUNDED" ? 0 : row.platformAmount)}`], ["Refunded", (row) => formatTokens(row.refundedAmount)], ["Status", (row) => state(row.disputedAt ? "DISPUTED" : row.status, `${statusLabel(row.status)}${row.disputedAt ? ", disputed" : ""}`)]],
  },
  earnings: {
    label: "Earnings", search: "Name or email", detail: "practitioners", detailId: (row) => row.practitionerProfile?.id,
    columns: [["Provider", (row) => who(row)], ["Gross", (row) => formatTokens(row.earnings.gross)], ["Fees", (row) => formatTokens(row.earnings.fees)], ["Net", (row) => formatTokens(row.earnings.net)], ["Pending", (row) => formatTokens(row.earnings.pending)], ["Available", (row) => formatTokens(row.earnings.available)], ["Reserved", (row) => formatTokens(row.earnings.reserved)], ["Paid out", (row) => formatTokens(row.earnings.paidOut)]],
  },
  payouts: {
    label: "Cash-out requests", short: "Cash-outs", search: "Name or email", detail: "payouts",
    filters: [["", "All"], ["REQUESTED", "To review"], ["APPROVED", "Approved"], ["PAID", "Paid"], ["REJECTED", "Rejected"], ["FAILED", "Failed"]],
    columns: [["Requested", (row) => when(row.createdAt)], ["Practitioner", (row) => who(row.user)], ["Tokens", (row) => formatTokens(row.amount)], ["Pay out", (row) => formatMoney(row.amountInr)], ["Status", (row) => state(row.status)], ["Reference", (row) => row.paymentReference || "—"]],
  },
  audit: {
    label: "Audit log", search: "Action, reason or record id",
    columns: [["When", (row) => when(row.createdAt)], ["Actor", (row) => row.actorName], ["Action", (row) => statusLabel(row.action)], ["Record", (row) => <>{statusLabel(row.targetType)}<br /><small className="bk-muted">{row.targetId}</small></>], ["Reason", (row) => row.reason], ["Change", (row) => <details><summary>Before and after</summary><pre className="bk-json">{JSON.stringify({ before: row.before, after: row.after }, null, 2)}</pre></details>]],
  },
};

const TABS = [["overview", "Overview"], ...Object.entries(VIEWS).map(([key, view]) => [key, view.label, view.short]), ["settings", "Fees and rules"]];

export default function AdminPlatformPage() {
  const [params, setParams] = useSearchParams();
  const [range, setRange] = useState("30d");
  const view = TABS.some(([key]) => key === params.get("view")) ? params.get("view") : "overview";
  const recordId = params.get("id");

  return (
    <div className="bk-page ad-page">
      <PageHead
        title="Admin Platform"
        tools={<nav className="bk-actions" aria-label="Related admin tools"><Link className="bk-button bk-secondary" to="/admin/practitioners"><UserCheck size={16} aria-hidden="true" />Practitioner approvals</Link></nav>}
      >
        <p>Users, bookings, money and platform rules.</p>
      </PageHead>
      <nav className="bk-nav" aria-label="Admin sections">
        {TABS.map(([key, label, short]) => <button type="button" key={key} aria-label={label} title={short ? label : undefined} aria-current={view === key ? "page" : undefined} onClick={() => setParams({ view: key })}>{short || label}</button>)}
      </nav>
      {view === "overview" && <Overview range={range} setRange={setRange} open={(target, filter) => setParams(filter ? { view: target, filter } : { view: target })} />}
      {view === "settings" && <Settings />}
      {VIEWS[view] && (recordId && view !== "audit"
        ? <Detail key={`${view}-${recordId}`} view={view === "earnings" ? "practitioners" : view} recordId={recordId} back={() => { const next = new URLSearchParams(params); next.delete("id"); setParams(next); }} />
        : <List key={view} view={view} params={params} setParams={setParams} />)}
    </div>
  );
}

function List({ view, params, setParams }) {
  const config = VIEWS[view];
  const q = params.get("q") || "";
  const filter = params.get("filter") || "";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [text, setText] = useState(q);
  const [granting, setGranting] = useState(null);
  const [granted, setGranted] = useState("");
  const state = useLoad(() => getAdminList(view, { q, filter, page }), `${view}|${q}|${filter}|${page}`);
  const data = state.loading ? null : state.data;
  const update = (patch) => {
    const next = { view, q, filter, page: "", ...patch };
    setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)));
  };
  return (
    <section className="bk-card">
      <h2>{config.label}</h2>
      <form className="bk-toolbar" role="search" onSubmit={(event) => { event.preventDefault(); update({ q: text.trim() }); }}>
        <div className="bk-search"><Search size={16} aria-hidden="true" /><input className="bk-input" type="search" aria-label="Search" value={text} placeholder={config.search} onChange={(event) => setText(event.target.value)} /></div>
        {config.filters && <select className="bk-input" aria-label="Filter" value={filter} onChange={(event) => update({ filter: event.target.value })}>{config.filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>}
        <button type="submit" className="bk-button">Search</button>
      </form>
      {granted && <Notice tone="success">{granted}</Notice>}
      {granting && <TokenGrant user={granting} onClose={() => setGranting(null)} onDone={(message) => { setGranting(null); setGranted(message); state.reload(); }} />}
      <LoadState {...state} />
      {data && data.rows.length === 0 && <Empty icon={SearchX} title="No matching records.">Try a different search or filter.</Empty>}
      {data && data.rows.length > 0 && (
        <div className={`bk-table bk-cards${view === "users" ? " ad-users" : ""}`}>
          <table>
            <thead><tr>{config.columns.map(([label]) => <th key={label}>{label}</th>)}{config.detail && <th><span className="bk-visually-hidden">Details</span></th>}</tr></thead>
            <tbody>
              {data.rows.map((row) => {
                const target = config.detailId ? config.detailId(row) : row.id;
                return (
                  <tr key={row.id}>
                    {config.columns.map(([label, render]) => <td key={label} data-label={label}><span>{render(row)}</span></td>)}
                    {config.detail && (
                      <td data-label="">
                        <div className="ad-row-actions">
                          {view === "users" && <button type="button" className="bk-button" aria-label={`Add tokens for ${row.fullName || row.email}`} onClick={() => { setGranted(""); setGranting(row); }}><Plus size={15} aria-hidden="true" />Add tokens</button>}
                          {target && <button type="button" className="bk-button bk-secondary" onClick={() => update({ page: String(page), id: target })}>View</button>}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {data && data.pagination.totalPages > 1 && (
        <div className="bk-pager">
          <button type="button" className="bk-button bk-secondary" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>Previous</button>
          <span>Page {page} of {data.pagination.totalPages}</span>
          <button type="button" className="bk-button bk-secondary" disabled={page >= data.pagination.totalPages} onClick={() => update({ page: String(page + 1) })}>Next</button>
        </div>
      )}
    </section>
  );
}

const label = (key) => statusLabel(key.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll(" ", "_"));

function Value({ name, value }) {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (Array.isArray(value)) return <Rows rows={value} />;
  if (typeof value === "object") return <Fields record={value} />;
  if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return formatDateTime(value);
  if (["status", "role", "type", "approvalStatus", "closedReason", "proposedBy", "destination"].includes(name)) return statusLabel(value);
  return String(value);
}

function Fields({ record }) {
  return (
    <dl className="bk-facts">
      {Object.entries(record).map(([key, value]) => (
        <div key={key} className={value && typeof value === "object" ? "bk-wide" : ""}><dt>{label(key)}</dt><dd><Value name={key} value={value} /></dd></div>
      ))}
    </dl>
  );
}

function Rows({ rows }) {
  if (!rows.length) return "None";
  const columns = Object.keys(rows[0]).filter((key) => !["before", "after"].includes(key));
  return (
    <div className="bk-table">
      <table>
        <thead><tr>{columns.map((key) => <th key={key}>{label(key)}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={row.id || index}>{columns.map((key) => <td key={key}><Value name={key} value={row[key]} /></td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

function actionsFor(view, record) {
  if (view === "payouts") {
    if (record.status === "REQUESTED") return [["approve", "Approve"], ["reject", "Reject", true]];
    if (record.status === "APPROVED") return [["paid", "Mark as paid"], ["failed", "Mark as failed", true]];
  }
  if (view === "payments") {
    if (record.status === "HELD") return [["release", "Release to provider"], ["refund", "Refund member", true]];
    if (record.status === "RELEASED") {
      return [
        ...(record.disputedAt ? [["release", "Close dispute and keep release"]] : []),
        ...(record.destination === "EARNINGS" ? [["refund", "Refund member", true]] : []),
      ];
    }
  }
  return [];
}

function Detail({ view, recordId, back }) {
  const state = useLoad(() => getAdminRecord(view, recordId), `${view}|${recordId}`);
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [granting, setGranting] = useState(false);
  const data = state.data;
  const actions = data ? actionsFor(view, data.record) : [];

  async function run(action, text) {
    if (reason.trim().length < 3) return setError("Add a short reason for the audit log.");
    if (action === "paid" && reference.trim().length < 3) return setError("Enter the payment reference of the transfer you made.");
    if (!window.confirm(`${text}? This is recorded in the audit log.`)) return undefined;
    try {
      setBusy(true);
      setError("");
      setNotice("");
      await adminAction(view, recordId, action, { reason: reason.trim(), paymentReference: reference.trim() || undefined });
      setReason("");
      setReference("");
      setNotice("Action recorded in the audit log.");
    } catch (err) {
      setError(err?.message || "The action failed. Please try again.");
    } finally {
      setBusy(false);
      state.reload();
    }
    return undefined;
  }

  return (
    <section className="bk-card bk-records">
      <BackLink onClick={back}>Back to list</BackLink>
      <h2 className={view === "users" ? "bk-visually-hidden" : undefined}>Record details</h2>
      {!data && <LoadState {...state} />}
      {granting && data && <TokenGrant user={data.record} onClose={() => setGranting(false)} onDone={(message) => { setGranting(false); setNotice(message); state.reload(); }} />}
      {notice && <Notice tone="success">{notice}</Notice>}
      {data && (
        <>
          {view === "users" ? <UserProfile record={data.record} onGrant={() => { setNotice(""); setGranting(true); }} /> : <Fields record={data.record} />}
          {data.earnings && <div className="bk-section"><h2>Earnings</h2><Fields record={data.earnings} /></div>}
          {actions.length > 0 && (
            <div className="bk-callout is-action">
              {view === "payouts" && data.record.status === "APPROVED" && <p>Send the money yourself using the details above, then record the transfer reference. Nothing is transferred or marked paid automatically.</p>}
              <div className="bk-form">
                <label className="bk-wide"><span>Reason (recorded in the audit log)</span><input type="text" maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
                {view === "payouts" && data.record.status === "APPROVED" && <label className="bk-wide"><span>Payment reference (required to mark as paid)</span><input type="text" maxLength={120} value={reference} onChange={(event) => setReference(event.target.value)} /></label>}
              </div>
              {error && <p className="bk-error" role="alert">{error}</p>}
              <div className="bk-actions">
                {actions.map(([action, text, danger]) => <button type="button" key={action} className={`bk-button${danger ? " bk-danger" : ""}`} disabled={busy} onClick={() => run(action, text)}>{text}</button>)}
              </div>
            </div>
          )}
          {actions.length === 0 && error && <p className="bk-error" role="alert">{error}</p>}
          {view === "practitioners" && <p><Link to="/admin/practitioners">Approve, suspend or publish in practitioner approvals</Link></p>}
          {data.ledger && <div className="bk-section"><h2>Ledger</h2><Rows rows={data.ledger} /></div>}
          {data.audit && (
            <div className="bk-section">
              <h2>Admin history</h2>
              {data.audit.length === 0 ? <p className="bk-muted">No admin actions yet.</p> : data.audit.map((item) => (
                <details key={item.id} className="bk-exact">
                  <summary>{statusLabel(item.action)} on {formatDateTime(item.createdAt)}: {item.reason}</summary>
                  <pre className="bk-json">{JSON.stringify({ actorId: item.actorId, before: item.before, after: item.after }, null, 2)}</pre>
                </details>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

const RULES = [
  ["platformFeePercent", "Platform commission (%)", 0, 100, 0.01],
  ["confirmationHours", "Practitioner has this long to confirm (hours)", 1, 336, 1],
  ["proposalHours", "Reply time for a suggested slot (hours)", 1, 336, 1],
  ["freeCancellationHours", "Full-refund cancellation notice (hours)", 0, 336, 1],
  ["lateCancellationRefundPercent", "Refund for later cancellation (%)", 0, 100, 0.01],
  ["earningsClearanceHours", "Earnings available after release (hours)", 0, 720, 1],
  ["minimumPayoutTokens", "Smallest cash-out (tokens)", 0.000001, 100000, "any"],
];

function Settings() {
  const state = useLoad(async () => (await getPlatformSettings()).settings, "settings");
  if (!state.data) return <LoadState {...state} />;
  return <SettingsForm initial={state.data} />;
}

function SettingsForm({ initial }) {
  const [settings, setSettings] = useState(initial);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const fee = Number(settings.platformFeePercent || 0);
  const edit = (patch) => { setSettings((current) => ({ ...current, ...patch })); setNotice(""); };

  async function submit(event) {
    event.preventDefault();
    try {
      setBusy(true);
      setError("");
      setNotice("");
      const values = Object.fromEntries(RULES.map(([name]) => [name, settings[name] === "" ? "" : Number(settings[name])]));
      const saved = await savePlatformSettings({ ...values, freeIntroEnabled: settings.freeIntroEnabled, freeIntroScope: settings.freeIntroScope, reason: reason.trim() });
      setSettings(saved.settings);
      setReason("");
      setNotice("Saved. These values apply to new payments only.");
    } catch (err) {
      setError(err?.message || "Unable to save settings.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="bk-card" onSubmit={submit}>
      <h2>Fees and booking rules</h2>
      {!settings.feeConfigured && <Notice tone="warn">No commission has been saved yet. The value shown is a default and needs your confirmation before going live.</Notice>}
      <p className="bk-muted">Changes affect future bookings only. Every existing payment keeps the percentage and rules it was created with.</p>
      <div className="bk-form">
        {RULES.map(([name, text, min, max, step]) => <label key={name}><span>{text}</span><input type="number" required min={min} max={max} step={step} value={settings[name]} onChange={(event) => edit({ [name]: event.target.value })} /></label>)}
        <label><span>Free 15-minute intro applies</span>
          <select value={settings.freeIntroScope} onChange={(event) => edit({ freeIntroScope: event.target.value })}>
            <option value="ACCOUNT">A member's first session only</option>
            <option value="PRACTITIONER">First session with each practitioner</option>
          </select>
        </label>
        <label className="bk-check"><input type="checkbox" checked={settings.freeIntroEnabled} onChange={(event) => edit({ freeIntroEnabled: event.target.checked })} /><span>Offer the free intro</span></label>
        <label className="bk-wide"><span>Reason for this change</span><input type="text" required minLength={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} /></label>
      </div>
      <p className="bk-muted">Example: on a 15-token session the platform receives {formatTokens(15 * fee / 100)} and the practitioner receives {formatTokens(15 - 15 * fee / 100)}.</p>
      {error && <p className="bk-error" role="alert">{error}</p>}
      {notice && <Notice tone="success">{notice}</Notice>}
      <button type="submit" className="bk-button" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
