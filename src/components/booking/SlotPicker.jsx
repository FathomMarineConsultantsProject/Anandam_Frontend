import { useEffect, useMemo, useState } from "react";
import { CalendarX2, ChevronLeft, ChevronRight, Globe2 } from "lucide-react";
import { getSlots } from "../../api/platformApi";
import { Empty, Loading, Notice } from "./ui";
import TimeDropdown from "../marketplace/TimeDropdown";
import { browserTimeZone, dateKey, differsInZone, formatClock, formatDateTime, formatDay } from "../../utils/bookingFormat";
import "../../styles/bookings.css";

const DAY = 86400000;
const PAGE_DAYS = 31;

const PARTS = [["Morning", 0, 12], ["Afternoon", 12, 17], ["Evening", 17, 24]];
const hourIn = (value, zone) => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: zone }).format(new Date(value)));

const PROBLEMS = {
  PAST: "That time has already passed.",
  NOTICE: "That is too soon for this practitioner’s minimum notice.",
  HORIZON: "That is further ahead than this practitioner accepts bookings.",
  OUTSIDE_AVAILABILITY: "The whole session does not fit inside the practitioner’s hours at that time.",
  BUSY: "That time overlaps another session or its buffer.",
};

export default function SlotPicker({ practitionerId, serviceId, minutes, inquiryId, value, onChange, refresh = 0, fallback = null }) {
  const zone = browserTimeZone();
  const [page, setPage] = useState(0);
  const [day, setDay] = useState("");
  const key = [practitionerId, serviceId, minutes, inquiryId, page, refresh].join("|");
  const [result, setResult] = useState({ key: "", data: null, error: "" });

  useEffect(() => {
    let active = true;
    const from = Date.now() + page * PAGE_DAYS * DAY;
    getSlots({
      practitionerId,
      serviceId,
      minutes,
      inquiryId,
      from: new Date(from).toISOString(),
      to: new Date(from + PAGE_DAYS * DAY).toISOString(),
    })
      .then((data) => active && setResult({ key, data, error: "", next: from + PAGE_DAYS * DAY }))
      .catch((err) => active && setResult({ key, data: null, error: err?.message || "Unable to load available times." }));
    return () => { active = false; };
  }, [key, practitionerId, serviceId, minutes, inquiryId, page]);

  const loading = result.key !== key;
  const data = loading ? null : result.data;
  const days = useMemo(() => {
    const grouped = new Map();
    for (const slot of data?.slots || []) {
      const group = dateKey(slot, zone);
      if (!grouped.has(group)) grouped.set(group, []);
      grouped.get(group).push(slot);
    }
    return grouped;
  }, [data, zone]);

  const selectedDay = days.has(day) ? day : (value && days.has(dateKey(value, zone)) ? dateKey(value, zone) : days.keys().next().value);
  const providerZone = data?.timeZone;
  const hasNext = Boolean(data?.lastDate) && dateKey(result.next, providerZone || zone) <= data.lastDate;

  const elsewhere = differsInZone(value || data?.slots[0], zone, providerZone);

  if (data && !providerZone) {
    return fallback || <Notice>This practitioner has not published bookable hours yet.</Notice>;
  }

  return (
    <div className="bk-slots">
      <p className="bk-zone">
        <Globe2 size={15} aria-hidden="true" />
        <span>Times are shown in your timezone, <strong>{zone}</strong>.
          {elsewhere ? <> The practitioner works in <strong>{providerZone}</strong>.</> : null}</span>
      </p>
      {loading && <Loading label="Loading available times…" rows={2} />}
      {!loading && result.error && <Notice tone="error">{result.error}</Notice>}
      {data && days.size === 0 && <Empty icon={CalendarX2} title="No free times in this period.">Try later dates, or enter an exact time.</Empty>}
      {days.size > 0 && (
        <>
          <div className="bk-days" role="group" aria-label="Available dates">
            {[...days.keys()].map((item) => (
              <button type="button" key={item} aria-pressed={item === selectedDay} aria-label={formatDay(item)} onClick={() => setDay(item)}>
                <span>{formatDay(item, { weekday: "short" })}</span>
                <strong>{formatDay(item, { day: "numeric" })}</strong>
                <span>{formatDay(item, { month: "short" })}</span>
              </button>
            ))}
          </div>
          <div className="bk-times" role="group" aria-label="Available start times">
            {PARTS.map(([name, from, to]) => {
              const slots = (days.get(selectedDay) || []).filter((slot) => hourIn(slot, zone) >= from && hourIn(slot, zone) < to);
              if (!slots.length) return null;
              return (
                <div className="bk-times-group" key={name}>
                  <span>{name}</span>
                  <div className="bk-times-slots">
                    {slots.map((slot) => (
                      <button type="button" key={slot} aria-pressed={slot === value} onClick={() => onChange(slot)}>
                        {formatClock(slot, zone)}
                        {differsInZone(slot, zone, providerZone) && <small>{formatClock(slot, providerZone)} theirs</small>}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
      <div className="bk-pagebuttons">
        <button type="button" className="bk-button bk-secondary" disabled={page === 0 || loading} onClick={() => setPage(page - 1)}><ChevronLeft size={16} aria-hidden="true" />Earlier dates</button>
        <button type="button" className="bk-button bk-secondary" disabled={!hasNext || loading} onClick={() => setPage(page + 1)}>Later dates<ChevronRight size={16} aria-hidden="true" /></button>
      </div>
      <ExactTime practitionerId={practitionerId} serviceId={serviceId} minutes={minutes} inquiryId={inquiryId} onChange={onChange} />
      {value && (
        <p className="bk-callout" role="status">
          <strong>Selected:</strong> {formatDateTime(value, zone)}
          {differsInZone(value, zone, providerZone) ? <><br />Practitioner’s time: {formatDateTime(value, providerZone)}</> : null}
        </p>
      )}
    </div>
  );
}

function ExactTime({ practitionerId, serviceId, minutes, inquiryId, onChange }) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [problem, setProblem] = useState("");
  const [checking, setChecking] = useState(false);

  async function check() {
    setProblem("");
    const start = new Date(`${date}T${time}:00`);
    if (!date || !time || Number.isNaN(start.getTime())) return setProblem("Choose a date and enter a time.");
    if (`${String(start.getHours()).padStart(2, "0")}:${String(start.getMinutes()).padStart(2, "0")}` !== time) {
      return setProblem("That time does not exist on this date because the clocks move forward.");
    }
    try {
      setChecking(true);
      const result = await getSlots({ practitionerId, serviceId, minutes, inquiryId, start: start.toISOString() });
      if (result.problem) return setProblem(PROBLEMS[result.problem] || "That time is not available.");
      return onChange(start.toISOString());
    } catch (err) {
      return setProblem(err?.message || "Unable to check that time.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <details className="bk-exact">
      <summary><ChevronRight className="bk-chevron" size={16} aria-hidden="true" />Enter an exact time instead</summary>
      <div className="bk-form">
        <label><span>Date</span><input type="date" value={date} min={dateKey(Date.now(), browserTimeZone())} onChange={(event) => setDate(event.target.value)} /></label>
        <div className="bk-field"><span>Start time</span><TimeDropdown value={time} onChange={setTime} placeholder="e.g. 6:20" /></div>
        <button type="button" className="bk-button bk-secondary" disabled={checking || !date || !time} onClick={check}>{checking ? "Checking…" : "Use this time"}</button>
      </div>
      {problem && <p className="bk-error" role="alert">{problem}</p>}
    </details>
  );
}
