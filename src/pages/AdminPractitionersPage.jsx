import { useEffect, useState } from "react";

import { getUserFriendlyError } from "../api/client";
import {
  getPractitionerForReview,
  getReviewDocumentUrl,
  listPractitionersForReview,
  moderatePractitioner,
} from "../api/adminPractitionerApi";
import { getPractitionerImage } from "../utils/avatar";
import {
  formatQualification,
  formatSessionPrice,
  safeExternalUrl,
} from "../utils/practitionerDisplay";

import "../styles/marketplace.css";
import "../styles/practitioner-marketplace.css";
import "../styles/admin-practitioners.css";

const TABS = [
  ["PENDING_REVIEW", "Pending"],
  ["APPROVED", "Approved"],
  ["REJECTED", "Rejected"],
  ["SUSPENDED", "Suspended"],
  ["DRAFT", "Draft"],
  ["ALL", "All"],
];

const message = (err, fallback) => err?.data?.message || getUserFriendlyError(err, fallback);

export default function AdminPractitionersPage() {
  const [status, setStatus] = useState("PENDING_REVIEW");
  const [searchText, setSearchText] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [list, setList] = useState({ key: null, items: [], totalPages: 0, error: "" });
  const [selectedId, setSelectedId] = useState(null);

  const key = JSON.stringify({ status, search, page, version });
  const loading = list.key !== key;

  useEffect(() => {
    let active = true;
    listPractitionersForReview(JSON.parse(key))
      .then((data) => {
        if (!active) return;
        setList({ key, items: data.practitioners || [], totalPages: data.pagination?.totalPages || 0, error: "" });
      })
      .catch((err) => {
        if (active) setList({ key, items: [], totalPages: 0, error: message(err, "Unable to load practitioners.") });
      });
    return () => { active = false; };
  }, [key]);

  const changeStatus = (value) => {
    setStatus(value);
    setPage(1);
    setSelectedId(null);
  };

  const submitSearch = (event) => {
    event.preventDefault();
    setSearch(searchText.trim());
    setPage(1);
    setVersion((value) => value + 1);
  };

  return (
    <main className="marketplace-page adm-page">
      <header>
        <h1>Practitioner reviews</h1>
        <p>Check each profile and its documents before it appears in the marketplace.</p>
      </header>

      <div className="pr-tabs" role="tablist">
        {TABS.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={status === value} className={status === value ? "active" : ""} onClick={() => changeStatus(value)}>
            {label}
          </button>
        ))}
      </div>

      <form className="adm-search" onSubmit={submitSearch}>
        <input type="search" value={searchText} onChange={(event) => setSearchText(event.target.value)} placeholder="Search name, email or title" aria-label="Search practitioners" />
        <button type="submit" className="mk-primary-button">Search</button>
      </form>

      <div className="adm-layout">
        <section className="adm-list" aria-label="Practitioners">
          {loading ? (
            <div className="adm-card">Loading…</div>
          ) : list.error ? (
            <div className="mk-error-banner" role="alert">
              {list.error}{" "}
              <button type="button" className="adm-link" onClick={() => setVersion((value) => value + 1)}>Retry</button>
            </div>
          ) : !list.items.length ? (
            <div className="adm-card">No practitioners in this list.</div>
          ) : (
            list.items.map((item) => (
              <button key={item.id} type="button" className={`adm-card adm-item ${selectedId === item.id ? "is-selected" : ""}`} onClick={() => setSelectedId(item.id)}>
                <strong>{item.user?.fullName || "Practitioner"}</strong>
                <span>{item.user?.email}</span>
                <span>{[item.professionalTitle || item.practitionerType, item.location].filter(Boolean).join(" · ") || "Details not added"}</span>
                <span>{item.approvalStatus}{item.approvalStatus === "APPROVED" ? (item.isVisible ? " · published" : " · hidden") : ""}</span>
              </button>
            ))
          )}
          {list.totalPages > 1 && (
            <div className="adm-pager">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {list.totalPages}</span>
              <button type="button" disabled={page >= list.totalPages || loading} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </section>

        {selectedId ? (
          <ReviewPanel key={selectedId} id={selectedId} onChanged={() => setVersion((value) => value + 1)} />
        ) : (
          <section className="adm-card">Select a practitioner to review.</section>
        )}
      </div>
    </main>
  );
}

