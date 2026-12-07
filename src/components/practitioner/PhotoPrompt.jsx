import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";

import PhotoUpload from "./PhotoUpload";
import { photoPromptDue, snoozePhotoPrompt } from "../../utils/photoPrompt";
import { getProfile } from "../../api/profileApi";
import { getStoredUser } from "../../utils/storage";
import "../../styles/profile-photo.css";

export default function PhotoPrompt() {
  const { pathname } = useLocation();
  const user = getStoredUser();
  const userId = user?.role === "PRACTITIONER" ? user.id : null;
  const due = userId && photoPromptDue(userId, pathname);
  const [missing, setMissing] = useState(null);
  const [dismissed, setDismissed] = useState(null);

  useEffect(() => {
    if (!due) return undefined;
    let active = true;
    const apply = (profile) => { if (active) setMissing(profile?.hasPhoto === false ? userId : null); };
    const updated = (event) => { if (event.detail?.hasPhoto) apply(event.detail); };
    getProfile().then(apply, () => {});
    window.addEventListener("anandam:profile-updated", updated);
    return () => { active = false; window.removeEventListener("anandam:profile-updated", updated); };
  }, [due, userId]);

  if (!due || missing !== userId || dismissed === userId) return null;

  return (
    <aside className="photo-prompt" aria-labelledby="photo-prompt-title">
      <div>
        <h2 id="photo-prompt-title">Add a photo of yourself</h2>
        <p>People like to recognise who they are contacting. JPG, PNG or WEBP, up to 2 MB.</p>
      </div>
      <PhotoUpload />
      <button type="button" className="photo-prompt__dismiss" onClick={() => { snoozePhotoPrompt(userId); setDismissed(userId); }}>
        <X size={15} aria-hidden="true" />Not now
      </button>
    </aside>
  );
}
