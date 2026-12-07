import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarClock, Clock, Coins, Inbox, MessageSquare, Search, Send, Wallet } from "lucide-react";
import { getInquiries } from "../api/platformApi";
import { Empty, Loading, Notice, PageHead, Status } from "../components/booking/ui";
import { bookingStatus, formatBoth, formatDateTime, waitingText } from "../utils/bookingFormat";
import "../styles/bookings.css";

export default function InquiriesPage() {
  const [params, setParams] = useSearchParams();
  const requested = params.get("box");
  const page = Math.max(1, Number(params.get("page")) || 1);
  const box = requested === "received" || requested === "sent"
    ? requested
    : storedRole() === "PRACTITIONER" ? "received" : "sent";
  const key = `${box}:${page}`;
  const [result, setResult] = useState({ key: "", data: null, error: "" });

  useEffect(() => {
    let active = true;
    getInquiries(box, page)
      .then((data) => active && setResult({ key, data, error: "" }))
      .catch((err) => active && setResult({ key, data: null, error: err?.message || "Unable to load inquiries." }));
    return () => { active = false; };
  }, [box, page, key]);

  const loading = result.key !== key;
  const data = loading ? null : result.data;

  return (
    <div className="bk-page">
      <PageHead
        title="Bookings and inquiries"
        tools={(
          <nav className="bk-actions" aria-label="Booking tools">
            {["PRACTITIONER", "SUPER_ADMIN"].includes(storedRole()) && <Link className="bk-button bk-secondary" to="/marketplace/practitioner/availability"><CalendarClock size={16} aria-hidden="true" />My availability</Link>}
            {storedRole() === "PRACTITIONER" || result.data?.counts?.received > 0 ? <Link className="bk-button bk-secondary" to="/app/earnings"><Wallet size={16} aria-hidden="true" />Earnings and cash-out</Link> : null}
            {storedRole() !== "PRACTITIONER" && <Link className="bk-button" to="/marketplace"><Search size={16} aria-hidden="true" />Find a practitioner</Link>}
          </nav>
        )}
      >
        <p>Session requests you have sent and received.</p>
      </PageHead>

      <div className="bk-tabs" role="tablist" aria-label="Sent or received">
        {["sent", "received"].map((value) => (
          <button type="button" role="tab" key={value} aria-selected={box === value} onClick={() => setParams({ box: value })}>
            {value === "sent" ? "Sent" : "Received"}
            {result.data?.counts ? ` (${result.data.counts[value]})` : ""}
          </button>
        ))}
      </div>

      {loading && <Loading label="Loading inquiries…" />}
      {!loading && result.error && <Notice tone="error">{result.error}</Notice>}
      {data && data.inquiries.length === 0 && (
        <section className="bk-card">
          {box === "sent"
            ? <Empty icon={Send} title="You have not sent any requests yet." action={<Link className="bk-button" to="/marketplace">Find a practitioner</Link>}>Book a session and you can follow its progress here.</Empty>
            : <Empty icon={Inbox} title="You have not received any requests yet.">New booking requests will appear here, and you will be notified.</Empty>}
        </section>
      )}

      {data && data.inquiries.length > 0 && (
        <ul className="bk-list">
          {data.inquiries.map((item) => {
            const when = item.appointment?.scheduledStart || item.requestedStart;
            return (
              <li key={item.id}>
                <Link to={`/app/inquiries/${item.id}`} className="bk-item">
                  <DateTile value={when} />
                  <div className="bk-item-body">
                    <p className="bk-people">
                      <span>From <strong>{item.direction === "SENT" ? "You" : item.sender.name}</strong></span>
                      <span>to <strong>{item.direction === "RECEIVED" ? "You" : item.recipient.name}</strong></span>
                    </p>
                    <p className="bk-meta">
                      <span><Clock size={14} aria-hidden="true" />{formatDateTime(when)}</span>
                      {item.serviceName && <span>{item.serviceName}</span>}
                      {item.payment && <span><Coins size={14} aria-hidden="true" />{formatBoth(item.payment.tokens, item.tokenPriceInr)}</span>}
                    </p>
                    <p className="bk-clamp">{item.message || item.supportTopic || "No message added."}</p>
                    {waitingText(item) && <p className={`bk-waiting${item.needsMyResponse ? " bk-attention" : ""}`}>{waitingText(item)}{item.expiresAt ? ` by ${formatDateTime(item.expiresAt)}` : ""}</p>}
                  </div>
                  <div className="bk-item-side">
                    <Status value={item.displayStatus}>{bookingStatus(item.displayStatus)}</Status>
                    {item.needsMyResponse && <span className="bk-unread">Action needed</span>}
                    {item.freeIntro && <span className="bk-tag">Free intro</span>}
                    {item.unreadMessages > 0 && <span className="bk-status"><MessageSquare size={12} aria-hidden="true" />{item.unreadMessages} new</span>}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {data && data.pagination.totalPages > 1 && (
        <div className="bk-pager">
          <button type="button" className="bk-button bk-secondary" disabled={page <= 1} onClick={() => setParams({ box, page: String(page - 1) })}>Previous</button>
          <span>Page {page} of {data.pagination.totalPages}</span>
          <button type="button" className="bk-button bk-secondary" disabled={page >= data.pagination.totalPages} onClick={() => setParams({ box, page: String(page + 1) })}>Next</button>
        </div>
      )}
    </div>
  );
}

function DateTile({ value }) {
  if (!value) return <span className="bk-date"><CalendarClock size={20} aria-hidden="true" /></span>;
  const part = (options) => new Intl.DateTimeFormat("en-GB", options).format(new Date(value));
  return (
    <span className="bk-date" aria-hidden="true">
      <span>{part({ month: "short" })}</span>
      <strong>{part({ day: "numeric" })}</strong>
      <span>{part({ weekday: "short" })}</span>
    </span>
  );
}

function storedRole() {
  try {
    return JSON.parse(localStorage.getItem("anandam_auth_user") || localStorage.getItem("user") || "null")?.role;
  } catch {
    return null;
  }
}