function ReviewPanel({ id, onChanged }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [reason, setReason] = useState("");
  const [publish, setPublish] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    getPractitionerForReview(id)
      .then((data) => active && setProfile(data.practitioner))
      .catch((err) => active && setError(message(err, "Unable to load this practitioner.")));
    return () => { active = false; };
  }, [id, attempt]);

  if (!profile) {
    return (
      <section className="adm-card">
        {error ? (
          <>
            <p className="mk-form-error">{error}</p>
            <button type="button" className="adm-link" onClick={() => { setError(""); setAttempt(attempt + 1); }}>Retry</button>
          </>
        ) : "Loading…"}
      </section>
    );
  }

  const act = async (action, confirmText) => {
    if (action === "REJECT" && !reason.trim()) {
      setError("A rejection reason is required.");
      return;
    }
    if (confirmText && !window.confirm(confirmText)) return;

    setSaving(true);
    setError("");
    try {
      const data = await moderatePractitioner(id, {
        action,
        expectedUpdatedAt: profile.updatedAt,
        ...(["REJECT", "SUSPEND"].includes(action) ? { reason: reason.trim() } : {}),
        ...(action === "APPROVE" ? { publish } : {}),
      });
      setProfile(data.practitioner);
      setReason("");
      onChanged();
    } catch (err) {
      setError(message(err, "Unable to update this practitioner."));
      if (err?.status === 409) {
        setAttempt((value) => value + 1);
        onChanged();
      }
    } finally {
      setSaving(false);
    }
  };

  const openDocument = async (documentId) => {
    setError("");
    const tab = window.open("", "_blank");
    if (tab) tab.opener = null;
    try {
      const { url } = await getReviewDocumentUrl(id, documentId);
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      setError(message(err, "Unable to open this document."));
    }
  };

  const name = profile.user?.fullName || "Practitioner";
  const image = getPractitionerImage(profile);
  const state = profile.approvalStatus;
  const links = [profile.websiteUrl, profile.instagramUrl, profile.facebookUrl, profile.youtubeUrl].filter(Boolean);

  const fields = [
    ["Email", profile.user?.email],
    ["Phone", profile.user?.contactNumber],
    ["Type", profile.practitionerType],
    ["Title", profile.professionalTitle],
    ["Summary", profile.shortBio],
    ["About", profile.about],
    ["Location", profile.location],
    ["Languages", profile.languages?.join(", ")],
    ["Experience", profile.experienceYears != null ? `${profile.experienceYears} years` : null],
    ["Specialties", profile.specialties?.map((item) => item.specialty?.name).join(", ")],
    ["Qualifications", profile.qualifications?.map(formatQualification).join("\n") || profile.qualificationSummary],
    ["Session", [formatSessionPrice(profile.sessionPrice, profile.currency), profile.sessionDurationMinutes && `${profile.sessionDurationMinutes} minutes`].filter(Boolean).join(" · ")],
    ["New clients", profile.acceptingNewClients ? "Accepting" : "Not accepting"],
    ["Submitted", profile.submittedAt && new Date(profile.submittedAt).toLocaleString()],
    ["Last review", profile.reviewedAt && new Date(profile.reviewedAt).toLocaleString()],
    ["Review note", profile.rejectionReason],
  ];

  return (
    <section className="adm-card adm-detail" aria-label={`Review ${name}`}>
      <div className="adm-head">
        <div className="adm-avatar">{image ? <img src={image} alt={name} /> : name[0]}</div>
        <div>
          <h2>{name}</h2>
          <p>{state}{state === "APPROVED" ? (profile.isVisible ? " · published" : " · hidden") : ""}</p>
        </div>
      </div>

      <dl>
        {fields.map(([label, value]) => (
          <div key={label}><dt>{label}</dt><dd>{value || "Not added"}</dd></div>
        ))}
        <div>
          <dt>Links</dt>
          <dd>
            {links.length ? links.map((link) => {
              const href = safeExternalUrl(link);
              return <div key={link}>{href ? <a href={href} target="_blank" rel="noopener noreferrer">{link}</a> : link}</div>;
            }) : "Not added"}
          </dd>
        </div>
        <div>
          <dt>Documents</dt>
          <dd>
            {profile.documents?.length ? profile.documents.map((document) => (
              <div key={document.id}>
                <button type="button" className="adm-link" onClick={() => openDocument(document.id)}>{document.fileName}</button>
              </div>
            )) : "None uploaded"}
          </dd>
        </div>
      </dl>

      {error && <p className="mk-form-error" role="alert">{error}</p>}

      {(state === "PENDING_REVIEW" || (state === "APPROVED")) && (
        <label className="adm-reason">
          {state === "PENDING_REVIEW" ? "Reason (required to reject)" : "Reason for suspension (optional)"}
          <textarea value={reason} maxLength={1000} onChange={(event) => setReason(event.target.value)} />
          <small>The practitioner can see this.</small>
        </label>
      )}

      <div className="adm-actions">
        {state === "PENDING_REVIEW" && (
          <>
            <label><input type="checkbox" checked={publish} onChange={(event) => setPublish(event.target.checked)} /> Publish immediately</label>
            <button type="button" className="mk-primary-button" disabled={saving || !profile.onboardingCompleted} onClick={() => act("APPROVE")}>Approve</button>
            <button type="button" className="adm-secondary" disabled={saving} onClick={() => act("REJECT", `Reject ${name}?`)}>Reject</button>
          </>
        )}
        {state === "APPROVED" && (
          <>
            <button type="button" className="mk-primary-button" disabled={saving} onClick={() => act(profile.isVisible ? "UNPUBLISH" : "PUBLISH")}>{profile.isVisible ? "Unpublish" : "Publish"}</button>
            <button type="button" className="adm-secondary" disabled={saving} onClick={() => act("SUSPEND", `Suspend ${name}?`)}>Suspend</button>
          </>
        )}
        {state === "SUSPENDED" && profile.approvedAt && (
          <button type="button" className="mk-primary-button" disabled={saving} onClick={() => act("REINSTATE")}>Reinstate (stays unpublished)</button>
        )}
      </div>
    </section>
  );
}
