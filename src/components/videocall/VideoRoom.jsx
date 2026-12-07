import {
  useCallback,
  useState,
} from "react";

import {
  RoomAudioRenderer,
  VideoTrack,
  useParticipants,
  useTracks,
} from "@livekit/components-react";

import {
  Track,
} from "livekit-client";

import ParticipantTile from "./ParticipantTile";
import CallControls from "./CallControls";
import CallChat from "./CallChat";
import { useCallChat } from "./useCallChat";


function formatSessionDate(
  value
) {
  if (!value) {
    return "";
  }


  return new Intl.DateTimeFormat(
    "en-GB",
    {
      day:
        "numeric",

      month:
        "long",

      year:
        "numeric",
    }
  ).format(
    new Date(
      value
    )
  );
}


export default function VideoRoom({
  appointmentId,
  appointment,
  ending,
  onEndSession,
}) {
  const participants =
    useParticipants();


  const cameraTracks =
    useTracks(
      [
        Track.Source.Camera,
      ],
      {
        onlySubscribed:
          false,
      }
    );


  const screenTracks =
    useTracks(
      [
        Track.Source.ScreenShare,
      ],
      {
        onlySubscribed:
          false,
      }
    ).filter(
      (trackRef) =>
        trackRef.publication?.track &&
        !trackRef.publication.isMuted
    );


  const screenTrack =
    screenTracks.find(
      (trackRef) =>
        !trackRef.participant.isLocal
    ) || screenTracks[0];


  const [chatOpen, setChatOpen] =
    useState(false);

  const chat =
    useCallChat(appointmentId, chatOpen);

  const closeChat =
    useCallback(() => setChatOpen(false), []);


  const localParticipant =
    participants.find(
      (
        participant
      ) =>
        participant.isLocal
    );


  const remoteParticipant =
    participants.find(
      (
        participant
      ) =>
        !participant.isLocal
    );


  function getCameraTrack(
    participant
  ) {
    if (
      !participant
    ) {
      return undefined;
    }


    return cameraTracks.find(
      (
        trackRef
      ) =>
        trackRef
          .participant
          .identity ===
        participant
          .identity
    );
  }


  const localTrack =
    getCameraTrack(
      localParticipant
    );


  const remoteTrack =
    getCameraTrack(
      remoteParticipant
    );


  const remoteName =
    appointment
      ?.practitioner
      ?.user
      ?.fullName ||
    appointment
      ?.user
      ?.fullName ||
    "Participant";


  const sessionTitle =
    appointment
      ?.enquiry
      ?.supportTopic
      ? `${appointment.enquiry.supportTopic.replace(/\s*session\s*$/i, "")} session`
      : "Wellbeing session";


  return (
    <main
      className={`vc-room-page${chatOpen ? " has-chat" : ""}`}
    >

      <RoomAudioRenderer />


      <header
        className="vc-room-heading"
      >

        <h1>
          {sessionTitle}
        </h1>


        <p>
          {formatSessionDate(
            appointment
              ?.scheduledStart
          )}
        </p>

      </header>


      <div
        className="vc-room-stage-wrap"
      >

        <section
          className="vc-stage"
        >

          {screenTrack ? (

            <div className="vc-participant-tile vc-main-tile vc-screen-tile">
              <VideoTrack trackRef={screenTrack} />
              <span className="vc-participant-name" role="status">
                {screenTrack.participant.isLocal
                  ? "You are sharing your screen"
                  : `${screenTrack.participant.name || remoteName} is sharing their screen`}
              </span>
            </div>

          ) : remoteParticipant ? (

            <ParticipantTile
              participant={
                remoteParticipant
              }

              trackRef={
                remoteTrack
              }

              className="vc-main-tile"

              fallbackName={
                remoteName
              }
            />

          ) : localParticipant ? (

            <ParticipantTile
              participant={
                localParticipant
              }

              trackRef={
                localTrack
              }

              className="vc-main-tile"

              fallbackName="You"

              isLocal
            />

          ) : (

            <div
              className="vc-empty-stage"
            >
              Connecting to session…
            </div>

          )}


          {localParticipant &&
            (remoteParticipant || screenTrack) && (

              <div
                className={`vc-pip-stack${screenTrack ? " is-sharing" : ""}`}
              >

                {screenTrack && remoteParticipant && (
                  <ParticipantTile
                    participant={remoteParticipant}
                    trackRef={remoteTrack}
                    className="vc-pip-tile"
                    fallbackName={remoteName}
                  />
                )}

                <ParticipantTile
                  participant={
                    localParticipant
                  }

                  trackRef={
                    localTrack
                  }

                  className="vc-pip-tile"

                  fallbackName="You"

                  isLocal
                />

              </div>

            )}


          {!remoteParticipant && (

            <div
              className="vc-waiting-badge"
            >
              Waiting for the other participant
            </div>

          )}

        </section>


        <CallControls
          ending={
            ending
          }

          onEndSession={
            onEndSession
          }

          chatOpen={chatOpen}
          unread={chat.unread}
          onToggleChat={() => setChatOpen((current) => !current)}
        />

        <CallChat
          appointmentId={appointmentId}
          open={chatOpen}
          onClose={closeChat}
          signal={chat.signal}
          onSent={chat.nudge}
          otherName={remoteParticipant?.name || "the other participant"}
        />

      </div>

    </main>
  );
}