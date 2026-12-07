import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Compass, Gem, House, Landmark, LayoutGrid, Leaf, Search, SlidersHorizontal, Sunrise, TreePalm, Trees, Users, Waves, X } from "lucide-react";

import StayCard from "../components/marketplace/StayCard";
import StayFilters from "../components/marketplace/StayFilters";
import AalayaHero from "../components/marketplace/AalayaHero";
import { listPublishedResorts } from "../api/resortMarketplaceApi";
import { listPublishedResortEvents } from "../api/resortEventsPublicApi";
import { getStoredUser } from "../utils/storage";
import {
  AMENITY_FILTERS, CATEGORIES, PRICE_BASIS, categoryFor, eventPrice, eventQuery, nightlyPrice,
  placeLine, readFilters, sessionDates, stayQuery, typeLabel,
} from "../utils/stays";
import "../styles/stays.css";
import "../styles/aalaya.css";

const ICONS = { all: LayoutGrid, luxe: Gem, resorts: TreePalm, retreats: Sunrise, spiritual: Landmark, healing: Leaf, nature: Trees, residences: House, experiences: Compass, stillness: Waves, together: Users };
const NOUNS = { all: "programme", retreats: "retreat", experiences: "experience" };
const PILLARS = ["Luxury", "Hospitality", "Wellness", "Spirituality", "Experiences"];
const SCROLL_KEY = "anandam_stays_scroll";
const EMPTY = { status: "loading", items: [], page: 1, totalPages: 1, total: 0 };

function useListings(load, itemsKey, queryText) {
  const [attempt, setAttempt] = useState(0);
  const key = `${attempt}|${queryText}`;
  const [state, setState] = useState({ ...EMPTY, key });
  const latest = useRef(key);
  const current = state.key === key ? state : { ...EMPTY, key };

  const fetchPage = useCallback(async (page) => {
    const data = await load({ ...JSON.parse(queryText), page });
    return { items: data?.[itemsKey] || [], page: data?.pagination?.page || page, totalPages: data?.pagination?.totalPages || 0, total: data?.pagination?.total || 0 };
  }, [itemsKey, load, queryText]);

  useEffect(() => {
    latest.current = key;
    if (!queryText) return;
    fetchPage(1).then(
      (result) => { if (latest.current === key) setState({ ...result, key, status: "ready" }); },
      () => { if (latest.current === key) setState({ ...EMPTY, key, status: "error" }); }
    );
  }, [fetchPage, key, queryText]);

  const more = async () => {
    setState({ ...current, status: "more" });
    try {
      const result = await fetchPage(current.page + 1);
      if (latest.current !== key) return;
      setState({ ...result, key, status: "ready", items: [...current.items, ...result.items.filter((item) => !current.items.some((old) => old.id === item.id))] });
    } catch {
      if (latest.current === key) setState({ ...current, status: "more-error" });
    }
  };

  return { ...current, more, retry: () => setAttempt((value) => value + 1) };
}

function Results({ title, note, listing, noun, renderItem, emptyAction }) {
  const loadingFirst = listing.status === "loading";
  const failed = listing.status === "error";
  let summary = `${listing.total} ${noun}${listing.total === 1 ? "" : "s"} · ${note}`;
  if (loadingFirst) summary = `Loading ${noun}s…`;
  if (failed) summary = "";

  return (
    <section className="stay-results" aria-busy={loadingFirst}>
      <header>
        <h2>{title}</h2>
        <p role="status">{summary}</p>
      </header>

      {loadingFirst && (
        <ul className="stay-grid" aria-hidden="true">
          {[0, 1, 2, 3].map((key) => <li key={key} className="stay-skeleton"><span /><i /><i /></li>)}
        </ul>
      )}

      {failed && (
        <div className="stay-message" role="alert">
          <p>We couldn’t load these listings. Check your connection and try again.</p>
          <button type="button" className="stay-button" onClick={listing.retry}>Try again</button>
        </div>
      )}

      {!loadingFirst && !failed && (
        listing.items.length
          ? <ul className="stay-grid">{listing.items.map(renderItem)}</ul>
          : <div className="stay-message"><p>No {noun}s match yet. Only listings published by hosts appear here.</p>{emptyAction}</div>
      )}

      {listing.status === "more-error" && <p className="stay-inline-error" role="alert">More results didn’t load.</p>}
      {listing.page < listing.totalPages && (
        <button type="button" className="stay-button is-quiet" onClick={listing.more} disabled={listing.status === "more"}>
          {listing.status === "more" ? "Loading…" : `Show more ${noun}s`}
        </button>
      )}
    </section>
  );
}

