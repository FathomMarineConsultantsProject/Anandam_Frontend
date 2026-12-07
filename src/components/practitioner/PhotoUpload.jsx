import { useRef, useState } from "react";
import { Camera, LoaderCircle } from "lucide-react";

import { PRACTITIONER_PROFILE_IMAGE_MAX_BYTES, uploadPractitionerFile } from "../../api/practitionerOnboardingApi";
import { PHOTO_TYPES, photoProblem, refreshStoredProfile } from "../../utils/profilePhoto";
import { getUserFriendlyError } from "../../api/client";
import "../../styles/profile-photo.css";

export default function PhotoUpload({ label = "Upload photo", onUploaded }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const upload = async (file) => {
    if (!file) return;
    const problem = photoProblem(file, PRACTITIONER_PROFILE_IMAGE_MAX_BYTES);
    setError(problem);
    if (problem) return;
    try {
      setBusy(true);
      const data = await uploadPractitionerFile({ file, kind: "PROFILE_IMAGE" });
      onUploaded?.(data.practitioner);
      await refreshStoredProfile().catch(() => {});
    } catch (err) {
      setError(getUserFriendlyError(err, "The photo didn’t upload. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="photo-upload">
      <button type="button" className="photo-upload__button" disabled={busy} onClick={() => input.current.click()}>
        {busy ? <LoaderCircle size={16} className="photo-upload__spin" aria-hidden="true" /> : <Camera size={16} aria-hidden="true" />}
        {busy ? "Uploading…" : label}
      </button>
      <input
        ref={input}
        hidden
        type="file"
        accept={PHOTO_TYPES.join(",")}
        onChange={(event) => { upload(event.target.files?.[0]); event.target.value = ""; }}
      />
      {error && <span className="photo-upload__error" role="alert">{error}</span>}
    </span>
  );
}
