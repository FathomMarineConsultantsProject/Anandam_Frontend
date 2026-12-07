import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarCheck, CalendarClock, ChevronRight, Hourglass, Video } from "lucide-react";
import {
  acceptBooking,
  cancelSession,
  confirmSession,
  declineProposal,
  declineRequest,
  getInquiry,
  getTerms,
  payForSession,
  proposeTime,
  reportProblem,
} from "../api/platformApi";
import SlotPicker from "../components/booking/SlotPicker";
import { Avatar, BackLink, Loading, Notice, PageHead, Status } from "../components/booking/ui";
import MarketplaceDatePicker from "../components/marketplace/MarketplaceDatePicker";
import SessionChat from "../components/marketplace/SessionChat";
import TimeDropdown from "../components/marketplace/TimeDropdown";
import { bookingStatus, browserTimeZone, dateKey, differsInZone, formatBoth, formatDateTime, formatMoney, formatTokens, statusLabel, waitingText } from "../utils/bookingFormat";
import "../styles/marketplace.css";
import "../styles/bookings.css";
import { getPractitionerImage } from "../utils/avatar";

const POLL_MS = 15000;

const EVENTS = {
  REQUESTED: "sent the request",
  CONFIRMED: "confirmed the session",
  PROPOSED: "suggested a new time",
  PROPOSAL_DECLINED: "declined a suggested time",
  RESCHEDULED: "accepted a new time",
  DECLINED: "declined the request",
  CANCELLED: "cancelled",
  EXPIRED: "closed an unanswered request or suggestion",
  PAID: "had tokens held for the session",
  COMPLETED: "marked the session completed",
  SESSION_CONFIRMED: "confirmed the session",
  AUTO_CONFIRMED: "confirmed automatically after the review period",
  NO_SHOW: "missed session recorded",
  PAYMENT_RELEASED: "released the payment",
  REFUNDED: "refunded tokens",
  DISPUTED: "reported a problem",
};

export default function InquiryDetailPage() {
  const { inquiryId } = useParams();
  return <InquiryDetail key={inquiryId} inquiryId={inquiryId} />;
}

