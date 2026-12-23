import { useState } from "react";
import { Gift } from "lucide-react";
import SendGift from "./SendGift";
import "../../styles/gifting.css";

export default function HeaderGiftButton({ onGiftSent, open, onOpenChange }) {
  const [localOpen, setLocalOpen] = useState(false);
  const isOpen = open ?? localOpen;
  function changeOpen(value) {
    setLocalOpen(value);
    onOpenChange?.(value);
  }
  return (
    <div className="gf-header-entry">
      <strong>Gift tokens</strong>
      <p>Share your tokens with family members or crewmates.</p>
      <button type="button" className="gf-outline" onClick={() => changeOpen(true)}>
        <Gift size={15} /> Gift tokens
      </button>
      {isOpen && (
        <SendGift onClose={() => changeOpen(false)} onDone={onGiftSent} />
      )}
    </div>
  );
}
