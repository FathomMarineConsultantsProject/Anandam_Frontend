import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { CalendarClock, Inbox, ReceiptText, Wallet } from "lucide-react";
import { getEarnings, requestPayout } from "../api/platformApi";
import { Empty, Loading, Notice, PageHead, Status, When } from "../components/booking/ui";
import { formatBoth, formatDateTime, formatMoney, formatTokens, newKey, statusLabel } from "../utils/bookingFormat";
import "../styles/bookings.css";

const PAYOUT_STATUS = { REQUESTED: "Waiting for review", APPROVED: "Approved, being processed", PAID: "Paid", REJECTED: "Rejected", FAILED: "Failed" };

export default function EarningsPage() {
  const { hash } = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tokens, setTokens] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const attempt = useRef({ signature: "", key: "" });

  const load = useCallback(() => getEarnings()
    .then(setData)
    .catch((err) => setError(err?.message || "Unable to load your earnings.")), []);

  useEffect(() => { load(); }, [load, hash]);

  if (!data) {
    return <div className="bk-page">{error ? <Notice tone="error">{error}</Notice> : <Loading label="Loading earnings…" />}</div>;
  }

  const { summary, policy } = data;
  const rate = summary.tokenRateInr;
  const available = Number(summary.available);
  const amount = Number(tokens);
  const valid = amount >= policy.minimumPayoutTokens && amount <= available && details.trim().length >= 5;

  async function submit(event) {
    event.preventDefault();
    const signature = `${tokens}|${details}`;
    if (attempt.current.signature !== signature) attempt.current = { signature, key: newKey() };
    if (!window.confirm(`Request a cash-out of ${formatBoth(amount, rate)}?`)) return;
    try {
      setBusy(true);
      setError("");
      setNotice("");
      await requestPayout({ tokens, details: details.trim(), idempotencyKey: attempt.current.key });
      attempt.current = { signature: "", key: "" };
      setTokens("");
      setDetails("");
      setNotice("Cash-out requested. The amount is reserved while it is reviewed.");
    } catch (err) {
      setError(err?.message || "Unable to request the cash-out.");
    } finally {
      await load();
      setBusy(false);
    }
  }

  const cards = [
    ["Available", summary.available, "Can be cashed out now", "is-primary"],
    ["Pending", summary.pending, "Held for sessions not yet completed"],
    ["Clearing", summary.clearing, `Available ${policy.earningsClearanceHours} hours after release`],
    ["Reserved", summary.reserved, "In cash-out requests under way"],
    ["Gross earnings", summary.gross, "Released session payments after refunds"],
    ["Platform fees", summary.fees, "Commission taken once per session"],
    ["Net earnings", summary.net, "Your share of released payments"],
    ["Paid out", summary.paidOut, "Cash-outs marked as paid"],
  ];

  return (
    <div className="bk-page">
      <PageHead
        title="Earnings and cash-out"
        tools={(
          <nav className="bk-actions" aria-label="Booking tools">
            <Link className="bk-button bk-secondary" to="/app/inquiries?box=received"><Inbox size={16} aria-hidden="true" />Booking requests</Link>
            <Link className="bk-button bk-secondary" to="/marketplace/practitioner/availability"><CalendarClock size={16} aria-hidden="true" />My availability</Link>
          </nav>
        )}
      >
        <p>1 token = {formatMoney(rate)}. Earnings are kept separately from tokens you can spend. Current commission for new bookings: {Number(policy.platformFeePercent)}%.</p>
      </PageHead>

      <div aria-live="polite">
        {notice && <Notice tone="success">{notice}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      <dl className="bk-stats">
        {cards.map(([label, value, hint, tone]) => (
          <div key={label} className={`bk-stat ${tone || ""}`}><dt>{label}</dt><dd><strong>{formatTokens(value)}</strong><span>{formatMoney(Number(value) * rate)}</span><small className="bk-muted">{hint}</small></dd></div>
        ))}
      </dl>
      {Number(summary.disputed) > 0 && <Notice tone="warn">{formatBoth(summary.disputed, rate)} is on hold because of a reported problem.</Notice>}
      {Number(summary.walletCredited) > 0 && <Notice>{formatBoth(summary.walletCredited, rate)} from earlier releases was added straight to your token wallet, so it is not part of the cash-out balance.</Notice>}

      <div className="bk-columns">
        <div className="bk-main">
          <section className="bk-card">
            <h2>Session payments</h2>
            {data.payments.length === 0 ? <Empty icon={ReceiptText} title="No session payments yet.">Paid bookings show up here with the commission and your share.</Empty> : (
              <div className="bk-table bk-cards">
                <table>
                  <thead><tr><th>Date</th><th>Member</th><th>Gross</th><th>Fee</th><th>Net</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.payments.map((item) => (
                      <tr key={item.id}>
                        <td data-label="Date"><When value={item.createdAt} /></td>
                        <td data-label="Member">{item.enquiryId ? <Link to={`/app/inquiries/${item.enquiryId}`}>{item.payer.fullName}</Link> : item.payer.fullName}</td>
                        <td data-label="Gross">{formatTokens(Number(item.amount) - Number(item.refundedAmount))}</td>
                        <td data-label="Fee"><span>{formatTokens(item.status === "REFUNDED" ? 0 : item.platformAmount)} ({Number(item.feePercent)}%)</span></td>
                        <td data-label="Net">{formatTokens(item.status === "REFUNDED" ? 0 : item.providerAmount)}</td>
                        <td data-label="Status"><span><Status value={item.disputedAt ? "DISPUTED" : item.status}>{item.disputedAt ? "On hold" : statusLabel(item.status)}{item.destination === "WALLET" ? " to wallet" : ""}</Status></span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="bk-card">
            <h2>Cash-out history</h2>
            {data.payouts.length === 0 ? <Empty icon={Wallet} title="No cash-outs yet.">Requests and their transfer references appear here.</Empty> : (
              <div className="bk-table bk-cards">
                <table>
                  <thead><tr><th>Requested</th><th>Amount</th><th>Status</th><th>Reference</th><th>Note</th></tr></thead>
                  <tbody>
                    {data.payouts.map((item) => (
                      <tr key={item.id} className={hash === `#${item.id}` ? "is-target" : ""}>
                        <td data-label="Requested"><When value={item.createdAt} /></td>
                        <td data-label="Amount"><span>{formatTokens(item.amount)}<br />{formatMoney(item.amountInr)}</span></td>
                        <td data-label="Status"><span><Status value={item.status}>{PAYOUT_STATUS[item.status] || statusLabel(item.status)}</Status>{item.paidAt ? <small className="bk-muted">{formatDateTime(item.paidAt)}</small> : null}</span></td>
                        <td data-label="Reference">{item.paymentReference || "—"}</td>
                        <td data-label="Note">{item.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="bk-aside bk-aside-sticky">
          <form className="bk-card" onSubmit={submit}>
            <h2>Request a cash-out</h2>
            <p className="bk-muted">Only released and cleared session earnings can be withdrawn. Transfers are made manually by the platform team after review; no further commission is taken.</p>
            <div className="bk-form">
              <label className="bk-wide"><span>Tokens (up to {formatTokens(Math.max(0, available))})</span><input type="number" required min={policy.minimumPayoutTokens} max={Math.max(0, available)} step="any" value={tokens} onChange={(event) => setTokens(event.target.value)} /></label>
              <p className="bk-muted bk-wide">{amount > 0 ? `You receive ${formatMoney(amount * rate)}` : `Minimum ${formatTokens(policy.minimumPayoutTokens)}`}</p>
              <label className="bk-wide"><span>Where to send the money (UPI ID or bank account details)</span><textarea rows={3} required maxLength={500} value={details} onChange={(event) => setDetails(event.target.value)} /></label>
            </div>
            <button type="submit" className="bk-button bk-block" disabled={busy || !valid}>{busy ? "Sending…" : "Request cash-out"}</button>
          </form>
        </aside>
      </div>
    </div>
  );
}
