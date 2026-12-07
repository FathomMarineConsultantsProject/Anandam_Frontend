import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Coins, Copy, Home, Mail, Send, Trash2, UserMinus, Users } from "lucide-react";
import {
  cancelFamilyInvite,
  createFamily,
  deleteFamily,
  getMyFamily,
  inviteToFamily,
  removeFamilyMember,
  renameFamily,
  sendFamilyTokens,
  setMemberPermissions,
} from "../api/familyApi";
import { Avatar, Loading, Notice, PageHead } from "../components/booking/ui";
import { getPractitionerImage } from "../utils/avatar";
import { formatDateTime } from "../utils/bookingFormat";
import { emailProblem } from "../utils/validation";
import "../styles/marketplace.css";
import "../styles/bookings.css";
import "../styles/family.css";

const PUBLIC_ORIGIN = "https://anandam-frontend-nine.vercel.app";
const fullLink = (path) => `${window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1" ? window.location.origin : PUBLIC_ORIGIN}${path}`;

function CopyButton({ text, label = "Copy link" }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      window.setTimeout(() => setDone(false), 2000);
    } catch {
      window.prompt("Copy this link", text);
    }
  };
  return (
    <button type="button" className="bk-button bk-secondary" onClick={copy}>
      {done ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
      {done ? "Copied" : label}
    </button>
  );
}

function CreateFamily({ onCreated }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await createFamily(name.trim());
      await onCreated();
    } catch (failure) {
      setError(failure.message || "We couldn't create your family.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="bk-card fam-start">
      <div className="fam-start-art" aria-hidden="true"><Users size={34} strokeWidth={1.5} /></div>
      <div className="bk-stack">
        <h2>Start your family on Anandüm</h2>
        <p className="bk-muted">
          Your family is your own small circle: the people at home who plan stays and gifts with you and stay close while you are at sea.
          Only people you invite can join.
        </p>
        <form className="bk-form fam-start-form" onSubmit={submit}>
          <label>
            <span>Family name</span>
            <input value={name} maxLength={60} required minLength={2} placeholder="The Kumar family" onChange={(event) => setName(event.target.value)} />
          </label>
          <button type="submit" className="bk-button" disabled={busy || name.trim().length < 2}>{busy ? "Creating…" : "Create my family"}</button>
        </form>
        {error && <p className="bk-error" role="alert">{error}</p>}
        <p className="bk-muted fam-note">
          Want someone to simply join Anandüm, without joining your family? Use <Link to="/marketplace?tab=invite">Invite</Link> instead.
        </p>
      </div>
    </section>
  );
}

