import { useEffect, useState } from "react";
import { X } from "lucide-react";
import SessionChat from "../marketplace/SessionChat";
import "../../styles/bookings.css";

export default function CallChat({ appointmentId, open, onClose, signal, onSent, otherName }) {
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);

  useEffect(() => {
    if (!open) return undefined;
    const escape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  }, [open, onClose]);

  return (
    <aside className="vc-chat" id="vc-chat" aria-label="Meeting chat" hidden={!open}>
      <button type="button" className="bk-icon-button vc-chat-close" aria-label="Hide chat" title="Hide chat" onClick={onClose}><X size={18} aria-hidden="true" /></button>
      {opened && (
        <SessionChat
          inquiryId={appointmentId}
          otherName={otherName}
          closed={false}
          paused={!open}
          signal={signal}
          onSent={onSent}
          title="Meeting chat"
          note="Messages are saved to this booking, encrypted, and remain visible to both of you after the call."
        />
      )}
    </aside>
  );
}