function InquiryDetail({ inquiryId }) {
  const navigate = useNavigate();
  const { hash, state } = useLocation();
  const [inquiry, setInquiry] = useState(null);
  const [terms, setTerms] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(state?.justBooked ? "Request sent. Your tokens are held until the practitioner replies." : "");
  const [busy, setBusy] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [refresh, setRefresh] = useState(0);

  const load = useCallback(() => getInquiry(inquiryId)
    .then((data) => {
      setInquiry(data.inquiry);
      setLoadError("");
    })
    .catch((err) => setLoadError(err?.message || "Unable to load this booking.")), [inquiryId]);

  const loadTerms = useCallback(() => getTerms().then(setTerms).catch(() => {}), []);

  useEffect(() => {
    load();
    loadTerms();
    const timer = window.setInterval(() => {
      setNow(Date.now());
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, loadTerms]);

  const loaded = Boolean(inquiry);
  useEffect(() => {
    if (loaded && hash === "#messages") document.getElementById("messages")?.scrollIntoView({ block: "start" });
  }, [loaded, hash]);

  async function run(action, success) {
    try {
      setBusy(true);
      setError("");
      setNotice("");
      await action();
      setEditingTime(false);
      setNotice(success);
      window.dispatchEvent(new Event("anandam:tokens-updated"));
    } catch (err) {
      setError(err?.message || "That did not work. Please try again.");
      setRefresh((value) => value + 1);
    } finally {
      await Promise.all([load(), loadTerms()]);
      setBusy(false);
    }
  }

  if (!inquiry) {
    return (
      <div className="bk-page">
        <BackLink to="/app/inquiries">Back to bookings</BackLink>
        {loadError ? <Notice tone="error">{loadError}</Notice> : <Loading label="Loading booking…" />}
      </div>
    );
  }

  const sent = inquiry.direction === "SENT";
  const other = sent ? inquiry.recipient : inquiry.sender;
  const appointment = inquiry.appointment;
  const payment = inquiry.payment;
  const rate = inquiry.tokenPriceInr;
  const closed = inquiry.status === "DECLINED" || inquiry.status === "CLOSED";
  const confirmed = appointment?.status === "CONFIRMED";
  const upcoming = confirmed && new Date(appointment.scheduledStart).getTime() > now;
  const over = closed || (appointment && !confirmed);
  const pending = inquiry.proposals.find((item) => item.status === "PENDING");
  const awaitingMe = !over && pending && (sent ? pending.proposedBy === "PRACTITIONER" : pending.proposedBy === "USER");
  const canAcceptRequest = !sent && !over && inquiry.status === "PENDING";
  const allowedStatuses = sent ? ["TIME_PROPOSED", "CONFIRMED"] : ["PENDING", "RESCHEDULE_REQUESTED", "CONFIRMED"];
  const canSuggest = !over && allowedStatuses.includes(inquiry.status) && (!appointment || upcoming) && (!pending || awaitingMe);
  const canWithdraw = sent && !appointment && !closed;
  const canDecline = !sent && !appointment && !closed;
  const currentMinutes = appointment
    ? Math.round((new Date(appointment.scheduledEnd) - new Date(appointment.scheduledStart)) / 60000)
    : pending?.durationMinutes || (inquiry.requestedEnd ? Math.round((new Date(inquiry.requestedEnd) - new Date(inquiry.requestedStart)) / 60000) : 50);

  function cancelQuestion() {
    if (!appointment) return `Withdraw this request?${payment?.status === "HELD" ? ` ${formatTokens(payment.tokens)} will be returned.` : ""}`;
    if (payment?.status !== "HELD") return "Cancel this confirmed session?";
    const back = Number(payment.tokens) * payment.cancelRefundPercent / 100;
    return sent
      ? `Cancel this session? You will get back ${formatBoth(back, rate)} of ${formatTokens(payment.tokens)}.`
      : `Cancel this session? The member receives a full refund of ${formatTokens(payment.tokens)}.`;
  }

  const suggest = (payload) => run(
    () => proposeTime(inquiry.id, { ...payload, sessionType: "VIDEO" }),
    "Your suggested time was sent.",
  );

  const start = appointment?.scheduledStart || inquiry.requestedStart;
  const end = appointment?.scheduledEnd || inquiry.requestedEnd;
  const waiting = !over && waitingText(inquiry);

  return (
    <div className="bk-page">
      <PageHead
        back={<BackLink onClick={() => navigate(`/app/inquiries?box=${sent ? "sent" : "received"}`)}>All bookings</BackLink>}
        title={inquiry.serviceName || inquiry.supportTopic || "Session request"}
        tools={(
          <div className="bk-actions">
            {inquiry.freeIntro && <span className="bk-tag">Free intro</span>}
            <Status value={inquiry.displayStatus}>{bookingStatus(inquiry.displayStatus)}</Status>
          </div>
        )}
      >
        <p>{sent ? "With" : "Requested by"} {other.name}</p>
      </PageHead>

      {notice && <Notice tone="success">{notice}</Notice>}
      {(error || loadError) && <Notice tone="error">{error || loadError}</Notice>}

      {waiting && (
        <div className={`bk-banner${inquiry.needsMyResponse ? " is-action" : ""}`}>
          <Hourglass size={20} aria-hidden="true" />
          <div>
            <strong>{waiting}</strong>
            {inquiry.expiresAt && <span>Reply due by {formatDateTime(inquiry.expiresAt)}.</span>}
          </div>
        </div>
      )}

      <div className="bk-columns">
        <div className="bk-main">
          <section className="bk-card">
            <div className="bk-card-head"><h2>Session</h2>{appointment && <Status value={appointment.status}>{bookingStatus(appointment.status)}</Status>}</div>
            <div className="bk-when">
              <span className="bk-empty-icon">{appointment ? <CalendarCheck size={22} aria-hidden="true" /> : <CalendarClock size={22} aria-hidden="true" />}</span>
              <div className="bk-when-main">
                <strong>{formatDateTime(start)}</strong>
                <span className="bk-muted">
                  {end ? `${Math.round((new Date(end) - new Date(start)) / 60000)} minutes. ` : ""}
                  {appointment ? "Confirmed time." : over ? "No session was confirmed." : "Requested time, not confirmed yet."}
                </span>
                {differsInZone(start, browserTimeZone(), inquiry.timeZone) ? <span className="bk-muted">{formatDateTime(start, inquiry.timeZone)} in {inquiry.timeZone}</span> : null}
              </div>
            </div>

            {pending && !over && (
              <Proposal
                key={pending.id}
                inquiry={inquiry}
                proposal={pending}
                awaitingMe={awaitingMe}
                otherName={other.name}
                terms={terms}
                busy={busy}
                onAccept={(expectedTokens) => run(() => acceptBooking(inquiry.id, { proposalId: pending.id, expectedTokens }), "The session is confirmed at the new time.")}
                onDecline={() => {
                  const consequence = confirmed ? "Your original booking stays as it is." : sent ? "This closes the request and returns any held tokens." : "This closes the request and refunds the member.";
                  if (window.confirm(`Decline this time? ${consequence}`)) run(() => declineProposal(inquiry.id, pending.id), "Suggested time declined.");
                }}
              />
            )}

            {confirmed && appointment.paymentRequired && !appointment.paid && (
              <div className="bk-callout is-action">
                {sent ? (
                  <div className="bk-stack">
                    <p><strong>Payment needed before joining:</strong> {formatBoth(appointment.tokenPrice, rate)}</p>
                    <p className="bk-muted">Your balance: {terms ? formatBoth(terms.tokenBalance, rate) : "…"}</p>
                    <button type="button" className="bk-button" disabled={busy || !terms || terms.tokenBalance < Number(appointment.tokenPrice)} onClick={() => window.confirm(`Pay ${formatTokens(appointment.tokenPrice)} for this session?`) && run(() => payForSession(inquiry.id), "Payment held for your session.")}>Pay with tokens</button>
                    {terms && terms.tokenBalance < Number(appointment.tokenPrice) && <p className="bk-error">You do not have enough tokens. Use the token menu at the top to request more.</p>}
                  </div>
                ) : (
                  <p><strong>Waiting for payment.</strong> The call opens once the session is paid.</p>
                )}
              </div>
            )}

            {confirmed && <CallAccess appointment={appointment} now={now} />}

            {(canAcceptRequest || canSuggest || canDecline || canWithdraw || upcoming) && (
              <div className="bk-actions bk-section">
                {canAcceptRequest && <button type="button" className="bk-button" disabled={busy} onClick={() => run(() => acceptBooking(inquiry.id, {}), "Session confirmed.")}>Accept requested time</button>}
                {canSuggest && <button type="button" className="bk-button bk-secondary" disabled={busy} aria-expanded={editingTime} onClick={() => setEditingTime((value) => !value)}>{editingTime ? "Close" : sent ? "Choose another time" : "Suggest another time"}</button>}
                {canDecline && <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm("Decline this request? Any held tokens go back to the member.") && run(() => declineRequest(inquiry.id), "Request declined.")}>Decline request</button>}
                {canWithdraw && <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm(cancelQuestion()) && run(() => cancelSession(inquiry.id), "Request cancelled.")}>Cancel request</button>}
                {upcoming && <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm(cancelQuestion()) && run(() => cancelSession(inquiry.id), "Session cancelled.")}>Cancel session</button>}
              </div>
            )}

            {editingTime && canSuggest && (
              sent ? (
                <MemberTimeChoice
                  inquiry={inquiry}
                  minutes={currentMinutes}
                  busy={busy}
                  refresh={refresh}
                  confirmed={confirmed}
                  onSubmit={suggest}
                />
              ) : (
                <TimeSuggestion inquiry={inquiry} minutes={currentMinutes} busy={busy} onSubmit={suggest} />
              )
            )}

            {appointment?.confirmation?.canConfirm && (
              <div className="bk-callout is-action bk-stack">
                <p><strong>Do you confirm the session?</strong></p>
                <p className="bk-muted">Confirming releases the held tokens to your practitioner. If you do nothing, it is confirmed automatically on {formatDateTime(appointment.confirmation.dueAt)}. If something went wrong, report a problem instead.</p>
                <div className="bk-actions">
                  <button type="button" className="bk-button" disabled={busy} onClick={() => run(() => confirmSession(inquiry.id), "Thank you. The session is confirmed.")}>Yes, confirm the session</button>
                </div>
              </div>
            )}

            {payment?.canDispute && <ProblemReport busy={busy} onSubmit={(reason) => run(() => reportProblem(inquiry.id, reason), "Your report was sent. The payment is on hold while it is reviewed.")} />}
          </section>

          <SessionChat inquiryId={inquiryId} otherName={other.name} closed={closed} />
        </div>

        <aside className="bk-aside">
          <section className="bk-card">
            <div className="bk-head-id">
              <Avatar name={other.name} src={getPractitionerImage(other)} size="lg" />
              <div>
                <h2>{other.name}</h2>
                <p className="bk-muted">{sent ? "Practitioner" : "Member"}</p>
              </div>
            </div>
            <dl className="bk-lines bk-section">
              <div><dt>From</dt><dd>{inquiry.sender.name}{sent ? " (you)" : ""}</dd></div>
              <div><dt>To</dt><dd>{inquiry.recipient.name}{sent ? "" : " (you)"}</dd></div>
              <div><dt>Sent</dt><dd>{formatDateTime(inquiry.createdAt)}</dd></div>
              {appointment && <div><dt>Ends</dt><dd>{formatDateTime(appointment.scheduledEnd)}</dd></div>}
              {appointment && <div><dt>Fee</dt><dd>{appointment.isFreeIntro ? "Free" : appointment.tokenPrice ? `${formatMoney(appointment.sessionFee, appointment.currency)} = ${formatTokens(appointment.tokenPrice)}` : formatMoney(appointment.sessionFee, appointment.currency)}</dd></div>}
            </dl>
            <div className="bk-section">
              <h3>Message</h3>
              <p className="bk-message">{inquiry.message || "No message added."}</p>
              {inquiry.declinedReason && <p className="bk-muted">Decline reason: {inquiry.declinedReason}</p>}
            </div>
            {payment && <PaymentSummary payment={payment} sent={sent} rate={rate} />}
          </section>

          <section className="bk-card">
            <h2>Timeline</h2>
            {inquiry.timeline.length === 0 ? <p className="bk-muted">Created {formatDateTime(inquiry.createdAt)}.</p> : (
              <ol className="bk-timeline">
                {inquiry.timeline.map((event) => (
                  <li key={event.id}>
                    {event.type === "REFUNDED" && event.actor !== "Admin"
                      ? <span><strong>Tokens refunded</strong></span>
                      : <span><strong>{event.actor}</strong> {EVENTS[event.type] || statusLabel(event.type).toLowerCase()}{event.detail ? `: ${formatDateTime(event.detail)}` : ""}</span>}
                    <small>{formatDateTime(event.createdAt)}</small>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function PaymentSummary({ payment, sent, rate }) {
  const state = payment.disputed ? "On hold while a reported problem is reviewed"
    : payment.status === "HELD" ? (sent ? "Held until you confirm the session" : "Held until the member confirms the session")
      : payment.status === "RELEASED" ? "Released after the session" : "Refunded";
  return (
    <div className="bk-callout bk-stack">
      <p><strong>Payment:</strong> {formatBoth(payment.tokens, rate)} · {state}</p>
      {Number(payment.refundedTokens) > 0 && <p>Returned to the member: {formatBoth(payment.refundedTokens, rate)}</p>}
      {!sent && payment.status !== "REFUNDED" && (
        <p className="bk-muted">Platform fee {Number(payment.feePercent)}%: {formatTokens(payment.platformAmount)} · Your share: {formatBoth(payment.providerAmount, rate)}{payment.availableAt ? ` · Cash-out from ${formatDateTime(payment.availableAt)}` : ""}</p>
      )}
      {payment.status === "HELD" && payment.cancelRefundPercent !== null && sent && (
        <p className="bk-muted">
          Cancelling now returns {payment.cancelRefundPercent}% of your tokens.
          {Number(payment.lateRefundPercent) < 100 ? ` Within ${payment.freeCancellationHours} hours of the start, ${Number(payment.lateRefundPercent)}% is returned.` : ""}
        </p>
      )}
    </div>
  );
}

function Proposal({ inquiry, proposal, awaitingMe, otherName, terms, busy, onAccept, onDecline }) {
  const [agreed, setAgreed] = useState(false);
  const sent = inquiry.direction === "SENT";
  const rate = inquiry.tokenPriceInr;
  const needsConsent = sent && proposal.priceChanged;
  const difference = needsConsent ? Number(proposal.tokens) - Number(proposal.heldTokens) : 0;
  const short = difference > 0 && terms && terms.tokenBalance < difference;
  const note = proposal.proposedBy === "USER" ? proposal.userResponseMessage : proposal.practitionerMessage;
  return (
    <div className={`bk-callout bk-stack${awaitingMe ? " is-action" : ""}`}>
      <p><strong>{awaitingMe ? `${otherName} suggested a new time` : "Your suggested time is waiting for a reply"}</strong></p>
      <p>{formatDateTime(proposal.proposedStart)} · {proposal.durationMinutes} minutes{!inquiry.freeIntro && proposal.sessionFee !== null ? ` · ${formatMoney(proposal.sessionFee, proposal.currency)}${proposal.tokens ? ` = ${formatTokens(proposal.tokens)}` : ""}` : ""}</p>
      {note && <p className="bk-muted">{note}</p>}
      {proposal.expiresAt && <p className="bk-muted">Reply by {formatDateTime(proposal.expiresAt)}.</p>}
      {inquiry.appointment?.status === "CONFIRMED" && <p className="bk-muted">The confirmed booking stays in place unless this new time is accepted.</p>}
      {awaitingMe && needsConsent && (
        <label className="bk-check">
          <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
          <span>
            I agree to the new price of {formatBoth(proposal.tokens, rate)}.{" "}
            {difference > 0 ? `${formatTokens(difference)} more will be held.` : `${formatTokens(-difference)} will be returned.`}
          </span>
        </label>
      )}
      {awaitingMe && short && <p className="bk-error">You do not have enough tokens for the new price.</p>}
      {awaitingMe && (
        <div className="bk-actions">
          <button type="button" className="bk-button" disabled={busy || (needsConsent && (!agreed || short))} onClick={() => onAccept(sent && proposal.heldTokens !== null ? proposal.tokens : undefined)}>Accept this time</button>
          <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={onDecline}>Decline this time</button>
        </div>
      )}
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
    <div className="bk-callout bk-stack">
      <p><strong>Call link</strong></p>
      <p className="bk-link"><Link to={appointment.callPath}>{link}</Link></p>
      <p className="bk-muted">
        {now > closes ? "The join window for this session has closed." : open ? `Join call is available until ${formatDateTime(appointment.joinClosesAt)}.` : `Join call becomes available ${formatDateTime(appointment.joinOpensAt)}, 10 minutes before the start.`}
      </p>
      {open && !blocked ? <Link className="bk-button" to={appointment.callPath}><Video size={16} aria-hidden="true" />Join call</Link> : <button type="button" className="bk-button" disabled><Video size={16} aria-hidden="true" />Join call</button>}
    </div>
  );
}

function MemberTimeChoice({ inquiry, minutes, busy, refresh, confirmed, onSubmit }) {
  const [start, setStart] = useState("");
  return (
    <div className="bk-sub">
      <h2>{confirmed ? "Request a different time" : "Choose another available time"}</h2>
      <SlotPicker
        practitionerId={inquiry.recipient.profileId}
        serviceId={inquiry.serviceId || "default"}
        minutes={minutes}
        inquiryId={inquiry.id}
        value={start}
        onChange={setStart}
        refresh={refresh}
        fallback={<TimeSuggestion inquiry={inquiry} minutes={minutes} busy={busy} onSubmit={onSubmit} />}
      />
      {start && <button type="button" className="bk-button" disabled={busy} onClick={() => onSubmit({ proposedStart: start, durationMinutes: minutes, timeZone: browserTimeZone() })}>Send this time to the practitioner</button>}
    </div>
  );
}

function TimeSuggestion({ inquiry, minutes, busy, onSubmit }) {
  const practitioner = inquiry.direction === "RECEIVED";
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [duration, setDuration] = useState(inquiry.freeIntro ? 15 : minutes);
  const [fee, setFee] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [openedAt] = useState(() => Date.now());
  const zone = browserTimeZone();

  function submit(event) {
    event.preventDefault();
    const start = new Date(`${date}T${time}:00`);
    if (!date || !time || Number.isNaN(start.getTime())) return setError("Choose a date and enter a time.");
    if (start.getTime() <= openedAt) return setError("Choose a time in the future.");
    setError("");
    return onSubmit({
      proposedStart: start.toISOString(),
      durationMinutes: Number(duration),
      timeZone: zone,
      message: message.trim() || undefined,
      ...(practitioner && fee !== "" ? { sessionFee: Number(fee), currency: "INR" } : {}),
    });
  }

  return (
    <form className="bk-form" onSubmit={submit}>
      <label><span>Date</span><MarketplaceDatePicker value={date} onChange={setDate} minDate={dateKey(openedAt, zone)} required /></label>
      <div className="bk-field"><span>Start time ({zone})</span><TimeDropdown value={time} onChange={setTime} required /></div>
      <label><span>Duration (minutes)</span><input type="number" min={5} max={480} step={1} value={duration} disabled={inquiry.freeIntro || (!practitioner && inquiry.bookingFlow)} onChange={(event) => setDuration(event.target.value)} required /></label>
      {practitioner && !inquiry.freeIntro && <label><span>New price in ₹ (leave empty to keep)</span><input type="number" min={0} step={0.01} value={fee} onChange={(event) => setFee(event.target.value)} /></label>}
      <label className="bk-wide"><span>Note (optional)</span><textarea rows={2} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} /></label>
      {error && <p className="bk-error bk-wide" role="alert">{error}</p>}
      <button type="submit" className="bk-button" disabled={busy}>Send suggested time</button>
    </form>
  );
}

function ProblemReport({ busy, onSubmit }) {
  const [reason, setReason] = useState("");
  return (
    <details className="bk-exact">
      <summary><ChevronRight className="bk-chevron" size={16} aria-hidden="true" />Report a problem with this session</summary>
      <form className="bk-form" onSubmit={(event) => { event.preventDefault(); onSubmit(reason.trim()); }}>
        <label className="bk-wide"><span>What went wrong?</span><textarea rows={3} maxLength={500} required value={reason} onChange={(event) => setReason(event.target.value)} /></label>
        <button type="submit" className="bk-button bk-danger" disabled={busy || !reason.trim()}>Send report and hold payment</button>
      </form>
    </details>
  );
}
