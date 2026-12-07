import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Users } from "lucide-react";
import { joinFamily, previewFamilyInvite } from "../api/familyApi";
import { getStoredAuthUser } from "../api/authApi";
import { Loading, Notice } from "../components/booking/ui";
import "../styles/bookings.css";
import "../styles/family.css";

export default function FamilyJoinPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const signedIn = Boolean(getStoredAuthUser());
  const [preview, setPreview] = useState({ status: "loading" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    previewFamilyInvite(token).then(
      (data) => { if (live) setPreview({ status: "ready", ...data }); },
      (failure) => { if (live) setPreview({ status: "gone", message: failure.message }); },
    );
    return () => { live = false; };
  }, [token]);

  async function join() {
    setBusy(true);
    setError("");
    try {
      await joinFamily(token);
      navigate("/family", { replace: true, state: { joined: true } });
    } catch (failure) {
      setError(failure.message || "We couldn't add you to this family.");
    } finally {
      setBusy(false);
    }
  }

  const next = encodeURIComponent(`/family/join/${token}`);

  return (
    <main className="fam-join">
      <section className="bk-card bk-page fam-join-card">
        {preview.status === "loading" && <Loading label="Opening your invitation…" />}
        {preview.status === "gone" && (
          <div className="bk-stack">
            <h1>This invitation isn't available</h1>
            <p className="bk-muted">It may have expired, been used, or been cancelled. Ask the person who invited you for a new link.</p>
            <Link className="bk-button" to="/">Go to Anandüm</Link>
          </div>
        )}
        {preview.status === "ready" && (
          <div className="bk-stack">
            <span className="fam-start-art" aria-hidden="true"><Users size={30} strokeWidth={1.5} /></span>
            <h1>Join {preview.familyName}</h1>
            <p><strong>{preview.inviterName}</strong> invited you to their family on Anandüm{preview.relation ? ` as their ${preview.relation.toLowerCase()}` : ""}.</p>
            <p className="bk-muted">Joining adds you to their family only. You keep your own account, sessions and tokens.</p>
            {error && <Notice tone="error">{error}</Notice>}
            {signedIn ? (
              <button type="button" className="bk-button" disabled={busy} onClick={join}>{busy ? "Joining…" : "Join this family"}</button>
            ) : (
              <div className="bk-actions">
                <Link className="bk-button" to={`/signup?next=${next}`}>Create an Anandüm account</Link>
                <Link className="bk-button bk-secondary" to={`/login?next=${next}`}>I already have an account</Link>
              </div>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
