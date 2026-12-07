import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  useNavigate,
} from "react-router-dom";

import {
  acceptProposal,
  getMyAppointments,
  getMyEnquiries,
  getPractitioners,
  requestAnotherTime,
} from "../api/marketplaceApi";

import EnquiryStatusCard from "../components/marketplace/EnquiryStatusCard";
import SessionCard from "../components/marketplace/SessionCard";
import RescheduleModal from "../components/marketplace/RescheduleModal";

import { getPractitionerImage } from "../utils/avatar";

import "../styles/marketplace.css";
import "../styles/marketplaceCare.css";
// Use the five existing original marketplace illustrations (no screenshot crops or renamed files).
import careHero from "../assets/marketplace/main page illustrations/Property 1=care.png";
import familiesHero from "../assets/marketplace/main page illustrations/Property 1=Families.png";
import childrenHero from "../assets/marketplace/main page illustrations/Property 1=Children & Abode.png";
import experiencesHero from "../assets/marketplace/main page illustrations/Property 1=Experiences.png";
import programmesHero from "../assets/marketplace/main page illustrations/Property 1=progtams.png";
import careWatchkeepers from "../assets/marketplace/care-programme-watchkeepers.png";
import careStrength from "../assets/marketplace/care-programme-strength.png";
import carePartners from "../assets/marketplace/care-programme-partners.png";

const CATEGORIES = [
  "All", "Counselling", "Sleep & fatigue", "Mindfulness", "Fitness",
  "Nutrition", "Family & partners", "Peer circles", "Port gyms",
  "Spa & recovery", "Telehealth",
];

// One image for each marketplace section; Care stays first.
const CARE_SLIDES = [
  { src: careHero, alt: "Care — a seafarer speaking with a counsellor" },
  { src: familiesHero, alt: "Families — Anandum marketplace illustration" },
  { src: childrenHero, alt: "Children and Abode — Anandum marketplace illustration" },
  { src: experiencesHero, alt: "Experiences — Anandum marketplace illustration" },
  { src: programmesHero, alt: "Programmes — Anandum marketplace illustration" },
];

const CARE_PROGRAMMES = [
  {
    title: "8-Week Reset For Watchkeepers",
    description: "Sleep better on 4-on, 8-off watches with coaching and a simple routine.",
    image: careWatchkeepers,
  },
  {
    title: "Strength At Sea: Training Without A Gym",
    description: "Coach-led workouts for small spaces at sea.",
    image: careStrength,
  },
  {
    title: "Staying Close: A Course For Crew And Partners",
    description: "Couples sessions around port calls.",
    image: carePartners,
  },
];


const CATEGORY_KEYWORDS = {
  "Counselling": ["counsel", "therap", "mental", "psycholog", "stress"],
  "Sleep & fatigue": ["sleep", "fatigue", "insomnia", "rest"],
  "Mindfulness": ["mindful", "meditat", "yoga"],
  "Fitness": ["fitness", "workout", "train", "strength"],
  "Nutrition": ["nutrition", "diet", "food"],
  "Family & partners": ["family", "partner", "couple", "relationship"],
  "Peer circles": ["peer", "group", "circle"],
  "Port gyms": ["gym", "port", "fitness"],
  "Spa & recovery": ["spa", "massage", "recovery"],
  "Telehealth": ["online", "telehealth", "virtual", "video"],
};

const PAGE_SIZE = 12;

const EMPTY_RESULT = {
  key: null,
  items: [],
  page: 0,
  totalPages: 0,
  error: "",
};

function fetchPractitionerPage(filters, page) {
  const { category, language, location, search } = filters;
  const params = { page, limit: PAGE_SIZE };
  const keywords = CATEGORY_KEYWORDS[category];

  if (keywords) params.keywords = keywords.join(",");
  if (language) params.language = language;
  if (location) params.location = location;
  if (search) params.search = search;

  return getPractitioners(params);
}

function fetchActivity() {
  return Promise.all([
    getMyEnquiries().catch(() => ({ enquiries: [] })),
    getMyAppointments().catch(() => ({ appointments: [] })),
  ]);
}

function listErrorMessage(err) {
  return err?.data?.message || err?.message || "Unable to load marketplace.";
}

