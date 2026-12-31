import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { getGender, saveGender } from "../../api/profileApi";

import "../../styles/gender-prompt.css";

const DISMISS_KEY = "anandam:gender-prompt-dismissed";
export const GENDER_SAVED_EVENT = "anandam:gender-saved";

const CHOICES = [
  { value: "FEMALE", label: "Female" },
  { value: "MALE", label: "Male" },
];

export function useGender() {
  const [state, setState] = useState({
    loaded: false,
    gender: null,
  });

  useEffect(() => {
    let active = true;
    let revision = 0;

    function normalizeGender(value) {
      const normalized = String(value || "")
        .trim()
        .toUpperCase();

      return normalized === "MALE" ||
        normalized === "FEMALE"
        ? normalized
        : null;
    }

    async function loadGender() {
      const requestRevision = ++revision;

      try {
        const data = await getGender();

        if (
          active &&
          requestRevision === revision
        ) {
          setState({
            loaded: true,
            gender: normalizeGender(data?.gender),
          });
        }
      } catch {
        if (
          active &&
          requestRevision === revision
        ) {
          setState({
            loaded: true,
            gender: undefined,
          });
        }
      }
    }

    function handleSaved(event) {
      revision++;

      setState({
        loaded: true,
        gender: normalizeGender(
          event.detail?.gender
        ),
      });
    }

    function handleProfileUpdated(event) {
      if (
        event.detail &&
        Object.prototype.hasOwnProperty.call(
          event.detail,
          "gender"
        )
      ) {
        handleSaved(event);
      } else {
        loadGender();
      }
    }

    window.addEventListener(
      GENDER_SAVED_EVENT,
      handleSaved
    );

    window.addEventListener(
      "anandam:profile-updated",
      handleProfileUpdated
    );

    loadGender();

    return () => {
      active = false;

      window.removeEventListener(
        GENDER_SAVED_EVENT,
        handleSaved
      );

      window.removeEventListener(
        "anandam:profile-updated",
        handleProfileUpdated
      );
    };
  }, []);

  return state;
}

export function GenderChoice({ onSaved, onSkip, headingId }) {
  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("idle");

  async function save() {
    if (!selected || status === "saving") return;
    setStatus("saving");

    try {
      const data = await saveGender(selected);
      window.dispatchEvent(
        new CustomEvent(GENDER_SAVED_EVENT, { detail: data })
      );
      onSaved?.(data?.gender || selected);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <>
      <h2 id={headingId}>Add your gender</h2>
      <p className="gender-prompt__hint">
        You haven’t added your gender yet. We use it to show the check-in
        illustrations that suit you. You can change it any time in Settings.
      </p>

      <div className="gender-prompt__options" role="group" aria-label="Gender">
        {CHOICES.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className="gender-prompt__option"
            aria-pressed={selected === choice.value}
            onClick={() => setSelected(choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>

      {status === "failed" && (
        <p className="gender-prompt__error" role="alert">
          That didn’t save. Try again, or skip for now.
        </p>
      )}

      <div className="gender-prompt__actions">
        <button
          type="button"
          className="gender-prompt__skip"
          onClick={onSkip}
          disabled={status === "saving"}
        >
          Not now
        </button>
        <button
          type="button"
          className="gender-prompt__save"
          onClick={save}
          disabled={!selected || status === "saving"}
        >
          {status === "saving" ? "Saving…" : "Save"}
        </button>
      </div>
    </>
  );
}

export default function GenderPrompt() {
  const { loaded, gender } = useGender();
  const dialogRef = useRef(null);
  const [dismissed, setDismissed] = useState(
    () => sessionStorage.getItem(DISMISS_KEY) === "1"
  );

  const open = loaded && gender === null && !dismissed;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && dialog && !dialog.open) dialog.showModal();
  }, [open]);

  const dismiss = useCallback(() => {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }, []);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="gender-prompt"
      aria-labelledby="gender-prompt-title"
      onCancel={(event) => {
        event.preventDefault();
        dismiss();
      }}
    >
      <button
        type="button"
        className="gender-prompt__close"
        onClick={dismiss}
        aria-label="Close"
      >
        <X size={18} aria-hidden="true" />
      </button>

      <GenderChoice
        headingId="gender-prompt-title"
        onSaved={() => setDismissed(true)}
        onSkip={dismiss}
      />
    </dialog>
  );
}
