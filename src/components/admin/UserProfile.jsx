import { Coins, Plus, ReceiptText } from "lucide-react";
import { Avatar, Empty, Status, When } from "../booking/ui";
import { formatBoth, formatDateTime, formatTokens, statusLabel } from "../../utils/bookingFormat";

const FEATURES = { ADMIN_GRANT: "Added by super admin", MARKETPLACE_SESSION: "Session payment", MARKETPLACE_REFUND: "Session refund" };

export default function UserProfile({ record, onGrant }) {
  const name = record.fullName || "Unnamed";
  const pass = record.siteAccessPass;
  return (
    <>
      <div className="ad-profile">
        <Avatar name={name} size="lg" />
        <div className="ad-profile-copy">
          <h2>{name}</h2>
          <p>{record.email}</p>
          <span className="ad-role">{statusLabel(record.role)}</span>
        </div>
        <div className="ad-wallet">
          <span><Coins size={15} aria-hidden="true" />Wallet balance</span>
          <strong>{formatBoth(record.tokenWallet?.balance)}</strong>
          <button type="button" className="bk-button" onClick={onGrant}><Plus size={16} aria-hidden="true" />Add tokens</button>
        </div>
      </div>
      <dl className="bk-facts">
        <div><dt>Joined</dt><dd>{formatDateTime(record.createdAt)}</dd></div>
        <div><dt>Requests sent</dt><dd>{record.requestsSent}</dd></div>
        <div><dt>Requests received</dt><dd>{record.requestsReceived}</dd></div>
        <div><dt>Site access pass</dt><dd>{pass ? `${new Date(pass.endsAt) > new Date() ? "Active until" : "Ended"} ${formatDateTime(pass.endsAt)}` : "None"}</dd></div>
      </dl>
      <div className="bk-section">
        <h2>Token history</h2>
        {record.tokenTransactions.length === 0 ? <Empty icon={ReceiptText} title="No token activity yet." /> : (
          <div className="bk-table bk-cards">
            <table>
              <thead><tr><th>Date</th><th>Type</th><th>Amount</th><th>Balance after</th><th>Details</th></tr></thead>
              <tbody>
                {record.tokenTransactions.map((item) => (
                  <tr key={item.id}>
                    <td data-label="Date"><span><When value={item.createdAt} /></span></td>
                    <td data-label="Type"><span><Status value={item.type === "DEBIT" ? "PENDING" : "COMPLETED"}>{statusLabel(item.type)}</Status></span></td>
                    <td data-label="Amount"><span className="ad-money">{item.type === "DEBIT" ? "−" : "+"}{formatTokens(item.amount)}</span></td>
                    <td data-label="Balance after"><span>{formatTokens(item.balanceAfter)}</span></td>
                    <td data-label="Details"><span>{FEATURES[item.featureKey] || statusLabel(item.featureKey) || "—"}{item.reason && <small className="bk-muted">{item.reason}</small>}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
