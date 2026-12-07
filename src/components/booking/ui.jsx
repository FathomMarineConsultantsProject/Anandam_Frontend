import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { initials, statusTone } from "../../utils/bookingFormat";
import "../../styles/bookings.css";

export function PageHead({ title, children, tools, back }) {
  return (
    <header className="bk-head">
      {back}
      <div className="bk-head-row">
        <div className="bk-head-copy">
          <h1>{title}</h1>
          {children}
        </div>
        {tools}
      </div>
    </header>
  );
}

export function BackLink({ to, onClick, children }) {
  const content = <><ArrowLeft size={16} aria-hidden="true" />{children}</>;
  return to
    ? <Link className="bk-back" to={to}>{content}</Link>
    : <button type="button" className="bk-back" onClick={onClick}>{content}</button>;
}

const NOTICE_ICONS = { success: CheckCircle2, error: AlertCircle, info: Info, warn: AlertCircle };

export function Notice({ tone = "info", children, role }) {
  const Icon = NOTICE_ICONS[tone];
  const extra = tone === "error" ? " bk-error" : tone === "success" ? " bk-success" : tone === "warn" ? " bk-warn" : "";
  return (
    <div className={`bk-state${extra}`} role={role || (tone === "error" ? "alert" : "status")}>
      <Icon size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="bk-empty">
      {Icon && <span className="bk-empty-icon"><Icon size={22} aria-hidden="true" /></span>}
      <p className="bk-empty-title">{title}</p>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function Loading({ label, rows = 3 }) {
  return (
    <div className="bk-skeleton" role="status">
      <span className="bk-visually-hidden">{label}</span>
      {Array.from({ length: rows }, (_, index) => <span key={index} aria-hidden="true" />)}
    </div>
  );
}

export function When({ value }) {
  if (!value) return "—";
  const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
  const time = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZoneName: "short" }).format(new Date(value));
  return <span className="bk-stamp">{date}<small>{time}</small></span>;
}

export function Avatar({ name, src, size = "md" }) {
  return <span className={`bk-avatar bk-avatar-${size}`} aria-hidden="true">{src ? <img src={src} alt="" /> : initials(name)}</span>;
}

export function Status({ value, children }) {
  return <span className="bk-status" data-tone={statusTone(value)}>{children}</span>;
}
