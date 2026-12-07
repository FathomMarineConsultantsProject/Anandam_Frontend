import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarOff, Check, Clock } from "lucide-react";
import { createBooking, getQuote } from "../api/platformApi";
import BookingRules from "../components/booking/BookingRules";
import SlotPicker from "../components/booking/SlotPicker";
import { Avatar, BackLink, Empty, Loading, Notice, PageHead } from "../components/booking/ui";
import { browserTimeZone, formatBoth, formatDateTime, formatMoney, formatTokens, newKey } from "../utils/bookingFormat";
import "../styles/bookings.css";
import { getPractitionerImage } from "../utils/avatar";

export default function BookSessionPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [quote, setQuote] = useState(null);
  const [serviceId, setServiceId] = useState("");
  const [start, setStart] = useState("");
  const [message, setMessage] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const attempt = useRef({ signature: "", key: "" });

  const load = useCallback(() => getQuote(slug)
    .then(setQuote)
    .catch((err) => setError(err?.message || "Unable to load this practitioner.")), [slug]);

  useEffect(() => { load(); }, [load]);

  if (!quote) {
    return (
      <div className="bk-page">
        <BackLink to={`/marketplace/practitioners/${slug}`}>Back to profile</BackLink>
        {error ? <Notice tone="error">{error}</Notice> : <Loading label="Loading booking options…" />}
      </div>
    );
  }

  const service = quote.services.find((item) => item.id === serviceId);
  const free = service?.tokens === 0;
  const short = service && Number(service.tokens) > Number(quote.tokenBalance);
  const ready = service && start && accepted && !short && !busy;

  function choose(id) {
    setServiceId(id);
    setStart("");
    setAccepted(false);
    setError("");
  }

  async function confirm() {
    const signature = [serviceId, start, service.tokens].join("|");
    if (attempt.current.signature !== signature) attempt.current = { signature, key: newKey() };
    try {
      setBusy(true);
      setError("");
      const result = await createBooking({
        practitionerId: quote.practitioner.id,
        serviceId,
        start,
        timeZone: browserTimeZone(),
        expectedTokens: service.tokens,
        acceptTerms: accepted,
        idempotencyKey: attempt.current.key,
        message: message.trim() || undefined,
      });
      window.dispatchEvent(new Event("anandam:tokens-updated"));
      navigate(`/app/inquiries/${result.inquiryId}`, { state: { justBooked: true } });
    } catch (err) {
      setError(err?.message || "Unable to book this session.");
      if (["SLOT_TAKEN", "SLOT_UNAVAILABLE"].includes(err?.code)) {
        setStart("");
        setRefresh((value) => value + 1);
      }
      if (["PRICE_CHANGED", "INSUFFICIENT_TOKENS"].includes(err?.code)) {
        setAccepted(false);
        load();
      }
      setBusy(false);
    }
  }

  const price = !service ? "Choose a service" : free ? "Free" : `${formatMoney(service.priceInr)} = ${formatTokens(service.tokens)}`;
  const showRules = service && quote.hasAvailability;

  return (
    <div className="bk-page">
      <PageHead title={`Book a session with ${quote.practitioner.name}`} back={<BackLink to={`/marketplace/practitioners/${slug}`}>Back to profile</BackLink>}>
        <p>1 token = {formatMoney(quote.tokenPriceInr)}. The session price is separate from your site access pass.</p>
      </PageHead>

      {quote.practitioner.ownProfile && <Notice tone="warn">This is your own profile, so it cannot be booked.</Notice>}

      <div className="bk-columns">
        <div className="bk-main">
          <section className="bk-card">
            <Step number={1} done={Boolean(service)}>Choose a service</Step>
            <div className="bk-options">
              {quote.services.map((item) => (
                <label key={item.id} className={`bk-option${item.id === serviceId ? " is-selected" : ""}`}>
                  <input type="radio" name="service" checked={item.id === serviceId} disabled={!item.bookable || quote.practitioner.ownProfile} onChange={() => choose(item.id)} />
                  <span className="bk-option-body">
                    <strong>{item.name}</strong>
                    <span className="bk-option-meta"><Clock size={14} aria-hidden="true" />{item.durationMinutes} minutes</span>
                    <span className="bk-option-price">{!item.bookable ? "Price not available for online booking" : item.tokens === 0 ? "Free" : `${formatMoney(item.priceInr)} = ${formatTokens(item.tokens)}`}</span>
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="bk-card">
            <Step number={2} done={Boolean(start)}>Choose a date and time</Step>
            {!quote.hasAvailability && (
              <Empty icon={CalendarOff} title="No bookable hours yet" action={<Link className="bk-button" to={`/marketplace/practitioners/${slug}/enquire`}>Send an enquiry instead</Link>}>This practitioner has not published their calendar.</Empty>
            )}
            {quote.hasAvailability && (service
              ? <SlotPicker key={serviceId} practitionerId={quote.practitioner.id} serviceId={serviceId} value={start} onChange={setStart} refresh={refresh} />
              : <p className="bk-muted">Pick a service first. Its length decides which start times fit.</p>)}
          </section>

          {showRules && (
            <section className="bk-card">
              <Step number={3} done={accepted}>Before you confirm</Step>
              <h3 className="bk-subtitle">Cancellation, expiry and refunds</h3>
              <BookingRules policy={quote.policy} free={free} />
              <div className="bk-form">
                <label className="bk-wide"><span>Message to the practitioner (optional)</span><textarea rows={3} maxLength={2000} value={message} placeholder="What would you like help with?" onChange={(event) => setMessage(event.target.value)} /></label>
              </div>
            </section>
          )}
        </div>

        <aside className="bk-aside bk-aside-sticky" aria-label="Booking summary">
          <section className="bk-card">
            <div className="bk-head-id">
              <Avatar name={quote.practitioner.name} src={getPractitionerImage(quote.practitioner)} size="lg" />
              <div>
                <h2>Your booking</h2>
                <p className="bk-muted">with {quote.practitioner.name}</p>
              </div>
            </div>
            <dl className="bk-lines bk-section">
              <div><dt>Service</dt><dd>{service?.name || "Not chosen"}</dd></div>
              <div><dt>When</dt><dd>{start ? formatDateTime(start) : "Not chosen"}</dd></div>
              <div><dt>Duration</dt><dd>{service ? `${service.durationMinutes} minutes` : "—"}</dd></div>
              {service && !free && <div><dt>Platform commission</dt><dd>{Number(quote.policy.platformFeePercent)}% (included in the price)</dd></div>}
              <div><dt>Your balance</dt><dd>{formatBoth(quote.tokenBalance, quote.tokenPriceInr)}</dd></div>
              <div className="is-total"><dt>Price</dt><dd>{price}</dd></div>
            </dl>
            <div className="bk-stack bk-fill bk-section">
              {short && <Notice tone="error">You need {formatTokens(Number(service.tokens) - Number(quote.tokenBalance))} more. Use the token menu at the top to request tokens.</Notice>}
              {error && <Notice tone="error">{error}</Notice>}
              {showRules && start && (
                <label className="bk-check"><input type="checkbox" checked={accepted} onChange={(event) => setAccepted(event.target.checked)} /><span>I agree to these rules{free ? "" : ` and to ${formatTokens(service.tokens)} being held now`}.</span></label>
              )}
              <button type="button" className="bk-button bk-block" disabled={!ready} onClick={confirm}>
                {busy ? "Booking…" : !service || !start ? "Choose a service and time" : free ? "Request free session" : `Hold ${formatTokens(service.tokens)} and request`}
              </button>
              <p className="bk-muted">The booking is not confirmed until the practitioner accepts.</p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

function Step({ number, done, children }) {
  return (
    <div className={`bk-step${done ? " is-done" : ""}`}>
      <span className="bk-step-number" aria-hidden="true">{done ? <Check size={15} /> : number}</span>
      <h2>{children}</h2>
    </div>
  );
}
