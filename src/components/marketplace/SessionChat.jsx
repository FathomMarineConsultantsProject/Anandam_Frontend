import { useCallback, useEffect, useRef, useState } from "react";
import { getMessages, sendMessage } from "../../api/platformApi";
import { formatDateTime } from "../../utils/bookingFormat";

const POLL_MS = 5000;

export default function SessionChat({ inquiryId, otherName, closed, paused = false, signal = 0, onSent, title, note }) {
  const [messages, setMessages] = useState(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [online, setOnline] = useState(null);
  const logRef = useRef(null);
  const count = messages?.length || 0;

  const load = useCallback(() => getMessages(inquiryId)
    .then((data) => {
      setMessages(data.messages);
      setOnline(data.therapistOnline);
      setError("");
    })
    .catch((err) => setError(err?.message || "Unable to load messages.")), [inquiryId]);

  useEffect(() => {
    if (paused) return undefined;
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, paused, signal]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [count, paused]);

  async function submit(event) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    try {
      setSending(true);
      await sendMessage(inquiryId, body);
      setDraft("");
      onSent?.();
      await load();
    } catch (err) {
      setError(err?.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="bk-card" id="messages">
      <h2>{title || `Messages with ${otherName}`}</h2>
      {typeof online === "boolean" && (
        <p className={`bk-presence${online ? " is-online" : ""}`} role="status">{title ? `${otherName} is ${online ? "online" : "offline"}` : online ? "Online" : "Offline"}</p>
      )}
      <p className="bk-muted">{note || "Messages are encrypted when sent and stored."}</p>
      <div className="bk-chat" ref={logRef} role="log" aria-live="polite">
        {messages === null && !error && <p className="bk-muted">Loading messages…</p>}
        {messages?.length === 0 && <p className="bk-muted">No messages yet.</p>}
        {messages?.map((item) => (
          <div key={item.id} className={`bk-bubble${item.mine ? " is-mine" : ""}`}>
            <p>{item.body}</p>
            <small>{item.mine ? "You" : otherName} · {formatDateTime(item.createdAt)}{item.mine && item.readAt ? " · Read" : ""}</small>
          </div>
        ))}
      </div>
      {error && <p className="bk-error" role="alert">{error}</p>}
      {closed ? (
        <p className="bk-muted">This inquiry is closed, so new messages cannot be sent.</p>
      ) : (
        <form className="bk-compose" onSubmit={submit}>
          <textarea
            aria-label="Message"
            rows={2}
            maxLength={4000}
            value={draft}
            placeholder="Type a message"
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) submit(event);
            }}
          />
          <button type="submit" className="bk-button" disabled={sending || !draft.trim()}>{sending ? "Sending…" : "Send"}</button>
        </form>
      )}
    </section>
  );
}
