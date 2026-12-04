import { useCallback, useEffect, useState } from "react";
import {
  getPlatformPayments,
  getPlatformSettings,
  resolvePayment,
  savePlatformSettings,
} from "../api/platformApi";
import { formatDateTime, formatTokens, statusLabel } from "../utils/bookingFormat";
import "../styles/bookings.css";

export default function AdminPlatformPage() {
  const [settings, setSettings] = useState(null);
  const [payments, setPayments] = useState([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPayments = useCallback(() => getPlatformPayments().then((data) => setPayments(data.payments)), []);

  useEffect(() => {
    Promise.all([getPlatformSettings().then((data) => setSettings({ ...data.settings, platformFeePercent: String(data.settings.platformFeePercent) })), loadPayments()])
      .catch((err) => setError(err?.message || "Unable to load platform settings."));
  }, [loadPayments]);

  async function run(action, message) {
    try {
      setBusy(true);
      setError("");
      setNotice("");
      await action();
      setNotice(message);
      await loadPayments();
    } catch (err) {
      setError(err?.message || "That did not work.");
    } finally {
      setBusy(false);
    }
  }

  const fee = Number(settings?.platformFeePercent || 0);

  return (
    <div className="bk-page">
      <header className="bk-heading">
        <h1>Platform fees and payments</h1>
        <p>Set the platform’s share and manage held session payments.</p>
      </header>
      {error && <p className="bk-state bk-error" role="alert">{error}</p>}
      {notice && <p className="bk-state" role="status">{notice}</p>}

      {settings && (
        <form className="bk-card" onSubmit={(event) => { event.preventDefault(); run(() => savePlatformSettings({ ...settings, platformFeePercent: Number(settings.platformFeePercent) }), "Settings saved. New payments use these values."); }}>
          <h2>Fee and free intro</h2>
          <div className="bk-form">
            <label><span>Platform fee (%)</span><input type="number" min={0} max={100} step={0.01} required value={settings.platformFeePercent} onChange={(event) => setSettings({ ...settings, platformFeePercent: event.target.value })} /></label>
            <label><span>Free 15-minute intro applies</span>
              <select value={settings.freeIntroScope} onChange={(event) => setSettings({ ...settings, freeIntroScope: event.target.value })}>
                <option value="ACCOUNT">Once per member</option>
                <option value="PRACTITIONER">Once with each practitioner</option>
              </select>
            </label>
            <label className="bk-check"><input type="checkbox" checked={settings.freeIntroEnabled} onChange={(event) => setSettings({ ...settings, freeIntroEnabled: event.target.checked })} /><span>Offer the free intro</span></label>
          </div>
          <p className="bk-muted">Example: on 100 tokens the platform receives {formatTokens(fee)} and the provider receives {formatTokens(100 - fee)}.</p>
          <button type="submit" className="bk-button" disabled={busy}>Save settings</button>
        </form>
      )}

      <section className="bk-card">
        <h2>Payments</h2>
        {payments.length === 0 ? <p className="bk-muted">No payments yet.</p> : (
          <div className="bk-table">
            <table>
              <thead><tr><th>Date</th><th>From</th><th>To</th><th>Total</th><th>Fee</th><th>Platform</th><th>Provider</th><th>Status</th></tr></thead>
              <tbody>
                {payments.map((item) => (
                  <tr key={item.id}>
                    <td>{formatDateTime(item.createdAt)}</td>
                    <td>{item.payer.fullName}</td>
                    <td>{item.providerUser.fullName}</td>
                    <td>{formatTokens(item.amount)}</td>
                    <td>{Number(item.feePercent)}%</td>
                    <td>{formatTokens(item.platformAmount)}</td>
                    <td>{formatTokens(item.providerAmount)}</td>
                    <td>
                      {statusLabel(item.status)}
                      {item.status === "HELD" && (
                        <span className="bk-actions">
                          <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={() => window.confirm("Release this payment to the provider?") && run(() => resolvePayment(item.id, "release"), "Payment released.")}>Release</button>
                          <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm("Refund this payment to the member?") && run(() => resolvePayment(item.id, "refund"), "Payment refunded.")}>Refund</button>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
