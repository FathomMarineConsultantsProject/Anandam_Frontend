import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getNotifications, markAllNotificationsRead, markNotificationRead } from "../../api/platformApi";
import { formatDateTime, notificationPath } from "../../utils/bookingFormat";
import "../../styles/bookings.css";

const POLL_MS = 30000;

export default function NotificationBell({ icon }) {
  const navigate = useNavigate();
  const location = useLocation();
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(() => getNotifications()
    .then((data) => {
      setItems(data?.notifications || []);
      setUnread(data?.unreadCount || 0);
      setError("");
    })
    .catch((err) => setError(err?.message || "Unable to load notifications.")), []);

  useEffect(() => {
    load();
    const timer = window.setInterval(() => {
      if (!document.hidden) load();
    }, POLL_MS);
    return () => window.clearInterval(timer);
  }, [load, location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => {
      if (event.type === "keydown" ? event.key === "Escape" : !wrapRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  async function openItem(item) {
    setOpen(false);
    if (!item.isRead) {
      await markNotificationRead(item.id).catch(() => {});
      load();
    }
    const path = notificationPath(item);
    if (path) navigate(path);
  }

  async function readAll() {
    await markAllNotificationsRead().catch(() => {});
    load();
  }

  return (
    <div className="nb-wrap" ref={wrapRef}>
      <button
        type="button"
        className="anandam-app-header__notification"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => {
          if (!open) load();
          setOpen((current) => !current);
        }}
      >
        <img src={icon} alt="" aria-hidden="true" className="anandam-app-header__notification-icon" />
        {unread > 0 && <span className="nb-badge" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>

      {open && (
        <div className="nb-panel" role="dialog" aria-label="Notifications">
          <div className="nb-head">
            <strong>Notifications</strong>
            {unread > 0 && <button type="button" onClick={readAll}>Mark all read</button>}
          </div>
          {error && <p className="nb-empty">{error}</p>}
          {!error && items.length === 0 && <p className="nb-empty">You have no notifications yet.</p>}
          <ul>
            {items.map((item) => (
              <li key={item.id}>
                <button type="button" className={item.isRead ? "" : "is-unread"} onClick={() => openItem(item)}>
                  <span className="nb-title">{item.title}</span>
                  <span>{item.message}</span>
                  <small>{formatDateTime(item.createdAt)}</small>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="nb-all" onClick={() => { setOpen(false); navigate("/app/inquiries"); }}>
            View all inquiries
          </button>
        </div>
      )}
    </div>
  );
}
