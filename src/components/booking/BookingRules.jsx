import { CalendarClock, Coins, Percent, RefreshCw, Tag, Timer, Undo2 } from "lucide-react";

export default function BookingRules({ policy, free }) {
  const hours = (value) => `${value} ${value === 1 ? "hour" : "hours"}`;
  const late = Number(policy.lateCancellationRefundPercent);
  const rules = [
    [Timer, `Your time is reserved while the practitioner replies, for up to ${hours(policy.confirmationHours)} or until the session starts, whichever is sooner.`],
    !free && [Coins, "Tokens are held when you confirm. If the request is declined, expires or you withdraw it before confirmation, they are returned in full."],
    [CalendarClock, `A suggested new time must be answered within ${hours(policy.proposalHours)}. A confirmed booking stays as it is until a new time is accepted.`],
    !free && [Undo2, late >= 100
      ? "After confirmation, cancelling before the session starts returns all your tokens."
      : `After confirmation, cancelling at least ${hours(policy.freeCancellationHours)} before the start returns all your tokens. Later cancellations return ${late}%.`],
    [RefreshCw, "If the practitioner cancels, you receive a full refund."],
    !free && [Tag, "A price change never charges you automatically. You are asked to agree first."],
    !free && [Percent, `The platform keeps ${Number(policy.platformFeePercent)}% of the session price as commission. This is taken from the practitioner’s share, not added to your price.`],
  ].filter(Boolean);
  return (
    <ul className="bk-rules">
      {rules.map(([icon, text]) => <Rule key={text} icon={icon} text={text} />)}
    </ul>
  );
}

function Rule({ icon, text }) {
  const Icon = icon;
  return <li><Icon size={16} aria-hidden="true" /><span>{text}</span></li>;
}
