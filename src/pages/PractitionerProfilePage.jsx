import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getPractitionerBySlug } from "../api/marketplaceApi";
import { getPractitionerPreview } from "../api/practitionerOnboardingApi";
import { getPractitionerImage } from "../utils/avatar";
import {
  describePractitionerStatus,
  formatQualification,
  formatSessionPrice,
  safeExternalUrl,
} from "../utils/practitionerDisplay";
import anchorIcon from "../assets/practitioner-profile/anchor.svg";
import backIcon from "../assets/practitioner-profile/back.svg";
import calendarClockIcon from "../assets/practitioner-profile/calendar-clock.svg";
import chatIcon from "../assets/practitioner-profile/chat.svg";
import clockIcon from "../assets/practitioner-profile/clock.svg";
import experienceIcon from "../assets/practitioner-profile/experience.svg";
import languagesIcon from "../assets/practitioner-profile/languages.svg";
import locationIcon from "../assets/practitioner-profile/location.svg";
import micIcon from "../assets/practitioner-profile/mic.svg";
import onlineIcon from "../assets/practitioner-profile/online.svg";
import qualificationIcon from "../assets/practitioner-profile/qualification.svg";
import shieldIcon from "../assets/practitioner-profile/shield.svg";
import videoIcon from "../assets/practitioner-profile/video.svg";
import "../styles/marketplace.css";
import "../styles/practitioner-profile.css";

const LINKS = [
  ["websiteUrl", "Website"],
  ["instagramUrl", "Instagram"],
  ["facebookUrl", "Facebook"],
  ["youtubeUrl", "YouTube"],
];

const CONTACT_MODES = [
  { id: "video", label: "Video", icon: videoIcon, width: 16, height: 16, description: "Connect through a face-to-face video session." },
  { id: "voice", label: "Voice", icon: micIcon, width: 10, height: 16, description: "Connect through an audio-only session." },
  { id: "chat", label: "Chat", icon: chatIcon, width: 21, height: 19.5, description: "Connect through text-based conversation." },
];

const REASONS = [
  { icon: anchorIcon, title: "Understands life at sea", text: "Support tailored to the emotional challenges of seafarers and their families." },
  { icon: calendarClockIcon, title: "Flexible session timings", text: "Arrange sessions around your work commitments and watch schedules." },
  { icon: shieldIcon, title: "A private and supportive space", text: "Discuss personal concerns in a respectful, non-judgemental environment." },
];

const HONORIFIC = /^(dr|mr|mrs|ms|mx|prof|capt)\.?$/i;

function getFirstName(name) {
  const parts = name.trim().split(/\s+/);
  return parts.find((part) => !HONORIFIC.test(part)) || name;
}

