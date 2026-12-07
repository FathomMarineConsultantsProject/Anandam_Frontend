import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import AppLayout from "../components/layout/AppLayout";
import { getUserFriendlyError } from "../api/client";
import {
  getPractitionerDocumentDownloadUrl,
  getPractitionerOnboarding,
} from "../api/practitionerOnboardingApi";
import { getPractitionerImage } from "../utils/avatar";
import {
  describePractitionerStatus,
  formatQualification,
  safeExternalUrl,
} from "../utils/practitionerDisplay";

import "../styles/marketplace.css";
import "../styles/practitioner-profile-own.css";
import PhotoUpload from "../components/practitioner/PhotoUpload";

const EMPTY = "Not added";

const LINKS = [
  ["websiteUrl", "Website"],
  ["instagramUrl", "Instagram"],
  ["facebookUrl", "Facebook"],
  ["youtubeUrl", "YouTube"],
];

export default function PractitionerOwnProfilePage() {
  return (
    <AppLayout>
      <OwnProfile />
    </AppLayout>
  );
}

function OwnProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [documentError, setDocumentError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;

    getPractitionerOnboarding()
      .then((data) => {
        if (active) setProfile(data?.practitioner || null);
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyError(err, "Unable to load your practitioner profile."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }, []);

  const openDocument = async (documentId) => {
    setDocumentError("");
    // Opened before the request so the browser does not block the tab.
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;

    try {
      const { url } = await getPractitionerDocumentDownloadUrl(documentId);
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      setDocumentError(getUserFriendlyError(err, "Unable to open this document."));
    }
  };

  if (loading) return <div className="mk-loading">Loading your profile…</div>;

  if (error || !profile) {
    return (
      <div className="mk-loading">
        <p>{error || "Practitioner profile not found."}</p>
        <button type="button" className="mk-primary-button" onClick={retry}>Retry</button>
      </div>
    );
  }

  const name = profile.user?.fullName || "Practitioner";
  const image = getPractitionerImage(profile);
  const specialties = (profile.specialties || []).map((item) => item.specialty?.name).filter(Boolean);
  const qualifications = profile.qualifications?.length
    ? profile.qualifications
    : profile.qualificationSummary
      ? [profile.qualificationSummary]
      : [];
  const documents = profile.documents || [];
  const hasExperience = profile.experienceYears !== null && profile.experienceYears !== undefined;

  return (
    <main className="marketplace-page ppo-page">
      {!profile.onboardingCompleted && (
        <div className="ppo-banner">
          <span>Your practitioner profile is incomplete.</span>
          <button type="button" className="mk-primary-button" onClick={() => navigate("/practitioner/onboarding")}>
            Continue onboarding
          </button>
        </div>
      )}

      <section className="ppo-card ppo-head">
        <div className="ppo-avatar">
          {image ? <img src={image} alt={name} /> : name[0]?.toUpperCase()}
        </div>
        <div className="ppo-identity">
          <h1>{name}</h1>
          <p>{[profile.professionalTitle, profile.practitionerType].filter(Boolean).join(" · ") || EMPTY}</p>
          <p className="ppo-status" role="status">{describePractitionerStatus(profile)}</p>
          <PhotoUpload label={profile.profileImageUrl ? "Change photo" : "Upload photo"} onUploaded={setProfile} />
        </div>
        <div className="ppo-actions">
          <button type="button" className="mk-primary-button" onClick={() => navigate("/practitioner/onboarding")}>
            Edit profile
          </button>
          <button type="button" className="ppo-secondary" onClick={() => navigate("/practitioner/profile/preview")}>
            Preview public profile
          </button>
        </div>
      </section>

      <section className="ppo-card">
        <Row label="About">{profile.about || EMPTY}</Row>
        <Row label="Location">{profile.location || EMPTY}</Row>
        <Row label="Languages">{profile.languages?.join(", ") || EMPTY}</Row>
        <Row label="Experience">{hasExperience ? `${profile.experienceYears} years` : EMPTY}</Row>
        <Row label="Specialties">{specialties.join(", ") || EMPTY}</Row>
        <Row label="Qualifications">
          {qualifications.length ? (
            <ul>
              {qualifications.map((item, index) => (
                <li key={item.id || index}>{formatQualification(item)}</li>
              ))}
            </ul>
          ) : EMPTY}
        </Row>
        {LINKS.map(([field, label]) => {
          const href = safeExternalUrl(profile[field]);
          return (
            <Row label={label} key={field}>
              {href
                ? <a href={href} target="_blank" rel="noopener noreferrer">{profile[field]}</a>
                : profile[field] || EMPTY}
            </Row>
          );
        })}
      </section>

      <section className="ppo-card">
        <h2>Private details</h2>
        <p className="ppo-note">Only you and our reviewers can see these.</p>
        <Row label="Email">{profile.user?.email || EMPTY}</Row>
        <Row label="Phone">{profile.user?.contactNumber || EMPTY}</Row>
        <Row label="Documents">
          {documents.length ? (
            <ul>
              {documents.map((document) => (
                <li key={document.id}>
                  <button type="button" className="ppo-link" onClick={() => openDocument(document.id)}>
                    {document.fileName}
                  </button>
                </li>
              ))}
            </ul>
          ) : EMPTY}
          {documentError && <p className="mk-form-error">{documentError}</p>}
        </Row>
      </section>
    </main>
  );
}

function Row({ label, children }) {
  return (
    <div className="ppo-row">
      <span>{label}</span>
      <div>{children}</div>
    </div>
  );
}
