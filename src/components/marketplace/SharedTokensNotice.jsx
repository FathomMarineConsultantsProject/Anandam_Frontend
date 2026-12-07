import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Coins, X } from "lucide-react";
import { getReceivedTokens } from "../../api/familyApi";
import { getStoredAuthUser } from "../../api/authApi";
import "../../styles/shared-tokens.css";

const storageKey = (userId) => `anandam_shared_tokens_seen:${userId}`;

function readSeen(userId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(userId)) || "[]");
  } catch {
    return [];
  }
}

function ago(value) {
  const minutes = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

export default function SharedTokensNotice() {
  const userId = getStoredAuthUser()?.id;
  const [items, setItems] = useState([]);

  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    getReceivedTokens()
      .then((data) => {
        if (!active) return;
        const seen = readSeen(userId);
        setItems((data?.received || []).filter((item) => !seen.includes(item.id)));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [userId]);

  function dismiss(id) {
    setItems((current) => current.filter((item) => item.id !== id));
    try {
      localStorage.setItem(storageKey(userId), JSON.stringify([...readSeen(userId), id].slice(-50)));
    } catch {
      return;
    }
  }

  if (!items.length) return null;

  return (
    <div className="shared-tokens" role="status">
      {items.map((item) => (
        <div className="shared-tokens__item" key={item.id}>
          <Coins size={20} aria-hidden="true" />
          <p>
            <strong>{item.from}</strong> shared <strong>{item.tokens} token{item.tokens === 1 ? "" : "s"}</strong> with you
            <span> · {ago(item.createdAt)}{item.note ? ` · ${item.note}` : ""}</span>
          </p>
          <Link to="/family">View</Link>
          <button type="button" onClick={() => dismiss(item.id)} aria-label={`Dismiss message from ${item.from}`}>
            <X size={16} aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
