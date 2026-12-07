import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { CalendarDays, ImageOff, MapPin, Users } from "lucide-react";

import AvailabilityRequest from "../components/marketplace/AvailabilityRequest";
import BackToResults from "../components/marketplace/BackToResults";
import { getPublishedResortEvent } from "../api/resortEventsPublicApi";
import { eventPrice, placeLine, sessionDates, typeLabel } from "../utils/stays";
import "../styles/stays.css";

function TextSection({ title, text }) {
  if (!text) return null;
  return <section className="stay-section"><h2>{title}</h2><p className="stay-prose">{text}</p></section>;
}

function RetreatDetail({ event }) {
  const location = useLocation();
  const [session, setSession] = useState(event.occurrences?.[0]?.id || "");
  const [people, setPeople] = useState("1");
  const chosen = event.occurrences?.find((item) => item.id === session);
  const cover = event.images?.find((image) => image.kind === "COVER") || event.images?.[0];
  const others = (event.images || []).filter((image) => image !== cover).slice(0, 2);
  const price = eventPrice(event);

  return (
    <article>
      <h1>{event.name}</h1>
      <p className="stay-meta">
        <span>{typeLabel(event.listingType)}</span>
        <span><MapPin size={15} aria-hidden="true" />{placeLine(event.property?.city, event.property?.stateRegion, event.property?.country)}</span>
        {event.maxParticipants && <span><Users size={15} aria-hidden="true" />Up to {event.maxParticipants} participants</span>}
      </p>

      <div className={`stay-gallery${others.length ? "" : " is-single"}`}>
        {cover ? <img src={cover.url} alt={event.name} /> : <span className="stay-card__no-photo"><ImageOff size={28} aria-hidden="true" />No photo yet</span>}
        {others.length > 0 && <div>{others.map((image) => <img key={image.url} src={image.url} alt="" loading="lazy" />)}</div>}
      </div>

      <div className="stay-columns">
        {event.property?.slug && (
          <AvailabilityRequest
            slug={event.property.slug}
            listing={event.name}
            price={price}
            complete={Boolean(chosen)}
            details={[["Dates", chosen && sessionDates(chosen)], ["Participants", people], ["Listed price", `${price.amount}${price.unit ? ` per ${price.unit}` : ""}`]]}
          >
            {event.occurrences?.length > 0 && (
              <label className="stay-field"><span>Date</span>
                <select value={session} onChange={(e) => setSession(e.target.value)}>
                  {event.occurrences.map((item) => <option key={item.id} value={item.id}>{sessionDates(item)}</option>)}
                </select>
              </label>
            )}
            <label className="stay-field"><span>Participants</span>
              <input type="number" min="1" max={event.maxParticipants || 50} value={people} onChange={(e) => setPeople(e.target.value)} />
            </label>
            {typeof event.accommodationIncluded === "boolean" && <p className="stay-request__note">{event.accommodationIncluded ? "Accommodation is included." : "Accommodation is not included."}</p>}
          </AvailabilityRequest>
        )}
        <div>
          <TextSection title="About" text={event.shortDescription} />
          <section className="stay-section">
            <h2>Upcoming dates</h2>
            {event.occurrences?.length ? (
              <ul className="stay-sessions">
                {event.occurrences.map((item) => (
                  <li key={item.id}><CalendarDays size={16} aria-hidden="true" /><div><strong>{sessionDates(item)}</strong>{item.schedule && <p className="stay-prose">{item.schedule}</p>}</div></li>
                ))}
              </ul>
            ) : <p className="stay-prose">The host hasn’t published upcoming dates.</p>}
          </section>
          <TextSection title="What’s included" text={event.whatsIncluded} />
          <TextSection title="Not included" text={event.whatsNotIncluded} />
          <TextSection title="What to bring" text={event.whatToBring} />
          <TextSection title="Who it suits" text={[event.experienceLevel, event.ageRequirements].filter(Boolean).join(" · ")} />
          <TextSection title="Cancellation policy" text={event.cancellationPolicy} />
          {event.property?.slug && (
            <section className="stay-section">
              <h2>Hosted by {event.property.name}</h2>
              <Link className="stay-text-button" to={`/marketplace/resorts/${encodeURIComponent(event.property.slug)}`} state={location.state}>View the place</Link>
            </section>
          )}
        </div>

      </div>
    </article>
  );
}

export default function MarketplaceRetreatPage() {
  const { eventId } = useParams();
  const [attempt, setAttempt] = useState(0);
  const key = `${eventId}|${attempt}`;
  const [result, setResult] = useState({ key: "", status: "loading", event: null });
  const state = result.key === key ? result : { status: "loading", event: null };

  useEffect(() => {
    let active = true;
    window.scrollTo(0, 0);
    getPublishedResortEvent(eventId).then(
      (data) => { if (active) setResult({ key, status: "ready", event: data?.event || null }); },
      (error) => { if (active) setResult({ key, status: error?.status === 404 ? "missing" : "error", event: null }); }
    );
    return () => { active = false; };
  }, [eventId, key]);

  return (
    <div className="stay-detail">
      <BackToResults fallback="?tab=stays&category=retreats" />
      {state.status === "loading" && <p className="stay-message" role="status">Loading…</p>}
      {state.status === "missing" && <div className="stay-message"><p>This listing is no longer published.</p></div>}
      {state.status === "error" && (
        <div className="stay-message" role="alert"><p>We couldn’t load this listing.</p><button type="button" className="stay-button" onClick={() => setAttempt((value) => value + 1)}>Try again</button></div>
      )}
      {state.status === "ready" && state.event && <RetreatDetail key={state.event.id} event={state.event} />}
    </div>
  );
}