function InviteForm({ relations, onInvited }) {
  const [relation, setRelation] = useState("Partner");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  async function submit(event) {
    event.preventDefault();
    const problem = email.trim() ? emailProblem(email) : "";
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const created = await inviteToFamily({ relation, email: email.trim() || undefined });
      setResult({ ...created, email: email.trim() });
      setEmail("");
      await onInvited();
    } catch (failure) {
      setError(failure.message || "We couldn't create that invitation.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fam-invite">
      <h3>Add someone to your family</h3>
      <p className="bk-muted">
        They get a private link. Add their email and we send it for you, or leave it blank and share the link yourself. Links work for 14 days and once only.
      </p>
      <form className="bk-form" onSubmit={submit} noValidate>
        <label>
          <span>They are my</span>
          <select value={relation} onChange={(event) => setRelation(event.target.value)}>
            {relations.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
        <label className="fam-grow">
          <span>Email (optional)</span>
          <input type="email" value={email} autoComplete="off" placeholder="name@example.com" onChange={(event) => { setEmail(event.target.value); setError(""); }} />
        </label>
        <button type="submit" className="bk-button" disabled={busy}><Send size={16} aria-hidden="true" />{busy ? "Creating…" : "Create invitation"}</button>
      </form>
      {error && <p className="bk-error" role="alert">{error}</p>}
      {result && (
        <div className="bk-callout bk-stack fam-result" role="status">
          <p><strong>Invitation ready.</strong> {result.emailed ? `We emailed ${result.email}. ` : result.email ? "We couldn't send the email, so share the link yourself. " : ""}Share this link with them:</p>
          <code className="fam-link">{fullLink(result.joinPath)}</code>
          <CopyButton text={fullLink(result.joinPath)} />
        </div>
      )}
    </div>
  );
}


function SendTokens({ family, onSent }) {
  const others = family.members.filter((member) => !member.isYou);
  const [to, setTo] = useState(others[0]?.userId || "");
  const [tokens, setTokens] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  if (!others.length) {
    return <p className="bk-muted">Once someone joins your family you can send them tokens here.</p>;
  }

  async function submit(event) {
    event.preventDefault();
    const amount = Number(tokens);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError("Enter how many tokens to send.");
      return;
    }
    const recipient = others.find((member) => member.userId === to);
    if (!window.confirm(`Send ${amount} token${amount === 1 ? "" : "s"} to ${recipient?.name}? This can't be undone.`)) return;
    setBusy(true);
    setError("");
    setDone("");
    try {
      await sendFamilyTokens({ toUserId: to, tokens: amount, note: note.trim() || undefined });
      setDone(`Sent ${amount} token${amount === 1 ? "" : "s"} to ${recipient?.name}.`);
      setTokens("");
      setNote("");
      window.dispatchEvent(new Event("anandam:tokens-updated"));
      await onSent();
    } catch (failure) {
      setError(failure.message || "We couldn't send those tokens.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="bk-form" onSubmit={submit} noValidate>
      <label>
        <span>Send to</span>
        <select value={to} onChange={(event) => setTo(event.target.value)}>
          {others.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
        </select>
      </label>
      <label>
        <span>Tokens (up to {family.maxTransfer})</span>
        <input inputMode="decimal" value={tokens} placeholder="e.g. 10" onChange={(event) => { setTokens(event.target.value); setError(""); }} />
      </label>
      <label className="bk-wide">
        <span>Note (optional)</span>
        <input value={note} maxLength={140} placeholder="For the weekend stay" onChange={(event) => setNote(event.target.value)} />
      </label>
      <div className="bk-actions bk-wide">
        <button type="submit" className="bk-button" disabled={busy}><ArrowRight size={16} aria-hidden="true" />{busy ? "Sending…" : "Send tokens"}</button>
      </div>
      {error && <p className="bk-error bk-wide" role="alert">{error}</p>}
      {done && <p className="bk-success bk-wide" role="status">{done}</p>}
    </form>
  );
}

function Toggle({ checked, disabled, label, onChange }) {
  return (
    <label className="fam-toggle">
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}

export default function FamilyPage() {
  const [state, setState] = useState({ status: "loading", family: null, relations: [] });
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [rename, setRename] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await getMyFamily();
      setState({ status: "ready", family: data.family, relations: data.relations || [] });
    } catch (failure) {
      setState((current) => ({ ...current, status: "error" }));
      setError(failure.message || "We couldn't load your family.");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function act(run, message) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await run();
      if (message) setNotice(message);
      await load();
    } catch (failure) {
      setError(failure.message || "That didn't work. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (state.status === "loading") return <div className="bk-page"><Loading label="Loading your family…" /></div>;
  const family = state.family;

  return (
    <div className="bk-page fam-page">
      <PageHead title={family ? family.name : "My family"} back={<Link className="bk-back" to="/dashboard"><Home size={16} aria-hidden="true" />Home</Link>}>
        <p className="bk-muted">The people closest to you, in one place on Anandüm.</p>
      </PageHead>

      {notice && <Notice tone="success">{notice}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}

      {!family ? (
        <CreateFamily onCreated={load} />
      ) : (
        <div className="fam-grid">
          <section className="bk-card">
            <div className="bk-card-head">
              <div>
                <h2>Family members</h2>
                <p>{family.members.length} of {family.maxMembers} places used</p>
              </div>
            </div>
            <ul className="fam-members">
              {family.members.map((member) => (
                <li key={member.userId}>
                  <Avatar name={member.name} src={getPractitionerImage({ user: { avatarMode: member.avatarMode, avatarId: member.avatarId } })} />
                  <div className="fam-member-copy">
                    <strong>{member.name}{member.isYou ? " (you)" : ""}</strong>
                    <span className="bk-muted">{member.role === "OWNER" ? "Created the family" : member.relation} · joined {formatDateTime(member.joinedAt)}</span>
                  </div>
                  {family.isOwner && member.role !== "OWNER" && (
                    <div className="fam-member-actions">
                      <Toggle checked={member.canSendTokens} disabled={busy} label="Can send tokens" onChange={(value) => act(() => setMemberPermissions(member.userId, { canSendTokens: value }))} />
                      <Toggle checked={member.canInvite} disabled={busy} label="Can invite" onChange={(value) => act(() => setMemberPermissions(member.userId, { canInvite: value }))} />
                      <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm(`Remove ${member.name} from the family?`) && act(() => removeFamilyMember(member.userId), `${member.name} was removed.`)}>
                        <UserMinus size={15} aria-hidden="true" />Remove
                      </button>
                    </div>
                  )}
                  {!family.isOwner && member.isYou && (member.canSendTokens || member.canInvite) && (
                    <span className="bk-muted fam-perms">{[member.canSendTokens && "Can send tokens", member.canInvite && "Can invite"].filter(Boolean).join(" · ")}</span>
                  )}
                  {!family.isOwner && member.isYou && (
                    <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm("Leave this family?") && act(() => removeFamilyMember(member.userId), "You left the family.")}>
                      Leave
                    </button>
                  )}
                </li>
              ))}
            </ul>

            {family.invites.length > 0 && (
              <div className="bk-section">
                <h3>Open invitations</h3>
                <ul className="fam-members">
                  {family.invites.map((invite) => (
                    <li key={invite.id}>
                      <span className="fam-invite-icon" aria-hidden="true"><Mail size={18} /></span>
                      <div className="fam-member-copy">
                        <strong>{invite.email || "Anyone with the link"}</strong>
                        <span className="bk-muted">As {invite.relation.toLowerCase()} · expires {formatDateTime(invite.expiresAt)}</span>
                      </div>
                      <CopyButton text={fullLink(invite.joinPath)} />
                      <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => act(() => cancelFamilyInvite(invite.id), "Invitation cancelled.")}>Cancel</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <aside>
            {family.you.canInvite ? (
              <section className="bk-card">
                <InviteForm relations={state.relations.filter((item) => item !== "Self")} onInvited={load} />
              </section>
            ) : (
              <section className="bk-card">
                <h3>You are part of this family</h3>
                <p className="bk-muted">The person who created the family can give you permission to invite people or send tokens.</p>
              </section>
            )}

            <section className="bk-card">
              <div className="bk-card-head">
                <div>
                  <h3>Family tokens</h3>
                  <p>Your balance: <strong>{family.you.balance} tokens</strong></p>
                </div>
                <Coins size={22} aria-hidden="true" />
              </div>
              {family.you.canSendTokens ? (
                <SendTokens family={family} onSent={load} />
              ) : (
                <p className="bk-muted">You can't send tokens to family members yet. The person who created the family can allow it.</p>
              )}
              {family.transfers.length > 0 && (
                <div className="bk-section">
                  <h3>Recent transfers</h3>
                  <ul className="fam-members fam-transfers">
                    {family.transfers.map((item) => (
                      <li key={item.id}>
                        <div className="fam-member-copy">
                          <strong>{item.fromYou ? "You" : item.from} sent {item.tokens} token{item.tokens === 1 ? "" : "s"} to {item.toYou ? "you" : item.to}</strong>
                          <span className="bk-muted">{formatDateTime(item.createdAt)}{item.note ? ` · ${item.note}` : ""}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            <section className="bk-card">
              <h3>Invite someone to Anandüm instead</h3>
              <p className="bk-muted">A platform invitation brings a friend, crewmate or practitioner to Anandüm. It does not add them to your family.</p>
              <Link className="bk-button bk-secondary" to="/marketplace?tab=invite">Open Invite</Link>
            </section>

            {family.isOwner && (
              <section className="bk-card">
                <h3>Family settings</h3>
                {rename === null ? (
                  <div className="bk-actions">
                    <button type="button" className="bk-button bk-secondary" onClick={() => setRename(family.name)}>Rename family</button>
                    <button type="button" className="bk-button bk-danger" disabled={busy} onClick={() => window.confirm("Delete this family? Everyone is removed from it. Their Anandüm accounts are not affected.") && act(() => deleteFamily(), "Your family was deleted.")}>
                      <Trash2 size={15} aria-hidden="true" />Delete family
                    </button>
                  </div>
                ) : (
                  <form className="bk-form" onSubmit={(event) => { event.preventDefault(); act(() => renameFamily(rename.trim()), "Family renamed.").then(() => setRename(null)); }}>
                    <label className="bk-wide"><span>Family name</span><input value={rename} minLength={2} maxLength={60} required onChange={(event) => setRename(event.target.value)} /></label>
                    <div className="bk-actions bk-wide">
                      <button type="submit" className="bk-button" disabled={busy || rename.trim().length < 2}>Save</button>
                      <button type="button" className="bk-button bk-secondary" onClick={() => setRename(null)}>Cancel</button>
                    </div>
                  </form>
                )}
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
