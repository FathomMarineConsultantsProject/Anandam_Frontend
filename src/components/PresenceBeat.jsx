import { useEffect } from "react";
import { sendPresence } from "../api/platformApi";
import { getStoredToken, getStoredUser } from "../utils/storage";

const BEAT_MS = 30000;
const SILENT_ROLES = ["USER", "RESORT_OWNER"];

export default function PresenceBeat() {
  useEffect(() => {
    const beat = () => {
      const role = getStoredUser()?.role;
      if (getStoredToken() && role && !SILENT_ROLES.includes(role)) sendPresence().catch(() => {});
    };
    beat();
    const timer = window.setInterval(beat, BEAT_MS);
    document.addEventListener("visibilitychange", beat);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", beat);
    };
  }, []);
  return null;
}
