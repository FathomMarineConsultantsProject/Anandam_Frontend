import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { cancelSession, getInquiry, getTerms, payForSession } from "../api/platformApi";
import { acceptProposal, declineProposal, requestAnotherTime, rescheduleConfirmedAppointment } from "../api/marketplaceApi";
import {
  acceptOriginalRequestedTime,
  acceptUserProposal,
  declinePractitionerEnquiry,
  declineUserProposal,
  proposePractitionerSessionTime,
} from "../api/practitionerMarketplaceApi";
import MarketplaceDatePicker from "../components/marketplace/MarketplaceDatePicker";
import SessionChat from "../components/marketplace/SessionChat";
import TimeDropdown from "../components/marketplace/TimeDropdown";
import { formatDateTime, formatMoney, formatTokens, statusLabel } from "../utils/bookingFormat";
import "../styles/marketplace.css";
import "../styles/bookings.css";

const POLL_MS = 20000;

export default function InquiryDetailPage() {
  const { inquiryId } = useParams();
  return <InquiryDetail key={inquiryId} inquiryId={inquiryId} />;
}

function InquiryDetail({ inquiryId }) {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [inquiry, setInquiry] = useState(null);
  const [terms, setTerms] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(() => getInquiry(inquiryId)
    .then((data) => setInquiry(data.inquiry))
    .catch((err) => setError(err?.message || "Unable to load this inquiry.")), [inquiryId]);

  useEffect(() => {
    load();
    getTerms().then(setTerms).catch(() => {});
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load]);

  const loaded = Boolean(inquiry);
  useEffect(() => {
    if (loaded && hash === "#messages") document.getElementById("messages")?.scrollIntoView({ block: "start" });
  }, [loaded, hash]);

  async function run(action) {
    try {
      setBusy(true);
      setError("");
      await action();
      setEditingTime(false);
      await load();
      getTerms().then(setTerms).catch(() => {});
    } catch (err) {
      setError(err?.message || "That did not work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!inquiry) {
    return <div className="bk-page"><p className={`bk-state${error ? " bk-error" : ""}`}>{error || "Loading inquiry…"}</p><Link to="/app/inquiries">Back to inquiries</Link></div>;
  }

  const sent = inquiry.direction === "SENT";
  const other = sent ? inquiry.recipient : inquiry.sender;
  const appointment = inquiry.appointment;
  const closed = inquiry.status === "DECLINED" || inquiry.status === "CLOSED";
  const confirmed = appointment?.status === "CONFIRMED";
  const pending = inquiry.proposals.find((item) => item.status === "PENDING");
  const awaitingMe = pending && (sent ? pending.proposedBy === "PRACTITIONER" : pending.proposedBy === "USER");
  const canAcceptRequest = !sent && inquiry.status === "PENDING";
  const canSuggest = !closed && (sent
    ? inquiry.status === "TIME_PROPOSED" || (inquiry.status === "CONFIRMED" && confirmed)
    : ["PENDING", "RESCHEDULE_REQUESTED"].includes(inquiry.status) || (inquiry.status === "CONFIRMED" && confirmed));
  const sessionState = appointment?.status && appointment.status !== "CONFIRMED" ? appointment.status : inquiry.status;

  function suggest(form) {
    const payload = { proposedStart: form.start, durationMinutes: form.duration, timeZone: form.timeZone, message: form.message || undefined };
    return run(() => {
      if (!sent) return proposePractitionerSessionTime(inquiry.id, { ...payload, sessionType: "VIDEO" });
      if (awaitingMe) return requestAnotherTime(inquiry.id, pending.id, payload);
      return rescheduleConfirmedAppointment(inquiry.id, payload);
    });
  }

  return (
    <div className="bk-page">
      <button type="button" className="bk-back" onClick={() => navigate("/app/inquiries?box=" + (sent ? "sent" : "received"))}>← All inquiries</button>
      <header className="bk-heading">
        <h1>{inquiry.supportTopic || "Session inquiry"}</h1>
        <p><span className="bk-status">{statusLabel(sessionState)}</span> {inquiry.freeIntro && <span className="bk-tag">Free 15-minute intro</span>}</p>
      </header>

      {error && <p className="bk-state bk-error" role="alert">{error}</p>}

      <section className="bk-card">
        <dl className="bk-facts">
          <div><dt>From</dt><dd>{inquiry.sender.name}{sent ? " (you)" : ""}</dd></div>
          <div><dt>To</dt><dd>{inquiry.recipient.name}{sent ? "" : " (you)"}</dd></div>
          <div><dt>Sent</dt><dd>{formatDateTime(inquiry.createdAt)}</dd></div>
          <div><dt>Requested time</dt><dd>{formatDateTime(inquiry.requestedStart)}</dd></div>
        </dl>
        <h2>Original message</h2>
        <p className="bk-message">{inquiry.message || "No message added."}</p>
        {inquiry.declinedReason && <p className="bk-muted">Decline reason: {inquiry.declinedReason}</p>}
      </section>

      <section className="bk-card">
        <h2>Session</h2>
        {appointment ? (
          <dl className="bk-facts">
            <div><dt>Status</dt><dd>{statusLabel(appointment.status)}</dd></div>
            <div><dt>Starts</dt><dd>{formatDateTime(appointment.scheduledStart)}</dd></div>
            <div><dt>Ends</dt><dd>{formatDateTime(appointment.scheduledEnd)}</dd></div>
            <div><dt>Fee</dt><dd>{appointment.isFreeIntro ? "Free" : appointment.tokenPrice ? `${formatTokens(appointment.tokenPrice)} (${formatMoney(appointment.sessionFee, appointment.currency)})` : formatMoney(appointment.sessionFee, appointment.currency)}</dd></div>
          </dl>
        ) : (
          <p className="bk-muted">No session is confirmed yet.</p>
        )}

        {pending && (
          <div className="bk-callout">
            <p><strong>{awaitingMe ? `${other.name} suggested a time` : "Waiting for a reply to your suggested time"}</strong></p>
            <p>{formatDateTime(pending.proposedStart)} · {pending.durationMinutes} minutes{pending.sessionFee !== null && !inquiry.freeIntro ? ` · ${formatMoney(pending.sessionFee, pending.currency)}` : ""}</p>
            {(pending.practitionerMessage || pending.userResponseMessage) && <p className="bk-muted">{pending.proposedBy === "USER" ? pending.userResponseMessage : pending.practitionerMessage}</p>}
          </div>
        )}

        {confirmed && appointment.paymentRequired && (
          <div className="bk-callout">
            {appointment.paid ? (
              <p><strong>Paid with tokens.</strong> {appointment.paymentStatus === "RELEASED" ? "Released to the practitioner." : "Held until the session is completed."}</p>
            ) : sent ? (
              <>
                <p><strong>Payment needed before joining:</strong> {formatTokens(appointment.tokenPrice)}</p>
                <p className="bk-muted">Your balance: {terms ? formatTokens(terms.tokenBalance) : "…"}</p>
                <button type="button" className="bk-button" disabled={busy || (terms && terms.tokenBalance < Number(appointment.tokenPrice))} onClick={() => window.confirm(`Pay ${formatTokens(appointment.tokenPrice)} for this session?`) && run(() => payForSession(inquiry.id))}>Pay with tokens</button>
                {terms && terms.tokenBalance < Number(appointment.tokenPrice) && <p className="bk-error">You do not have enough tokens. Use the token menu at the top to request more.</p>}
              </>
            ) : (
              <p><strong>Waiting for payment.</strong> The call opens once the session is paid.</p>
            )}
            {appointment.payout && (
              <p className="bk-muted">Total {formatTokens(appointment.payout.total)} · Platform fee {Number(appointment.payout.feePercent)}%: {formatTokens(appointment.payout.platformAmount)} · Your share: {formatTokens(appointment.payout.providerAmount)}</p>
            )}
          </div>
        )}

        {confirmed && <CallAccess appointment={appointment} now={now} />}

        <div className="bk-actions">
          {canAcceptRequest && <button type="button" className="bk-button" disabled={busy} onClick={() => run(() => acceptOriginalRequestedTime(inquiry.id))}>Accept requested time</button>}
          {awaitingMe && <button type="button" className="bk-button" disabled={busy} onClick={() => run(() => (sent ? acceptProposal : acceptUserProposal)(inquiry.id, pending.id))}>Accept suggested time</button>}
          {awaitingMe && <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={() => window.confirm("Decline the suggested time?") && run(() => (sent ? declineProposal : declineUserProposal)(inquiry.id, pending.id, {}))}>Decline time</button>}
          {canSuggest && <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={() => setEditingTime((value) => !value)}>{editingTime ? "Close" : "Suggest another time"}</button>}
          {!sent && !appointment && ["PENDING", "TIME_PROPOSED"].includes(inquiry.status) && <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={() => window.confirm("Decline this inquiry?") && run(() => declinePractitionerEnquiry(inquiry.id, {}))}>Decline inquiry</button>}
          {confirmed && new Date(appointment.scheduledStart).getTime() > now && <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm("Cancel this session? Any tokens held for it are returned.") && run(() => cancelSession(inquiry.id))}>Cancel session</button>}
        </div>

        {editingTime && <TimeSuggestion freeIntro={inquiry.freeIntro} defaultTimeZone={inquiry.timeZone} busy={busy} onSubmit={suggest} />}
      </section>

      <SessionChat inquiryId={inquiry.id} otherName={other.name} closed={closed} />
    </div>
  );
}

function CallAccess({ appointment, now }) {
  const opens = new Date(appointment.joinOpensAt).getTime();
  const closes = new Date(appointment.joinClosesAt).getTime();
  const open = now >= opens && now <= closes;
  const blocked = appointment.paymentRequired && !appointment.paid;
  const link = `${window.location.origin}${appointment.callPath}`;
  return (
    <div className="bk-callout">
      <p><strong>Call link</strong></p>
      <p className="bk-link"><Link to={appointment.callPath}>{link}</Link></p>
      <p className="bk-muted">
        {now > closes ? "The join window for this session has closed." : open ? `Join call is available until ${formatDateTime(appointment.joinClosesAt)}.` : `Join call becomes available ${formatDateTime(appointment.joinOpensAt)}, 10 minutes before the start.`}
      </p>
      {open && !blocked ? <Link className="bk-button" to={appointment.callPath}>Join call</Link> : <button type="button" className="bk-button" disabled>Join call</button>}
    </div>
  );
}

function TimeSuggestion({ freeIntro, defaultTimeZone, busy, onSubmit }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(freeIntro ? 15 : 50);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || defaultTimeZone || "UTC";
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  function submit(event) {
    event.preventDefault();
    const start = new Date(`${date}T${time}:00`);
    if (!date || !time || Number.isNaN(start.getTime())) return setError("Choose a date and enter a time.");
    if (start.getTime() <= Date.now()) return setError("Choose a time in the future.");
    setError("");
    return onSubmit({ start: start.toISOString(), duration: Number(duration), timeZone: zone, message: message.trim() });
  }

  return (
    <form className="bk-form" onSubmit={submit}>
      <label><span>Date</span><MarketplaceDatePicker value={date} onChange={setDate} minDate={today} placeholder="Select date" required /></label>
      <label><span>Start time ({zone})</span><TimeDropdown value={time} onChange={setTime} required /></label>
      <label><span>Duration (minutes)</span><input type="number" min={15} max={240} step={5} value={duration} disabled={freeIntro} onChange={(event) => setDuration(event.target.value)} required /></label>
      <label className="bk-wide"><span>Note (optional)</span><textarea rows={2} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
      {error && <p className="bk-error bk-wide">{error}</p>}
      <button type="submit" className="bk-button" disabled={busy}>Send suggested time</button>
    </form>
  );
}