export default function PractitionerProfilePage({ preview = false }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contactMode, setContactMode] = useState(CONTACT_MODES[0].id);

  useEffect(() => {
    let active = true;
    const request = preview ? getPractitionerPreview() : getPractitionerBySlug(slug);
    request
      .then((result) => active && setData(result))
      .catch((err) => active && setError(err?.message || "Unable to load practitioner."))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, [slug, preview]);

  const practitioner = data?.practitioner;

  if (loading) return <div className="mk-loading">Loading profile…</div>;
  if (!practitioner) return <div className="mk-loading">{error || "Practitioner not found."}</div>;

  const name = practitioner.user?.fullName || "Practitioner";
  const firstName = getFirstName(name);
  const title = practitioner.professionalTitle || practitioner.practitionerType;
  const image = getPractitionerImage(practitioner);
  const languages = (practitioner.languages || []).join(", ");
  const specialties = (practitioner.specialties || []).map((item) => item.specialty?.name || item.name).filter(Boolean);
  const qualifications = (practitioner.qualifications?.length
    ? practitioner.qualifications
    : practitioner.qualificationSummary ? [practitioner.qualificationSummary] : []
  ).map(formatQualification).filter(Boolean);
  const about = practitioner.about || practitioner.shortBio;
  const price = formatSessionPrice(practitioner.sessionPrice, practitioner.currency);
  const duration = practitioner.sessionDurationMinutes;
  const experience = practitioner.experienceYears;
  const hasExperience = experience !== null && experience !== undefined;
  const links = LINKS
    .map(([field, label]) => ({ label, href: safeExternalUrl(practitioner[field]) }))
    .filter((link) => link.href);
  const rating = Number(practitioner.rating) || null;
  const accepting = practitioner.acceptingNewClients !== false;
  const activeMode = CONTACT_MODES.find((mode) => mode.id === contactMode);

  return (
    <main className="marketplace-page pp-page">
      <button type="button" className="pp-back" onClick={() => navigate(-1)}>
        <Icon src={backIcon} size={18} />
        Back
      </button>

      {preview && (
        <div className="mk-error-banner pp-banner" role="status">
          <strong>Preview.</strong> {describePractitionerStatus(data)}
        </div>
      )}

      <article className="pp-card">
        <div className="pp-top">
          <div className="pp-intro">
            <header className="pp-head">
              <div className="pp-photo">{image ? <img src={image} alt={name} /> : name[0]}</div>
              <div className="pp-identity">
                <h1>{name}</h1>
                {title && <p className="pp-title">{title}</p>}
                {languages && <p className="pp-languages">{languages}</p>}
                {rating && <Rating value={rating} />}
              </div>
            </header>

            <ProfileSection title="About me">
              <p className="pp-about">{about || "Not added"}</p>
            </ProfileSection>
          </div>

          <aside className="pp-enquiry">
            <div className="pp-modes" role="group" aria-label="Session format">
              {CONTACT_MODES.map((mode) => (
                <button
                  type="button"
                  key={mode.id}
                  className="pp-mode"
                  aria-pressed={mode.id === contactMode}
                  onClick={() => setContactMode(mode.id)}
                >
                  <Icon src={mode.icon} width={mode.width} height={mode.height} />
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="pp-mode-description" aria-live="polite">{activeMode.description}</p>

            <p className="pp-price">
              {price ? <><strong>{price}</strong> <span>/session</span></> : <span>Session fee not added</span>}
            </p>

            {preview ? (
              <>
                <h2>This is how seafarers see you.</h2>
                <p className="pp-enquiry-copy">Private details such as your contact information and documents are never shown.</p>
                <button type="button" className="pp-button pp-button-wide" onClick={() => navigate("/app/profile")}>Back to my profile</button>
              </>
            ) : (
              <>
                <h2>Book with {firstName}</h2>
                <p className="pp-enquiry-copy">{accepting ? "Tell us what you need support with and when you’re available for a session." : "This practitioner is not accepting new clients at the moment."}</p>
                <button type="button" className="pp-button pp-button-wide" disabled={!accepting} onClick={() => navigate(`/marketplace/practitioners/${slug}/book`)}>Book a session</button>
                <button type="button" className="pp-button pp-button-wide pp-button-outline" disabled={!accepting} onClick={() => navigate(`/marketplace/practitioners/${slug}/enquire`)}>Send Enquiry</button>
                <small>A booking or enquiry is only confirmed once the practitioner accepts.</small>
              </>
            )}
          </aside>
        </div>

        <ProfileSection title="Services offered" subtitle="Your enquiry is for this session.">
          <div className="pp-service">
            <div className="pp-service-info">
              <div className="pp-service-name">
                <h3>One-to-one session</h3>
                {practitioner.practitionerType && <span>{practitioner.practitionerType}</span>}
              </div>
              <div className="pp-service-meta">
                <span><Icon src={onlineIcon} size={15} />{practitioner.sessionType || "Online"}</span>
                <span><Icon src={clockIcon} size={15} />{duration ? `${duration} minutes` : "Duration not added"}</span>
              </div>
            </div>
            <div className="pp-service-price">
              <strong>{price || "Not added"}</strong>
              <span>per session</span>
            </div>
          </div>
        </ProfileSection>

        {specialties.length > 0 && (
          <ProfileSection title="Specialties">
            <ul className="pp-tags">
              {specialties.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </ProfileSection>
        )}

        <ProfileSection title="Why choose this practitioner?">
          <ul className="pp-reasons">
            {REASONS.map((reason) => (
              <li key={reason.title}>
                <span className="pp-reason-icon"><Icon src={reason.icon} size={20} /></span>
                <div>
                  <h3>{reason.title}</h3>
                  <p>{reason.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </ProfileSection>

        <ProfileSection title="Professional background">
          <dl className="pp-facts">
            <Fact icon={qualificationIcon} label="Qualifications">
              {qualifications.length > 0 ? qualifications.map((item, index) => <span key={`${item}-${index}`}>{item}</span>) : "Not added"}
            </Fact>
            <Fact icon={experienceIcon} label="Professional experience">
              {hasExperience ? `${experience} ${Number(experience) === 1 ? "year" : "years"}` : "Not added"}
            </Fact>
            <Fact icon={languagesIcon} label="Languages">{languages || "Not added"}</Fact>
            <Fact icon={locationIcon} label="Location">{practitioner.location || "Not added"}</Fact>
          </dl>
          {links.length > 0 && (
            <div className="pp-links">
              {links.map((link) => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>)}
            </div>
          )}
        </ProfileSection>

        <ProfileSection title="Things to know">
          <div className="pp-notes">
            <div>
              <h3>Session availability</h3>
              <p>Session timings are confirmed directly with your practitioner.</p>
            </div>
            <div>
              <h3>Privacy</h3>
              <p>Private details such as contact information and documents are never shown on this profile.</p>
            </div>
            <div>
              <h3>Need urgent support?</h3>
              <p>These sessions are not intended for emergencies. <Link to="/app/emergency">Access emergency support</Link> if you need immediate help.</p>
            </div>
          </div>
        </ProfileSection>
      </article>
    </main>
  );
}

function Icon({ src, size, width = size, height = size }) {
  return <span className="pp-icon" aria-hidden="true" style={{ width, height, "--pp-icon": `url("${src}")` }} />;
}

function Rating({ value }) {
  const percent = Math.min(Math.max(value / 5, 0), 1) * 100;
  return (
    <div className="pp-rating" role="img" aria-label={`Rated ${value.toFixed(1)} out of 5`}>
      <span className="pp-stars" aria-hidden="true">
        ★★★★★
        <span style={{ width: `${percent}%` }}>★★★★★</span>
      </span>
      <strong aria-hidden="true">{value.toFixed(1)}</strong>
    </div>
  );
}

function ProfileSection({ title, subtitle, children }) {
  return (
    <section className="pp-section">
      <h2>{title}</h2>
      {subtitle && <p className="pp-subtitle">{subtitle}</p>}
      {children}
    </section>
  );
}

function Fact({ icon, label, children }) {
  return (
    <div className="pp-fact">
      <span className="pp-fact-icon"><Icon src={icon} size={18} /></span>
      <div>
        <dt>{label}</dt>
        <dd>{children}</dd>
      </div>
    </div>
  );
}
