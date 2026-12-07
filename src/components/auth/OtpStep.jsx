import { useEffect, useRef, useState } from "react";

import { getUserFriendlyError } from "../../api/client";
import "../../styles/otp-step.css";

const RESTART_CODES = ["CODE_EXPIRED", "TOO_MANY_ATTEMPTS"];

export default function OtpStep({ heading, intro, challenge, submitLabel, onVerify, onResend, onBack, backLabel = "Use a different email" }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(Number(challenge.resendAfterSeconds) || 60);
  const [restart, setRestart] = useState(false);
  const [notice, setNotice] = useState("");
  const input = useRef(null);

  useEffect(() => { input.current?.focus(); }, []);

  useEffect(() => {
    if (wait <= 0) return undefined;
    const timer = window.setTimeout(() => setWait((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [wait]);

  function explain(failure, fallback) {
    const data = failure?.data || {};
    const base = getUserFriendlyError(failure, fallback);
    if (RESTART_CODES.includes(data.code)) setRestart(true);
    if (typeof data.attemptsRemaining === "number") return `${base} ${data.attemptsRemaining} ${data.attemptsRemaining === 1 ? "attempt" : "attempts"} left.`;
    return base;
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!/^\d{6}$/.test(code)) {
      setError("Enter the 6-digit code from your email.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await onVerify(code);
    } catch (failure) {
      setError(explain(failure, "We couldn't verify that code. Please try again."));
      setCode("");
      input.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (busy || wait > 0) return;
    setBusy(true);
    setError("");
    try {
      const next = await onResend();
      setWait(Number(next?.resendAfterSeconds) || 60);
      setCode("");
      setNotice("We've sent a new code.");
      input.current?.focus();
    } catch (failure) {
      const seconds = Number(failure?.data?.retryAfterSeconds);
      if (seconds > 0) setWait(seconds);
      setError(explain(failure, "We couldn't send a new code. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="otp-step" onSubmit={submit} noValidate>
      <h1 className="otp-step__title">{heading}</h1>
      <p className="otp-step__intro">{intro} We sent a 6-digit code to <strong>{challenge.email}</strong>. It expires in {Math.round((challenge.expiresInSeconds || 600) / 60)} minutes.</p>

      <label className="otp-step__label" htmlFor="otp-code">Verification code</label>
      <input
        id="otp-code"
        ref={input}
        className={`otp-step__input${error ? " has-error" : ""}`}
        value={code}
        onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        placeholder="000000"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? "otp-error" : undefined}
        disabled={busy || restart}
      />

      {error && <p id="otp-error" className="otp-step__error" role="alert">{error}</p>}
      {notice && !error && <p className="otp-step__notice" role="status">{notice}</p>}

      {!restart && <button type="submit" className="otp-step__submit" disabled={busy}>{busy ? "Checking…" : submitLabel}</button>}

      <div className="otp-step__links">
        {!restart && (
          <button type="button" className="otp-step__link" onClick={resend} disabled={busy || wait > 0}>
            {wait > 0 ? `Resend code in ${wait}s` : "Resend code"}
          </button>
        )}
        <button type="button" className={restart ? "otp-step__submit" : "otp-step__link"} onClick={onBack}>{restart ? "Start again" : backLabel}</button>
      </div>
    </form>
  );
}
