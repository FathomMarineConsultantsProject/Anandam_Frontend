import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import { useLocation } from "react-router-dom";
import { X } from "lucide-react";

import {
  claimMoodPrompt,
  dismissMoodPrompt,
  submitMoodCheck,
} from "../../api/moodApi";

import { getStoredAuthUser } from "../../api/authApi";
import { useAuth } from "../../context/AuthContext";
import { GenderChoice, useGender } from "./GenderPrompt";
import { getStoredToken } from "../../utils/storage";

import { getMoodOptions } from "../../data/fullMoodData";

import {
  moodPromptKey,
  promptAllowedOn,
  rememberNextPrompt,
  waitingUntil,
} from "../../utils/moodPrompt";

import {
  releaseReminder,
  tryAcquireReminder,
  WORK_REST_PROMPT_EVENT,
} from "../../utils/reminderCoordinator";

import "../../styles/mood-prompt.css";
import "../../styles/gender-prompt.css";

const OWNER = "mood-prompt";
const SETTLE_MS = 1200;
const CHECK_MS = 4000;
const RETRY_AFTER_ERROR_MS = 5 * 60 * 1000;
const THANKS_MS = 1400;

const GENDER_DISMISS_KEY =
  "anandam:gender-prompt-dismissed";

function userIsBusy() {
  if (document.hidden) return true;

  const focused = document.activeElement;

  if (
    focused?.matches?.(
      "input, textarea, select, [contenteditable='true']"
    )
  ) {
    return true;
  }

  return [
    ...document.querySelectorAll(
      "[role='dialog'], [role='alertdialog'], [aria-modal='true'], dialog[open]"
    ),
  ].some(
    (element) => element.getClientRects().length > 0
  );
}

