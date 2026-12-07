import {
  useState,
} from "react";

import {
  useLocalParticipant,
} from "@livekit/components-react";

import {
  MessageSquare,
  MonitorOff,
  MonitorUp,
} from "lucide-react";


import micOnIcon from "../../assets/videocall/mic-on.png";
import micOffIcon from "../../assets/videocall/mic-off.png";

import cameraOnIcon from "../../assets/videocall/camera-on.png";
import cameraOffIcon from "../../assets/videocall/camera-off.png";

import settingsIcon from "../../assets/videocall/settings.png";
import endCallIcon from "../../assets/videocall/end-call.png";


export default function CallControls({
  onEndSession,
  ending =
    false,
  chatOpen = false,
  unread = 0,
  onToggleChat,
}) {
  const {
    localParticipant,
    isMicrophoneEnabled,
    isCameraEnabled,
    isScreenShareEnabled,
  } =
    useLocalParticipant();

  const [shareBusy, setShareBusy] =
    useState(false);

  const [shareError, setShareError] =
    useState("");

  const canShare =
    Boolean(navigator.mediaDevices?.getDisplayMedia);


  async function toggleShare() {
    if (shareBusy) {
      return;
    }
    if (!canShare) {
      setShareError("Screen sharing is not supported by this browser or device. You can still see a screen shared with you.");
      return;
    }
    try {
      setShareBusy(true);
      setShareError("");
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch (error) {
      setShareError(
        error?.name === "NotAllowedError"
          ? "Screen sharing was cancelled or blocked. Allow it in your browser or system settings and try again."
          : "Screen sharing could not be started. Please try again."
      );
    } finally {
      setShareBusy(false);
    }
  }


  const [
    busy,
    setBusy,
  ] =
    useState(false);


  async function toggleMic() {
    if (
      busy
    ) {
      return;
    }


    try {
      setBusy(
        true
      );


      await localParticipant
        .setMicrophoneEnabled(
          !isMicrophoneEnabled
        );

    } finally {
      setBusy(
        false
      );
    }
  }


  async function toggleCamera() {
    if (
      busy
    ) {
      return;
    }


    try {
      setBusy(
        true
      );


      await localParticipant
        .setCameraEnabled(
          !isCameraEnabled
        );

    } finally {
      setBusy(
        false
      );
    }
  }


  return (
    <div
      className="vc-controls"
    >

      <button
        type="button"

        className="vc-control-button"

        onClick={
          toggleMic
        }

        disabled={
          busy
        }

        aria-label={
          isMicrophoneEnabled
            ? "Mute microphone"
            : "Unmute microphone"
        }
      >
        <img
          className="vc-control-image"

          src={
            isMicrophoneEnabled
              ? micOnIcon
              : micOffIcon
          }

          alt=""
        />
      </button>


      <button
        type="button"

        className="vc-control-button"

        onClick={
          toggleCamera
        }

        disabled={
          busy
        }

        aria-label={
          isCameraEnabled
            ? "Turn camera off"
            : "Turn camera on"
        }
      >
        <img
          className="vc-control-image"

          src={
            isCameraEnabled
              ? cameraOnIcon
              : cameraOffIcon
          }

          alt=""
        />
      </button>


      <button
        type="button"
        className={`vc-control-button vc-icon-button${isScreenShareEnabled ? " is-on" : ""}${canShare ? "" : " is-unsupported"}`}
        onClick={toggleShare}
        disabled={shareBusy}
        aria-pressed={isScreenShareEnabled}
        aria-label={isScreenShareEnabled ? "Stop sharing screen" : "Share screen"}
        title={isScreenShareEnabled ? "Stop sharing screen" : canShare ? "Share screen" : "Screen sharing is not supported here"}
      >
        {isScreenShareEnabled ? <MonitorOff size={22} aria-hidden="true" /> : <MonitorUp size={22} aria-hidden="true" />}
      </button>


      <button
        type="button"
        className={`vc-control-button vc-icon-button${chatOpen ? " is-on" : ""}`}
        onClick={onToggleChat}
        aria-expanded={chatOpen}
        aria-controls="vc-chat"
        aria-label={`${chatOpen ? "Hide chat" : "Show chat"}${unread ? `, ${unread} unread` : ""}`}
        title={chatOpen ? "Hide chat" : "Show chat"}
      >
        <MessageSquare size={22} aria-hidden="true" />
        {unread > 0 && <span className="vc-unread" aria-hidden="true">{unread > 9 ? "9+" : unread}</span>}
      </button>


      {shareError && (
        <p className="vc-share-error" role="alert">
          {shareError}
          <button type="button" onClick={() => setShareError("")} aria-label="Dismiss">×</button>
        </p>
      )}


      <button
        type="button"

        className="vc-control-button"

        aria-label="Call settings"
      >
        <img
          className="vc-control-image"

          src={
            settingsIcon
          }

          alt=""
        />
      </button>


      <button
        type="button"

        className="vc-control-button"

        onClick={
          onEndSession
        }

        disabled={
          ending
        }

        aria-label="End session"
      >
        <img
          className="vc-control-image"

          src={
            endCallIcon
          }

          alt=""
        />
      </button>

    </div>
  );
}