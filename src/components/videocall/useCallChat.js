import { useCallback, useEffect, useState } from "react";
import { useDataChannel } from "@livekit/components-react";
import { getInquiry } from "../../api/platformApi";

const TOPIC = "booking-chat";
const POLL_MS = 7000;

export function useCallChat(appointmentId, open) {
  const [signal, setSignal] = useState(0);
  const [unread, setUnread] = useState(0);
  const { send } = useDataChannel(TOPIC, () => setSignal((value) => value + 1));

  useEffect(() => {
    if (open) return undefined;
    let active = true;
    const load = () => getInquiry(appointmentId)
      .then((data) => active && setUnread(data.inquiry.unreadMessages))
      .catch(() => {});
    load();
    const timer = window.setInterval(load, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [appointmentId, open, signal]);

  const nudge = useCallback(() => {
    Promise.resolve(send(new TextEncoder().encode("new"), { reliable: true })).catch(() => {});
  }, [send]);

  return { signal, unread: open ? 0 : unread, nudge };
}