function SearchBar({ filters, showDate, onSearch }) {
  const [draft, setDraft] = useState({ q: filters.q, date: filters.date, guests: filters.guests || "" });
  const update = (key) => (event) => setDraft({ ...draft, [key]: event.target.value });

  return (
    <form className="stay-search" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(showDate ? draft : { q: draft.q, guests: draft.guests }); }}>
      <label><span>Where</span><input type="search" value={draft.q} onChange={update("q")} placeholder="City, state or name" /></label>
      {showDate && <label><span>Retreat date</span><input type="date" value={draft.date} onChange={update("date")} /></label>}
      <label><span>Guests</span><input type="number" min="1" max="50" inputMode="numeric" value={draft.guests} onChange={update("guests")} placeholder="Any number" /></label>
      <button type="submit"><Search size={18} aria-hidden="true" /><span>Search</span></button>
    </form>
  );
}

export default function MarketplaceStaysPage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [filtersOpen, setFiltersOpen] = useState(false);

  const filters = readFilters(params);
  const category = categoryFor(filters.category);
  const showStays = category.kind !== "event";
  const showEvents = category.kind !== "stay";

  const stays = useListings(listPublishedResorts, "properties", showStays ? JSON.stringify(stayQuery(filters)) : "");
  const events = useListings(listPublishedResortEvents, "events", showEvents ? JSON.stringify(eventQuery(filters)) : "");

  const settled = (!showStays || stays.status === "ready") && (!showEvents || events.status === "ready");
  useEffect(() => {
    if (!settled) return;
    const saved = JSON.parse(sessionStorage.getItem(SCROLL_KEY) || "null");
    if (saved?.search !== location.search) return;
    sessionStorage.removeItem(SCROLL_KEY);
    window.requestAnimationFrame(() => window.scrollTo(0, saved.top));
  }, [location.search, settled]);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    next.set("tab", "stays");
    next.set("category", filters.category);
    Object.entries(changes).forEach(([key, value]) => {
      let text = String(value || "");
      if (Array.isArray(value)) text = value.join(",");
      else if (value === true) text = "1";
      if (text) next.set(key, text);
      else next.delete(key);
    });
    setParams(next, { replace: true });
  };

  const rememberScroll = () => sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ search: location.search, top: window.scrollY }));
  const clear = () => update({ q: "", date: "", guests: "", max: "", amenities: "", basis: "", included: "" });

  const chips = [
    filters.q && ["q", `“${filters.q}”`, { q: "" }],
    showEvents && filters.date && ["date", `On ${filters.date}`, { date: "" }],
    filters.guests && ["guests", `${filters.guests} guest${filters.guests === 1 ? "" : "s"}`, { guests: "" }],
    filters.max && ["max", `Up to ₹${filters.max.toLocaleString("en-IN")}`, { max: "" }],
    ...(showStays ? filters.amenities.map((key) => [key, AMENITY_FILTERS.find(([value]) => value === key)[1], { amenities: filters.amenities.filter((item) => item !== key) }]) : []),
    showEvents && filters.basis && ["basis", PRICE_BASIS.find(([value]) => value === filters.basis)[1], { basis: "" }],
    showEvents && filters.included && ["included", "Accommodation included", { included: "" }],
  ].filter(Boolean);

  const panelCount = (filters.max ? 1 : 0)
    + (showStays ? filters.amenities.length : 0)
    + (showEvents ? (filters.basis ? 1 : 0) + (filters.included ? 1 : 0) : 0);
  const emptyAction = chips.length ? <button type="button" className="stay-button is-quiet" onClick={clear}>Clear search and filters</button> : null;
  const owner = ["RESORT_OWNER", "SUPER_ADMIN"].includes(getStoredUser()?.role);

  return (
    <div className="stays">
      <SearchBar key={`${filters.q}|${filters.date}|${filters.guests}|${showEvents}`} filters={filters} showDate={showEvents} onSearch={update} />

      <AalayaHero />

      <section className="aalaya-intro" aria-labelledby="aalaya-intro-title">
        <ul className="aalaya-pillars" aria-label="What Aalaya brings together">
          {PILLARS.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <h2 id="aalaya-intro-title">Rest, Restore and Reconnect While They Are at Sea</h2>
        <p>Aalaya is a curated collection of hotels, resorts, retreats and ashrams for seafarers and their families, brought together by Anandüm.</p>
      </section>

      <div className="stay-toolbar">
        <nav className="stay-categories" aria-label="Aalaya collections">
          {CATEGORIES.map((item) => {
            const Icon = ICONS[item.key];
            return (
              <button key={item.key} type="button" aria-current={item.key === filters.category ? "page" : undefined} onClick={() => update({ category: item.key })}>
                <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
        <button type="button" className="stay-filter-button" onClick={() => setFiltersOpen(true)} aria-haspopup="dialog">
          <SlidersHorizontal size={16} aria-hidden="true" />Filters{panelCount > 0 && <b>{panelCount}</b>}
        </button>
      </div>

      {category.key !== "all" && (
        <section className="aalaya-collection" aria-labelledby="aalaya-collection-title">
          <div>
            <p className="aalaya-eyebrow">Aalaya by Anandüm</p>
            <h2 id="aalaya-collection-title">{category.title}</h2>
            <p className="aalaya-tagline">{category.tagline}</p>
            <p>{category.blurb}</p>
          </div>
          {category.key === "together" && (
            <div className="aalaya-together">
              <p>Planning with the people at home? Keep your family together on Anandüm.</p>
              <Link className="stay-button" to="/family">My family</Link>
            </div>
          )}
        </section>
      )}

      {chips.length > 0 && (
        <ul className="stay-chips" aria-label="Active filters">
          {chips.map(([key, label, change]) => (
            <li key={key}><button type="button" onClick={() => update(change)} aria-label={`Remove filter ${label}`}>{label}<X size={13} aria-hidden="true" /></button></li>
          ))}
          <li><button type="button" className="stay-text-button" onClick={clear}>Clear all</button></li>
        </ul>
      )}

      {showStays && (
        <Results
          title={category.key === "all" ? "Places to stay" : `${category.title}: places to stay`}
          note="priced per night"
          noun="stay"
          listing={stays}
          emptyAction={emptyAction}
          renderItem={(property) => (
            <StayCard
              key={property.id}
              to={`/marketplace/resorts/${encodeURIComponent(property.slug)}`}
              state={{ from: location.search }}
              onOpen={rememberScroll}
              images={[...(property.images || [])].sort((a, b) => (b.kind === "COVER") - (a.kind === "COVER")).map((image) => image.url)}
              title={property.name || "Unnamed property"}
              kind={typeLabel(property.propertyType)}
              place={placeLine(property.city, property.country)}
              price={nightlyPrice(property.rooms, filters.guests)}
            />
          )}
        />
      )}

      {showEvents && (
        <Results
          title={category.key === "all" ? "Retreats and experiences" : `${category.title}: programmes`}
          note="priced per person or package"
          noun={NOUNS[category.key]}
          listing={events}
          emptyAction={emptyAction}
          renderItem={(event) => (
            <StayCard
              key={event.id}
              to={`/marketplace/retreats/${encodeURIComponent(event.id)}`}
              state={{ from: location.search }}
              onOpen={rememberScroll}
              images={event.coverUrl ? [event.coverUrl] : []}
              title={event.name || "Untitled programme"}
              kind={typeLabel(event.listingType)}
              place={placeLine(event.property?.city, event.property?.stateRegion)}
              detail={`${sessionDates(event.nextOccurrence)}${event.accommodationIncluded ? " · Stay included" : ""}`}
              price={eventPrice(event)}
            />
          )}
        />
      )}

      <aside className="stay-host">
        <div>
          <h2>Run a hotel, resort, ashram or retreat centre?</h2>
          <p>Join the Aalaya collection. List your place and publish your retreats on Anandüm.</p>
        </div>
        {owner
          ? <Link className="stay-button" to="/app/my-property">Manage my property</Link>
          : <button type="button" className="stay-button" onClick={() => navigate("/marketplace?tab=invite")}>Invite a place</button>}
      </aside>

      <footer className="aalaya-brand">
        <strong>Aalaya</strong>
        <span>by Anandüm</span>
        <span aria-hidden="true">·</span>
        <span>Anandüm by Fathom</span>
      </footer>

      {filtersOpen && (
        <StayFilters
          filters={filters}
          showStays={showStays}
          showEvents={showEvents}
          onClose={() => setFiltersOpen(false)}
          onApply={(draft) => { setFiltersOpen(false); update(draft); }}
        />
      )}
    </div>
  );
}
