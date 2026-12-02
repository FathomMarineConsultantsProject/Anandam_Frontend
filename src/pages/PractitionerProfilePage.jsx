import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { getPractitionerBySlug } from "../api/marketplaceApi";
import { getPractitionerPreview } from "../api/practitionerOnboardingApi";
import { getPractitionerImage } from "../utils/avatar";
import {
  describePractitionerStatus,
  formatQualification,
  formatSessionPrice,
  safeExternalUrl,
} from "../utils/practitionerDisplay";
import "../styles/marketplace.css";

const LINKS = [
  ["websiteUrl", "Website"],
  ["instagramUrl", "Instagram"],
  ["facebookUrl", "Facebook"],
  ["youtubeUrl", "YouTube"],
];

export default function PractitionerProfilePage({ preview = false }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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
  const image = getPractitionerImage(practitioner);
  const specialties = (practitioner.specialties || []).map((item) => item.specialty?.name || item.name).filter(Boolean);
  const qualifications = practitioner.qualifications?.length
    ? practitioner.qualifications
    : practitioner.qualificationSummary ? [practitioner.qualificationSummary] : [];
  const about = practitioner.about || practitioner.shortBio;
  const price = formatSessionPrice(practitioner.sessionPrice, practitioner.currency);
  const experience = practitioner.experienceYears;
  const links = LINKS
    .map(([field, label]) => ({ label, href: safeExternalUrl(practitioner[field]) }))
    .filter((link) => link.href);
  const rating = Number(practitioner.rating) || null;
  const accepting = practitioner.acceptingNewClients !== false;

  return (
    <main className="marketplace-page mk-profile-page">
      <button type="button" className="mk-page-back-button" onClick={() => navigate(-1)}>
        <span aria-hidden="true">←</span>
        Back
      </button>

      {preview && (
        <div className="mk-error-banner" role="status">
          <strong>Preview.</strong> {describePractitionerStatus(data)}
        </div>
      )}

      <div className="mk-profile-shell">
        <section className="mk-profile-content">
          <div className="mk-profile-head">
            <div className="mk-profile-avatar">{image ? <img src={image} alt={name} /> : name[0]}</div>
            <div>
              <h1>{name}</h1>
              <p>{practitioner.professionalTitle || practitioner.practitionerType}</p>
              {rating && <div className="mk-rating"><span className="mk-stars">★</span><span className="mk-rating-value">{rating.toFixed(1)}</span></div>}
            </div>
          </div>
          <ProfileSection title="About"><p>{about || "Not added"}</p></ProfileSection>
          <ProfileSection title="Session details">
            <div className="mk-session-detail-panel">
              {practitioner.sessionType && <div><span>Session type</span><strong>{practitioner.sessionType}</strong></div>}
              <div><span>Duration</span><strong>{practitioner.sessionDurationMinutes ? `${practitioner.sessionDurationMinutes} minutes` : "Not added"}</strong></div>
              <div><span>Session fee</span><strong>{price ? `${price} / session` : "Not added"}</strong></div>
            </div>
          </ProfileSection>
          {specialties.length > 0 && (
            <ProfileSection title="Specialities"><div className="mk-specialty-row">{specialties.map((item, index) => <span className={`mk-tag mk-tag-${(index % 3) + 1}`} key={item}>{item}</span>)}</div></ProfileSection>
          )}
          {qualifications.length > 0 && (
            <ProfileSection title="Qualifications"><div className="mk-bullet-row">{qualifications.map((item, index) => <span key={item.id || index}>–&nbsp; {formatQualification(item)}</span>)}</div></ProfileSection>
          )}
          {experience !== null && experience !== undefined && (
            <ProfileSection title="Professional experience"><div className="mk-bullet-row"><span>–&nbsp; {experience} years of professional experience</span></div></ProfileSection>
          )}
          <ProfileSection title="Languages"><div className="mk-bullet-row"><span>–&nbsp; {(practitioner.languages || []).join(", ") || "Not added"}</span></div></ProfileSection>
          <ProfileSection title="Location"><div className="mk-bullet-row"><span>–&nbsp; {practitioner.location || "Not added"}</span></div></ProfileSection>
          {links.length > 0 && (
            <ProfileSection title="Online"><div className="mk-bullet-row">{links.map((link) => <a key={link.label} href={link.href} target="_blank" rel="noopener noreferrer">{link.label}</a>)}</div></ProfileSection>
          )}
        </section>

        <aside className="mk-enquire-card">
          {preview ? (
            <>
              <h3>This is how seafarers see you.</h3>
              <p>Private details such as your contact information and documents are never shown.</p>
              <button type="button" className="mk-primary-button mk-full-button" onClick={() => navigate("/app/profile")}>Back to my profile</button>
            </>
          ) : (
            <>
              <h3>Enquire with {name}.</h3>
              <p>{accepting ? "Tell us what you need support with and when you’re available for a session." : "This practitioner is not accepting new clients at the moment."}</p>
              <button type="button" className="mk-primary-button mk-full-button" disabled={!accepting} onClick={() => navigate(`/marketplace/practitioners/${slug}/enquire`)}>Send Enquiry</button>
              <small>Sending an enquiry does not confirm a booking.</small>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}

function ProfileSection({ title, children }) {
  return <section className="mk-profile-section"><h2>{title}</h2>{children}</section>;
}
