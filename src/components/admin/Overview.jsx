import { Gift } from "lucide-react";
import { getAdminAnalytics, getAdminOverview } from "../../api/platformApi";
import { browserTimeZone, formatTokens, statusLabel } from "../../utils/bookingFormat";
import { Breakdown, TimeChart } from "./Charts";
import { LoadState } from "./LoadState";
import { useLoad } from "./useLoad";

const RANGES = [["30d", "30 days"], ["90d", "13 weeks"], ["12m", "12 months"]];
const OUTCOMES = { CONFIRMED: "Confirmed", WAITING: "Waiting for a reply", DECLINED: "Declined", EXPIRED: "Expired", CLOSED: "Closed" };
const ROLES = { USER: "Members", PRACTITIONER: "Practitioners", RESORT_OWNER: "Resort owners", SUPER_ADMIN: "Super admins" };
const counted = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;

function Tiles({ title, cards, open }) {
  return (
    <section>
      <h2 className="bk-group-title">{title}</h2>
      <div className="bk-stats">
        {cards.map(([label, value, hint, target, filter, attention]) => (
          <button type="button" className={`bk-stat${attention ? " is-attention" : ""}`} key={label} onClick={() => open(target, filter)}><span>{label}</span><strong>{value}</strong><small className="bk-muted">{hint}</small></button>
        ))}
      </div>
    </section>
  );
}

function Trends({ range, setRange, open }) {
  const state = useLoad(() => getAdminAnalytics({ range, timeZone: browserTimeZone() }), `analytics|${range}`);
  const data = state.loading ? null : state.data;
  return (
    <section className="ad-trends">
      <div className="ad-trends-head">
        <h2 className="bk-group-title">Trends</h2>
        <div className="bk-tabs" role="group" aria-label="Chart period">
          {RANGES.map(([key, text]) => <button type="button" key={key} aria-pressed={range === key} onClick={() => setRange(key)}>{text}</button>)}
        </div>
      </div>
      <LoadState {...state} />
      {data && (
        <>
          <div className="ad-grid">
            <TimeChart title="Platform fees earned" unit="tokens" tone="money" field="fees" data={data} range={range} />
            <TimeChart title="Session payments held" unit="tokens" tone="money" field="held" data={data} range={range} />
            <TimeChart title="Booking requests" unit="" tone="activity" field="bookings" data={data} range={range} />
            <TimeChart title="New accounts" unit="" tone="activity" field="signups" data={data} range={range} />
            <Breakdown title="Booking outcomes" hint="Current status of requests made in this period" tone="activity" empty="No booking requests in this period."
              rows={data.outcomes.map((item) => ({ label: OUTCOMES[item.key] || statusLabel(item.key), count: item.count }))} />
            <Breakdown title="Accounts by role" hint="All accounts, not only this period" tone="activity" empty="No accounts yet."
              rows={data.roles.map((item) => ({ label: ROLES[item.key] || statusLabel(item.key), count: item.count }))} />
          </div>
          <button type="button" className="ad-granted" onClick={() => open("audit")}>
            <Gift size={17} aria-hidden="true" />
            <span>Tokens added by super admins in this period: <strong>{formatTokens(data.totals.granted)}</strong></span>
            <span className="ad-granted-link">Open audit log</span>
          </button>
        </>
      )}
    </section>
  );
}

export default function Overview({ open, range, setRange }) {
  const state = useLoad(getAdminOverview, "overview");
  const data = state.data;
  if (!data) return <LoadState {...state} />;
  return (
    <>
      <Tiles title="Needs attention" open={open} cards={[
        ["Open requests", data.openRequests, "Waiting for a reply", "bookings", undefined, data.openRequests > 0],
        ["Cash-outs in progress", formatTokens(data.payouts.tokens), counted(data.payouts.count, "request"), "payouts", undefined, data.payouts.count > 0],
        ["Disputed", data.disputed, "Payments under dispute", "payments", "DISPUTED", data.disputed > 0],
        ["Held funds", formatTokens(data.held.tokens), counted(data.held.count, "payment"), "payments", "HELD"],
      ]} />
      <Trends range={range} setRange={setRange} open={open} />
      <Tiles title="All time" open={open} cards={[
        ["Platform fees earned", formatTokens(data.released.platformTokens), counted(data.released.count, "released payment"), "payments", "RELEASED"],
        ["Refunded", formatTokens(data.refunded.tokens), counted(data.refunded.count, "payment"), "payments", "REFUNDS"],
        ["Users", data.users, "All accounts", "users"],
        ["Practitioners", data.practitioners, "All profiles", "practitioners"],
      ]} />
    </>
  );
}