function zonedDateTimeToUtc(
  dateString,
  timeString,
  timeZone
) {
  const [year, month, day] =
    dateString
      .split("-")
      .map(Number);

  const [hour, minute] =
    timeString
      .split(":")
      .map(Number);

  const target =
    Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      0
    );

  let guess = target;

  const formatter =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }
    );

  for (
    let i = 0;
    i < 2;
    i += 1
  ) {
    const parts =
      Object.fromEntries(
        formatter
          .formatToParts(
            new Date(guess)
          )
          .filter(
            (part) =>
              part.type !==
              "literal"
          )
          .map(
            (part) => [
              part.type,
              Number(
                part.value
              ),
            ]
          )
      );

    const shown =
      Date.UTC(
        parts.year,
        parts.month - 1,
        parts.day,
        parts.hour,
        parts.minute,
        parts.second || 0
      );

    guess +=
      target - shown;
  }

  return new Date(
    guess
  ).toISOString();
}

export default function MarketplacePage() {
  const navigate = useNavigate();

  const [result, setResult] =
    useState(EMPTY_RESULT);

  const [facets, setFacets] =
    useState({ languages: [], locations: [] });

  const [loadingMoreKey, setLoadingMoreKey] =
    useState(null);

  const requestRef = useRef(0);

  const [enquiries, setEnquiries] =
    useState([]);

  const [confirming, setConfirming] =
    useState(false);

  const [rescheduling, setRescheduling] =
    useState(null);
  const [appointments, setAppointments] =
    useState([]);

  const [category, setCategory] =
    useState("All");

  const [careSupport, setCareSupport] = useState("");
  const [careSupportApplied, setCareSupportApplied] = useState("");
  const [careWhen, setCareWhen] = useState("");
  const [careWho, setCareWho] = useState("Just me");
  const [slideIndex, setSlideIndex] = useState(0);

  const [language, setLanguage] =
    useState("");

  const [location, setLocation] =
    useState("");

  const [error, setError] =
    useState("");

  const [appliedLocation, setAppliedLocation] =
    useState("");

  const filtersKey = JSON.stringify({
    category,
    language,
    location: appliedLocation,
    search: careSupportApplied,
  });

  const loading = result.key !== filtersKey;
  const loadingMore = loadingMoreKey === filtersKey;

  useEffect(() => {
    const timer = window.setTimeout(
      () => setAppliedLocation(location.trim()),
      300
    );
    return () => window.clearTimeout(timer);
  }, [location]);

  // First page, whenever the filters change.
  useEffect(() => {
    const request = ++requestRef.current;

    fetchPractitionerPage(JSON.parse(filtersKey), 1)
      .then((data) => {
        if (request !== requestRef.current) return;
        setResult({
          key: filtersKey,
          items: data?.practitioners || [],
          page: 1,
          totalPages: data?.pagination?.totalPages || 0,
          error: "",
        });
        if (data?.facets) setFacets(data.facets);
      })
      .catch((err) => {
        if (request !== requestRef.current) return;
        setResult({ ...EMPTY_RESULT, key: filtersKey, error: listErrorMessage(err) });
      });
  }, [filtersKey]);

  const loadMore = async () => {
    const request = requestRef.current;
    const nextPage = result.page + 1;

    setLoadingMoreKey(filtersKey);

    try {
      const data = await fetchPractitionerPage(JSON.parse(filtersKey), nextPage);
      if (request !== requestRef.current) return;
      setResult((current) => {
        const seen = new Set(current.items.map((item) => item.id));
        return {
          ...current,
          items: [
            ...current.items,
            ...(data?.practitioners || []).filter((item) => !seen.has(item.id)),
          ],
          page: nextPage,
          totalPages: data?.pagination?.totalPages || 0,
          error: "",
        };
      });
    } catch (err) {
      if (request !== requestRef.current) return;
      // Keep what is already on screen.
      setResult((current) => ({ ...current, error: listErrorMessage(err) }));
    } finally {
      setLoadingMoreKey((current) => (current === filtersKey ? null : current));
    }
  };

  const showActivity = ([enquiryData, appointmentData]) => {
    setEnquiries(enquiryData?.enquiries || []);
    setAppointments(appointmentData?.appointments || []);
  };

  const load = async () => {
    showActivity(await fetchActivity());
  };

  async function confirmProposal(
    proposal
  ) {
    if (
      !activeEnquiry ||
      !proposal
    ) {
      return;
    }

    try {
      setConfirming(true);
      setError("");

      await acceptProposal(
        activeEnquiry.id,
        proposal.id
      );

      await load();
    } catch (err) {
      setError(
        err?.data?.message ||
        err?.message ||
        "Unable to confirm session."
      );
    } finally {
      setConfirming(false);
    }
  };

  async function sendNewTime(
    values
  ) {
    if (
      !activeEnquiry ||
      !rescheduling
    ) {
      return;
    }

    try {
      setConfirming(true);
      setError("");

      const proposedStart =
        zonedDateTimeToUtc(
          values.date,
          values.time,
          values.timeZone
        );

      await requestAnotherTime(
        activeEnquiry.id,
        rescheduling.id,
        {
          proposedStart,

          durationMinutes:
            values.durationMinutes,

          timeZone:
            values.timeZone,

          sessionType:
            rescheduling
              .sessionType ||
            "VIDEO",

          message:
            values.reason,
        }
      );

      setRescheduling(null);

      await load();
    } catch (err) {
      setError(
        err?.data?.message ||
        err?.message ||
        "Unable to request another time."
      );
    } finally {
      setConfirming(false);
    }
  };

  useEffect(() => {
    let active = true;

    fetchActivity().then((data) => {
      if (active) showActivity(data);
    });

    return () => {
      active = false;
    };
  }, []);

  /*
    Once an appointment exists, the marketplace
    should show the booked session card instead
    of continuing to show a CONFIRMED enquiry.
  */
  const upcomingAppointment =
    useMemo(() => {
      return appointments
        .filter(
          (item) =>
            item.status ===
            "CONFIRMED"
        )
        .sort(
          (a, b) =>
            new Date(
              a.scheduledStart
            ) -
            new Date(
              b.scheduledStart
            )
        )[0] || null;
    }, [appointments]);

  const activeEnquiries =
    useMemo(
      () =>
        enquiries.filter(
          (
            enquiry
          ) => {
            const appointmentStatus =
              enquiry
                ?.appointment
                ?.status;

            const ended =
              [
                "COMPLETED",
                "CANCELLED",
                "NO_SHOW",
              ].includes(
                appointmentStatus
              );

            if (ended) {
              return false;
            }

            return [
              "PENDING",
              "TIME_PROPOSED",
              "RESCHEDULE_REQUESTED",
            ].includes(
              enquiry.status
            );
          }
        ),
      [enquiries]
    );

  const activeEnquiry =
    activeEnquiries[0] ||
    null;

  useEffect(() => {
    if (CARE_SLIDES.length < 2) return undefined;
    const timer = window.setInterval(() => setSlideIndex((i) => (i + 1) % CARE_SLIDES.length), 6500);
    return () => window.clearInterval(timer);
  }, []);
  const moveSlide = (direction) => setSlideIndex((i) =>
    (i + direction + CARE_SLIDES.length) % CARE_SLIDES.length);
  const onCareSearch = (event) => {
    event.preventDefault();
    setCareSupportApplied(careSupport.trim());
  };

  const { languages = [], locations = [] } = facets;
  const listError = loading ? "" : result.error;

  const enquiryCount =
    enquiries.filter(
      (item) =>
        ![
          "DECLINED",
          "CLOSED",
        ].includes(
          item.status
        )
    ).length;

  return (
    <main className="marketplace-page mk-care-page">
      <section className="mk-care-search" aria-label="Find care">
        <form onSubmit={onCareSearch}>
          <label className="mk-care-search-field">
            <strong>Where</strong>
            <input type="search" value={location} onChange={(event) => setLocation(event.target.value)}
              list="mk-care-locations" placeholder="Where are you going?" aria-label="Location" />
            <datalist id="mk-care-locations">{locations.map((place) => <option key={place} value={place} />)}</datalist>
          </label>
          <label className="mk-care-search-field mk-care-search-date">
            <strong>When</strong>
            <input type="date" value={careWhen} onChange={(event) => setCareWhen(event.target.value)}
              aria-label="Preferred visit date" title="Preferred date; confirm availability when enquiring" />
          </label>
          <label className="mk-care-search-field">
            <strong>Support</strong>
            <input value={careSupport} onChange={(event) => setCareSupport(event.target.value)}
              placeholder="What would help?" aria-label="Support needed" />
          </label>
          <label className="mk-care-search-field mk-care-search-who">
            <strong>Who</strong>
            <select value={careWho} onChange={(event) => setCareWho(event.target.value)} aria-label="Who is seeking care">
              <option>Just me</option><option>My partner</option><option>My family</option><option>A crew member</option>
            </select>
          </label>
          <button type="submit" className="mk-care-search-submit" aria-label="Search practitioners" title="Search practitioners">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" />
            </svg>
          </button>
        </form>
      </section>

      <section className="mk-care-hero" aria-label="Care and wellbeing slideshow">
        {CARE_SLIDES.map((slide, index) => (
          <img src={slide.src} alt={slide.alt}
            key={slide.alt} className={index === slideIndex ? "active" : ""} loading={index === 0 ? "eager" : "lazy"} />
        ))}
        {CARE_SLIDES.length > 1 && <div className="mk-care-hero-dots" aria-label="Slideshow images">
          {CARE_SLIDES.map((_, index) => <button type="button" key={index}
            aria-label={`Show slide ${index + 1}`} aria-current={slideIndex === index ? "true" : undefined}
            className={slideIndex === index ? "active" : ""} onClick={() => setSlideIndex(index)} />)}
        </div>}
        {CARE_SLIDES.length > 1 && <div className="mk-care-hero-arrows">
          <button type="button" aria-label="Previous slide" onClick={() => moveSlide(-1)}>‹</button>
          <button type="button" aria-label="Next slide" onClick={() => moveSlide(1)}>›</button>
        </div>}
      </section>

      <nav className="mk-care-filter-chips" aria-label="Filter practitioner specialties">
        {CATEGORIES.map((item) => <button key={item} type="button"
          className={item === category ? "active" : ""} aria-pressed={category === item}
          onClick={() => setCategory(item)}>{item}</button>)}
      </nav>

      <section className="mk-care-list" aria-label="Practitioners">
        <div className="mk-care-section-heading">
          <div>
            <h2>Talk To Someone Who Knows Life At Sea</h2>
            <p>Counsellors With Maritime Experience, Online Across Every Time Zone.</p>
          </div>
          <div className="mk-care-list-actions">
            <label className="mk-care-lang-label">Language <select value={language}
              onChange={(event) => setLanguage(event.target.value)} aria-label="Filter by language">
              <option value="">Any language</option>
              {languages.map((item) => <option key={item} value={item}>{item}</option>)}
            </select></label>
            <button type="button" className="mk-care-text-link" onClick={() => navigate("/marketplace/enquiries")}>My enquiries{enquiryCount ? ` (${enquiryCount})` : ""}</button>
          </div>
        </div>
        {!!careWhen && <p className="mk-care-search-note">Preferred date: {careWhen}. Exact practitioner availability is confirmed during your enquiry.</p>}
        {upcomingAppointment ? (
          <div className="mk-care-status-wrap"><SessionCard appointment={upcomingAppointment} onChanged={load} /></div>
        ) : activeEnquiry ? (
          <div className="mk-care-status-wrap"><EnquiryStatusCard enquiry={activeEnquiry}
            onOpen={() => navigate(`/marketplace/enquiries/${activeEnquiry.id}`)}
            onConfirm={confirmProposal} onAskNewTime={(proposal) => setRescheduling(proposal)} confirming={confirming} /></div>
        ) : null}
        {rescheduling && <RescheduleModal title="Ask for new time"
          currentText={new Date(rescheduling.proposedStart).toLocaleString()}
          defaultDuration={rescheduling.durationMinutes || 40}
          timeZone={rescheduling.timeZone || activeEnquiry?.timeZone || "Asia/Kolkata"}
          onClose={() => setRescheduling(null)} onSubmit={sendNewTime} submitting={confirming} error={error} />}
        {(error || listError) && <div className="mk-error-banner" role="alert">{error || listError}</div>}
        {loading ? <div className="mk-care-feedback">Loading practitioners…</div> : (
          <div className="mk-care-practitioner-grid">
            {result.items.map((practitioner) => <CarePractitionerCard key={practitioner.id}
              practitioner={practitioner} onOpen={() => navigate(`/marketplace/practitioners/${practitioner.slug}`)} />)}
            {!result.items.length && !listError && <div className="mk-care-feedback mk-care-empty">
              <strong>No practitioners match these filters.</strong>
              <p>Try another specialty or location to see the available practitioners.</p>
              <button type="button" onClick={() => {setCategory("All");setLocation("");setLanguage("");setCareSupport("");setCareSupportApplied("");setAppliedLocation("");}}>Clear filters</button>
            </div>}
          </div>
        )}
        {!loading && result.page < result.totalPages && (
          <div className="mk-care-load-more">
            <button type="button" className="mk-care-programme-cta" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          </div>
        )}
      </section>

      <section className="mk-care-programmes" aria-label="Programmes for long contracts">
        <div className="mk-care-section-heading">
          <div><h2>Programmes For Long Contracts</h2><p>Weekly Support That Works On Ship Wi-Fi, From Sign-On To Sign-Off.</p></div>
          <button type="button" className="mk-care-programme-cta" onClick={() => navigate("/marketplace?tab=stays&category=retreats")}>Getaways & retreats near you ↗</button>
        </div>
        <div className="mk-care-programme-grid">
          {CARE_PROGRAMMES.map((programme) => (
            <button type="button" className="mk-care-programme-card" key={programme.title}
              onClick={() => navigate("/marketplace?tab=stays&category=retreats")}
              aria-label={`Explore programmes: ${programme.title}`}>
              <img src={programme.image}
                alt="" loading="lazy" />
              <span className="mk-care-programme-title">{programme.title}</span>
              <span className="mk-care-programme-desc">{programme.description}</span>
              <span className="mk-care-programme-link">Explore programmes →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mk-care-promo-grid" aria-label="Support for the maritime community">
        <article className="mk-care-promo mk-care-promo-cream">
          <small>For ship managers</small>
          <h2>Give every crew member wellness credits</h2>
          <ul>
            <li>One monthly fee per vessel, one invoice for the fleet</li>
            <li>Anonymous wellbeing reporting for crew support</li>
            <li>Crew choose their own support</li>
          </ul>
          <button type="button" onClick={() => navigate("/marketplace?tab=stays&category=retreats")}>Explore wellness programmes</button>
        </article>
        <article className="mk-care-promo mk-care-promo-blue">
          <small>Homecoming retreats</small>
          <h2>Support seafarers and their families between contracts</h2>
          <p>Counsellors, therapists, fitness and yoga coaches, meditation and spiritual teachers, dietitians, family therapists, resorts and ashrams.</p>
          <ul>
            <li>Available across time zones</li><li>Discover both online and in-person support</li><li>Enquire directly using the existing Anandum flow</li>
          </ul>
          <button type="button" onClick={() => navigate("/signup?role=PRACTITIONER")}>List your practice</button>
        </article>
      </section>
    </main>
  );
}

function CarePractitionerCard({ practitioner, onOpen }) {
  const image = getPractitionerImage(practitioner);
  const name = practitioner.user?.fullName || "Practitioner";
  const specialties = (practitioner.specialties || [])
    .map((item) => item.specialty?.name || item.name).filter(Boolean);
  const title = practitioner.professionalTitle || practitioner.practitionerType || "Wellbeing practitioner";
  const languages = (practitioner.languages || []).join(", ");
  const duration = Number(practitioner.sessionDurationMinutes) || 50;
  const numericPrice = Number(practitioner.sessionPrice);
  const currency = practitioner.currency || "INR";
  const price = practitioner.sessionPrice == null || !Number.isFinite(numericPrice)
    ? "Ask for price" : new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(numericPrice);
  // Only display a star rating when it is actually supplied by the API.
  const ratingValue = practitioner.averageRating ?? practitioner.ratingAverage ?? practitioner.rating ?? null;
  const rating = ratingValue != null && Number.isFinite(Number(ratingValue)) ? Number(ratingValue) : null;
  return (
    <article className="mk-care-card">
      <button type="button" className="mk-care-card-open" onClick={onOpen} aria-label={`View profile for ${name}`}>
        <span className="mk-care-card-image">
          {image ? <img src={image} alt={name} loading="lazy" />
            : <span className="mk-care-card-placeholder">{name.slice(0, 1).toUpperCase()}</span>}
          <span className="mk-care-card-heart" aria-hidden="true">♡</span>
        </span>
        <span className="mk-care-card-title-row">
          <strong title={name}>{name}</strong>
          {rating !== null && <span className="mk-care-card-rating">★ {rating.toFixed(1)}</span>}
        </span>
        <span className="mk-care-card-subtitle">{specialties[0] || title}</span>
        <span className="mk-care-card-languages">{languages || practitioner.location || "View practitioner profile"}</span>
        <span className="mk-care-card-price"><b>{price}</b><small> / {duration} Min</small></span>
      </button>
    </article>
  );
}
