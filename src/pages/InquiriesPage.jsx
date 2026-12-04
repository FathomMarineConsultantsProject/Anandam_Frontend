import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getInquiries } from "../api/platformApi";
import { formatDateTime, statusLabel } from "../utils/bookingFormat";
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
      <header className="bk-heading">
        <h1>Inquiries</h1>
        <p>Session requests you have sent and received.</p>
      </header>

      <div className="bk-tabs" role="tablist">
        {["sent", "received"].map((value) => (
          <button type="button" role="tab" key={value} aria-selected={box === value} onClick={() => setParams({ box: value })}>
            {value === "sent" ? "Sent" : "Received"}
            {result.data?.counts ? ` (${result.data.counts[value]})` : ""}
          </button>
        ))}
      </div>

      {loading && <p className="bk-state">Loading inquiries…</p>}
      {!loading && result.error && <p className="bk-state bk-error">{result.error}</p>}
      {data && data.inquiries.length === 0 && (
        <p className="bk-state">{box === "sent" ? "You have not sent any inquiries yet." : "You have not received any inquiries yet."}</p>
      )}

      <ul className="bk-list">
        {data?.inquiries.map((item) => (
          <li key={item.id}>
            <Link to={`/app/inquiries/${item.id}`} className="bk-card bk-row">
              <div className="bk-row-main">
                <p className="bk-people">
                  <span>From <strong>{item.direction === "SENT" ? "You" : item.sender.name}</strong></span>
                  <span>To <strong>{item.direction === "RECEIVED" ? "You" : item.recipient.name}</strong></span>
                </p>
                <p className="bk-clamp">{item.message || item.supportTopic || "No message added."}</p>
                <small>{formatDateTime(item.appointment?.scheduledStart || item.requestedStart)}</small>
              </div>
              <div className="bk-row-side">
                <span className="bk-status">{statusLabel(item.appointment?.status === "CANCELLED" ? "CANCELLED" : item.appointment?.status === "COMPLETED" ? "COMPLETED" : item.status)}</span>
                {item.freeIntro && <span className="bk-tag">Free intro</span>}
                {item.unreadMessages > 0 && <span className="bk-unread">{item.unreadMessages} new</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>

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

function storedRole() {
  try {
    return JSON.parse(localStorage.getItem("anandam_auth_user") || localStorage.getItem("user") || "null")?.role;
  } catch {
    return null;
  }
}
