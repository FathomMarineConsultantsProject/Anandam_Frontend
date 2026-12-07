import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { grantTokens } from "../../api/platformApi";
import { Avatar, Notice } from "../booking/ui";
import { formatBoth, formatTokens } from "../../utils/bookingFormat";

const QUICK = [1, 10, 50, 100, 365];

export default function TokenGrant({ user, onClose, onDone }) {
  const dialog = useRef(null);
  const [requestId] = useState(() => crypto.randomUUID());
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const name = user.fullName || "Unnamed";
  const balance = Number(user.tokenWallet?.balance || 0);
  const valid = /^\d+(\.\d{1,2})?$/.test(amount.trim()) && Number(amount) > 0 && Number(amount) <= 100000;

  useEffect(() => {
    const node = dialog.current;
    if (!node.open) node.showModal();
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (!valid) return setError("Enter between 0.01 and 1,00,000 tokens, with at most 2 decimals.");
    if (reason.trim().length < 3) return setError("Add a short reason for the audit log.");
    try {
      setBusy(true);
      setError("");
      const result = await grantTokens(user.id, { amount: amount.trim(), reason: reason.trim(), requestId });
      onDone(`Added ${formatTokens(amount)} to ${name}. New balance: ${formatTokens(result.balance)}.`);
    } catch (err) {
      setError(err?.message || "The tokens were not added.");
      setBusy(false);
    }
    return undefined;
  }

  return (
    <dialog ref={dialog} className="ad-dialog" aria-labelledby="ad-grant-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <form onSubmit={submit} noValidate>
        <header>
          <h2 id="ad-grant-title">Add tokens</h2>
          <button type="button" className="bk-icon-button" aria-label="Close" disabled={busy} onClick={onClose}><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="ad-who">
          <Avatar name={name} />
          <div><strong>{name}</strong><span>{user.email}</span></div>
        </div>
        <label className="bk-field">
          <span>Tokens to add</span>
          <input className="bk-input ad-amount" type="text" inputMode="decimal" autoComplete="off" autoFocus value={amount} placeholder="0" onChange={(event) => { setAmount(event.target.value); setError(""); }} />
        </label>
        <div className="ad-quick" role="group" aria-label="Common amounts">
          {QUICK.map((value) => <button type="button" key={value} aria-pressed={Number(amount) === value} onClick={() => { setAmount(String(value)); setError(""); }}>{value}</button>)}
        </div>
        <label className="bk-field">
          <span>Reason (recorded in the audit log)</span>
          <input className="bk-input" type="text" maxLength={500} value={reason} onChange={(event) => { setReason(event.target.value); setError(""); }} />
        </label>
        <dl className="bk-lines">
          <div><dt>Current balance</dt><dd>{formatBoth(balance)}</dd></div>
          <div className="is-total"><dt>Balance after</dt><dd>{formatBoth(valid ? balance + Number(amount) : balance)}</dd></div>
        </dl>
        {error && <Notice tone="error">{error}</Notice>}
        <footer>
          <button type="button" className="bk-button bk-secondary" disabled={busy} onClick={onClose}>Cancel</button>
          <button type="submit" className="bk-button" disabled={busy || !valid}>{busy ? "Adding…" : valid ? `Add ${formatTokens(amount)}` : "Add tokens"}</button>
        </footer>
      </form>
    </dialog>
  );
}
