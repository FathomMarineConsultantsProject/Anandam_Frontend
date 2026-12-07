import { useEffect, useState } from "react";
import { ExternalLink, Mail, Phone } from "lucide-react";

import { getResortContact } from "../../api/resortMarketplaceApi";
import { enquiryMailto } from "../../utils/stays";

export default function AvailabilityRequest({ slug, listing, price, website, complete, details, children }) {
  const [attempt, setAttempt] = useState(0);
  const key = `${slug}|${attempt}`;
  const [result, setResult] = useState({ key: "", status: "loading", contact: null });
  const { status, contact } = result.key === key ? result : { status: "loading", contact: null };

  useEffect(() => {
    let active = true;
    getResortContact(slug).then(
      (data) => { if (active) setResult({ key, status: "ready", contact: data?.contact || null }); },
      () => { if (active) setResult({ key, status: "error", contact: null }); }
    );
    return () => { active = false; };
  }, [key, slug]);

  return (
    <aside className="stay-request" id="stay-request" aria-labelledby="stay-request-title">
      <p className="stay-request__price">{price.prefix && `${price.prefix} `}<strong>{price.amount}</strong>{price.unit && ` per ${price.unit}`}</p>
      <h2 id="stay-request-title">Ask about availability</h2>
      {children}

      {status === "loading" && <p className="stay-request__note" role="status">Loading host contact…</p>}
      {status === "error" && (
        <p className="stay-request__note" role="alert">Host contact didn’t load. <button type="button" className="stay-text-button" onClick={() => setAttempt((value) => value + 1)}>Try again</button></p>
      )}
      {contact?.enquiryEmail && (
        complete
          ? <a className="stay-button" href={enquiryMailto({ email: contact.enquiryEmail, listing, details })}><Mail size={16} aria-hidden="true" />Email availability request</a>
          : <button type="button" className="stay-button" disabled>Choose dates to continue</button>
      )}
      {contact?.phoneNumber && <a className="stay-button is-quiet" href={`tel:${contact.phoneNumber.replace(/[^+\d]/g, "")}`}><Phone size={16} aria-hidden="true" />Call {contact.phoneNumber}</a>}
      {website && <a className="stay-text-button" href={website} target="_blank" rel="noopener noreferrer">Visit host website <ExternalLink size={13} aria-hidden="true" /></a>}
      {status === "ready" && !contact?.enquiryEmail && !contact?.phoneNumber && !website && <p className="stay-request__note">This host hasn’t shared contact details yet.</p>}

      <p className="stay-request__note">
        {contact?.enquiryEmail ? `The email button opens your email app with a message to ${contact.enquiryEmail}. ` : ""}
        Nothing is booked or charged on Anandum. The host confirms availability and the final price.
      </p>
    </aside>
  );
}