function PromptDialog({ userId, onClose }) {
  const dialogRef = useRef(null);
  const closeTimer = useRef(0);

  const [selected, setSelected] = useState(null);
  const [status, setStatus] = useState("idle");

  const {
    loaded: genderLoaded,
    gender,
  } = useGender();

  const [genderSkipped, setGenderSkipped] = useState(
    () =>
      sessionStorage.getItem(GENDER_DISMISS_KEY) === "1"
  );

  const askGender =
    genderLoaded &&
    gender === null &&
    !genderSkipped;

  // Select illustrations using backend gender.
  const moods = getMoodOptions(gender);

  function skipGender() {
    sessionStorage.setItem(GENDER_DISMISS_KEY, "1");
    setGenderSkipped(true);
  }

  useEffect(() => {
    const dialog = dialogRef.current;

    if (dialog && !dialog.open) {
      dialog.showModal();
    }

    return () =>
      window.clearTimeout(closeTimer.current);
  }, []);

  const skip = useCallback(() => {
    rememberNextPrompt(userId);

    dismissMoodPrompt().catch(() => {});

    onClose();

    window.dispatchEvent(
      new Event(WORK_REST_PROMPT_EVENT)
    );
  }, [onClose, userId]);

  function handleClose() {
    if (status === "saving") return;

    if (askGender) {
      skipGender();
    }

    skip();
  }

  async function save() {
    if (!selected || status === "saving") return;

    setStatus("saving");

    try {
      await submitMoodCheck(selected);

      window.dispatchEvent(
        new Event("anandam:mood-saved")
      );

      rememberNextPrompt(userId);

      setStatus("saved");

      closeTimer.current = window.setTimeout(() => {
        onClose();

        window.dispatchEvent(
          new Event(WORK_REST_PROMPT_EVENT)
        );
      }, THANKS_MS);
    } catch {
      setStatus("failed");
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="mood-prompt"
      aria-labelledby="mood-prompt-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <button
        type="button"
        className="mood-prompt__close"
        onClick={handleClose}
        disabled={status === "saving"}
        aria-label="Close mood check-in"
      >
        <X size={18} aria-hidden="true" />
      </button>

      {!genderLoaded ? (
        <p
          id="mood-prompt-title"
          className="mood-prompt__hint"
          role="status"
        >
          Loading your check-in...
        </p>
      ) : askGender ? (
        <GenderChoice
          headingId="mood-prompt-title"
          onSaved={() => setGenderSkipped(true)}
          onSkip={skipGender}
        />
      ) : status === "saved" ? (
        <p
          id="mood-prompt-title"
          className="mood-prompt__thanks"
          role="status"
        >
          Thank you. Your check-in is saved.
        </p>
      ) : (
        <>
          <h2 id="mood-prompt-title">
            How are you feeling?
          </h2>

          <p className="mood-prompt__hint">
            A quick check-in. Skip it if now isn’t
            a good time.
          </p>

          <div
            className="mood-prompt__options"
            role="group"
            aria-label="Mood"
          >
            {moods.map((mood) => (
              <button
                key={mood.value}
                type="button"
                className="mood-prompt__option"
                aria-pressed={selected === mood.value}
                disabled={status === "saving"}
                onClick={() => setSelected(mood.value)}
              >
                <img src={mood.image} alt="" />

                <span>{mood.label}</span>
              </button>
            ))}
          </div>

          {status === "failed" && (
            <p
              className="mood-prompt__error"
              role="alert"
            >
              That didn’t save. Try again,
              or skip for now.
            </p>
          )}

          <div className="mood-prompt__actions">
            <button
              type="button"
              className="mood-prompt__skip"
              onClick={skip}
              disabled={status === "saving"}
            >
              Not now
            </button>

            <button
              type="button"
              className="mood-prompt__save"
              onClick={save}
              disabled={
                !selected || status === "saving"
              }
            >
              {status === "saving"
                ? "Saving…"
                : "Save check-in"}
            </button>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function MoodPrompt() {
  const { authenticated } = useAuth();
  const { pathname } = useLocation();

  const userId = authenticated
    ? getStoredAuthUser()?.id
    : null;

  const [openFor, setOpenFor] = useState(null);

  const retryAt = useRef(0);
  const checking = useRef(false);

  const allowed =
    Boolean(userId) && promptAllowedOn(pathname);

  const open =
    openFor !== null &&
    openFor === userId &&
    allowed;

  const close = useCallback(() => {
    releaseReminder(OWNER);
    setOpenFor(null);
  }, []);

  useEffect(() => {
    if (!allowed || open) return undefined;

    async function check() {
      if (
        checking.current ||
        Date.now() < retryAt.current ||
        !getStoredToken()
      ) {
        return;
      }

      if (
        waitingUntil(
          localStorage.getItem(moodPromptKey(userId))
        )
      ) {
        return;
      }

      if (
        userIsBusy() ||
        !tryAcquireReminder(OWNER)
      ) {
        return;
      }

      checking.current = true;

      try {
        const result = await claimMoodPrompt();

        rememberNextPrompt(
          userId,
          result?.nextEligibleAt
        );

        if (result?.show) {
          setOpenFor(userId);
          return;
        }

        releaseReminder(OWNER);
      } catch {
        retryAt.current =
          Date.now() + RETRY_AFTER_ERROR_MS;

        releaseReminder(OWNER);
      } finally {
        checking.current = false;
      }
    }

    const first = window.setTimeout(
      check,
      SETTLE_MS
    );

    const timer = window.setInterval(
      check,
      CHECK_MS
    );

    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [allowed, open, userId]);

  useEffect(() => {
    if (!open) return undefined;

    function handleSettled(event) {
      if (event.key === moodPromptKey(userId)) {
        close();
      }
    }

    window.addEventListener(
      "storage",
      handleSettled
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleSettled
      );

      releaseReminder(OWNER);
    };
  }, [close, open, userId]);

  return open ? (
    <PromptDialog
      key={userId}
      userId={userId}
      onClose={close}
    />
  ) : null;
}