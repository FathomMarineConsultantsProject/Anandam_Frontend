import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, Check, ChevronLeft, ChevronRight, CircleDot, Copy, Inbox, Palmtree, Plus, Repeat, Trash2, Wallet } from "lucide-react";
import { getAvailability, getAvailabilityMonth, saveAvailability, saveServices } from "../api/platformApi";
import { Empty, Loading, Notice, PageHead } from "../components/booking/ui";
import TimeDropdown from "../components/marketplace/TimeDropdown";
import { browserTimeZone, dateKey, formatClock, formatDay, formatTokens } from "../utils/bookingFormat";
import { formatTimeLabel } from "../utils/timeInput";
import "../styles/bookings.css";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const KINDS = { WEEKLY: "Weekly hours", CUSTOM: "Custom hours", TIME_OFF: "Time off", HOLIDAY: "Holiday" };

let counter = 0;
const uid = () => `row-${(counter += 1)}`;
const toClock = (minute) => `${String(Math.floor((minute % 1440) / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;
const toMinute = (clock, isEnd) => {
  const [hour, minute] = clock.split(":").map(Number);
  const value = hour * 60 + minute;
  return isEnd && value === 0 ? 1440 : value;
};
const windowRow = (item) => ({ id: uid(), start: toClock(item.startMinute), end: toClock(item.endMinute) });
const windowText = (item) => `${formatTimeLabel(toClock(item.startMinute))} – ${formatTimeLabel(toClock(item.endMinute))}`;
const timeZones = () => Intl.supportedValuesOf?.("timeZone") || [browserTimeZone(), "Asia/Kolkata", "UTC"];

function editable(schedule) {
  return {
    timeZone: schedule?.timeZone || browserTimeZone(),
    bufferBeforeMinutes: schedule?.bufferBeforeMinutes ?? 0,
    bufferAfterMinutes: schedule?.bufferAfterMinutes ?? 0,
    minNoticeMinutes: schedule?.minNoticeMinutes ?? 120,
    horizonDays: schedule?.horizonDays ?? 60,
    startIntervalMinutes: schedule?.startIntervalMinutes ?? "",
    rules: (schedule?.rules || []).map((rule) => ({ ...windowRow(rule), weekday: rule.weekday, effectiveFrom: rule.effectiveFrom, effectiveTo: rule.effectiveTo || "", intervalWeeks: rule.intervalWeeks, weeksOfMonth: rule.weeksOfMonth })),
    overrides: (schedule?.overrides || []).map((item) => ({ id: uid(), startDate: item.startDate, endDate: item.endDate, kind: item.kind, note: item.note || "", windows: item.windows.map(windowRow) })),
  };
}

function payload(form) {
  const hours = (row, label) => {
    if (!row.start || !row.end) throw new Error(`Enter a start and end time for ${label}.`);
    const result = { startMinute: toMinute(row.start, false), endMinute: toMinute(row.end, true) };
    if (result.endMinute <= result.startMinute) throw new Error(`The end time must be after the start time for ${label}.`);
    return result;
  };
  return {
    ...form,
    rules: form.rules.map((rule) => ({
      ...hours(rule, WEEKDAYS[rule.weekday]),
      weekday: rule.weekday,
      effectiveFrom: rule.effectiveFrom,
      effectiveTo: rule.effectiveTo || null,
      intervalWeeks: Number(rule.intervalWeeks),
      weeksOfMonth: rule.weeksOfMonth,
    })),
    overrides: form.overrides.map((item) => ({
      startDate: item.startDate,
      endDate: item.endDate || item.startDate,
      kind: item.kind,
      note: item.note,
      windows: item.kind === "CUSTOM" ? item.windows.map((row) => hours(row, item.startDate)) : [],
    })),
  };
}

export default function AvailabilityPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [services, setServices] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [version, setVersion] = useState(0);

  const apply = useCallback((next) => {
    setData(next);
    setForm(editable(next.schedule));
    setServices(next.services.map((item) => ({ ...item, key: uid(), priceInr: item.priceInr ?? "" })));
    setDirty(false);
    setVersion((value) => value + 1);
  }, []);

  useEffect(() => {
    getAvailability().then(apply).catch((err) => setError(err?.message || "Unable to load your availability."));
  }, [apply]);

  useEffect(() => {
    if (!dirty) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!form) {
    return <div className="bk-page">{error ? <Notice tone="error">{error}</Notice> : <Loading label="Loading your calendar…" rows={5} />}</div>;
  }

  const change = (patch) => { setForm((current) => ({ ...current, ...patch })); setDirty(true); setNotice(""); };
  const editRule = (id, patch) => change({ rules: form.rules.map((rule) => (rule.id === id ? { ...rule, ...patch } : rule)) });
  const editOverride = (id, patch) => change({ overrides: form.overrides.map((item) => (item.id === id ? { ...item, ...patch } : item)) });
  const today = dateKey(Date.now(), form.timeZone);

  function addRule(weekday) {
    const previous = [...form.rules].reverse().find((rule) => rule.weekday === weekday);
    change({ rules: [...form.rules, { id: uid(), weekday, start: previous ? "" : "09:00", end: previous ? "" : "17:00", effectiveFrom: today, effectiveTo: "", intervalWeeks: 1, weeksOfMonth: [] }] });
  }

  function copyToWeekdays(weekday) {
    const source = form.rules.filter((rule) => rule.weekday === weekday);
    const targets = [1, 2, 3, 4, 5].filter((day) => day !== weekday);
    if (!window.confirm(`Replace Monday to Friday with the ${WEEKDAYS[weekday]} hours?`)) return;
    change({ rules: [...form.rules.filter((rule) => !targets.includes(rule.weekday)), ...targets.flatMap((day) => source.map((rule) => ({ ...rule, id: uid(), weekday: day })))] });
  }

  function addOverride(date = today, kind = "TIME_OFF") {
    change({ overrides: [...form.overrides, { id: uid(), startDate: date, endDate: date, kind, note: "", windows: [{ id: uid(), start: "09:00", end: "13:00" }] }] });
    window.setTimeout(() => document.getElementById("exceptions")?.scrollIntoView({ behavior: "smooth", block: "end" }), 0);
  }

  async function submit(action, success) {
    try {
      setBusy(true);
      setError("");
      setNotice("");
      await action();
      setNotice(success);
    } catch (err) {
      setError(err?.message || "Unable to save.");
    } finally {
      setBusy(false);
    }
  }

  const saveHours = () => submit(async () => {
    const next = await saveAvailability(payload(form));
    setData(next);
    setForm(editable(next.schedule));
    setDirty(false);
    setVersion((value) => value + 1);
  }, "Availability saved. New booking requests use these hours.");

  const saveOffer = (event) => {
    event.preventDefault();
    submit(async () => {
      const next = await saveServices(services.map(({ id, name, durationMinutes, priceInr }) => ({ id, name, durationMinutes: Number(durationMinutes), priceInr })));
      setData(next);
      setServices(next.services.map((item) => ({ ...item, key: uid(), priceInr: item.priceInr ?? "" })));
    }, "Services saved. Existing bookings keep their agreed price.");
  };

  const describe = (rule) => {
    const day = (value) => formatDay(value, { day: "numeric", month: "short" });
    const every = Number(rule.intervalWeeks) > 1 ? `Every ${rule.intervalWeeks} weeks` : rule.weeksOfMonth.length ? `Weeks ${rule.weeksOfMonth.join(", ")}` : "Weekly";
    const from = rule.effectiveFrom > today ? ` from ${day(rule.effectiveFrom)}` : "";
    return `${every}${from}${rule.effectiveTo ? ` until ${day(rule.effectiveTo)}` : ""}`;
  };

  return (
    <div className="bk-page">
      <PageHead
        title="My availability"
        tools={(
          <nav className="bk-actions" aria-label="Booking tools">
            <Link className="bk-button bk-secondary" to="/app/inquiries?box=received"><Inbox size={16} aria-hidden="true" />Booking requests</Link>
            <Link className="bk-button bk-secondary" to="/app/earnings"><Wallet size={16} aria-hidden="true" />Earnings and cash-out</Link>
          </nav>
        )}
      >
        <p>Set when members can request a session with you.</p>
      </PageHead>

      {data.approvalStatus !== "APPROVED" || !data.visible || !data.acceptingNewClients ? (
        <Notice tone="warn">Members can book you once your profile is approved, visible and accepting new clients. You can prepare your calendar now.</Notice>
      ) : null}

      <div aria-live="polite">
        {notice && <Notice tone="success">{notice}</Notice>}
        {error && <Notice tone="error">{error}</Notice>}
      </div>

      <div className="bk-columns">
        <div className="bk-main">
          <section className="bk-card">
            <div className="bk-card-head">
              <div>
                <h2>Weekly hours</h2>
                <p>Times are in {form.timeZone}. Type any minute, such as 6:20.</p>
              </div>
            </div>
            {ORDER.map((weekday) => {
              const rows = form.rules.filter((rule) => rule.weekday === weekday);
              return (
                <div className={`bk-hours-day bk-weekday${rows.length ? " is-on" : ""}`} key={weekday}>
                  <div className="bk-day-head">
                    <div className="bk-day-name"><span className="bk-day-dot" aria-hidden="true" />{WEEKDAYS[weekday]}</div>
                    {rows.length > 0 && (
                      <div className="bk-day-tools">
                        <button type="button" className="bk-icon-button" title="Add hours" aria-label={`Add ${WEEKDAYS[weekday]} hours`} onClick={() => addRule(weekday)}><Plus size={17} aria-hidden="true" /></button>
                        {weekday >= 1 && weekday <= 5 && <button type="button" className="bk-icon-button" title="Copy to weekdays" aria-label={`Copy ${WEEKDAYS[weekday]} hours to weekdays`} onClick={() => copyToWeekdays(weekday)}><Copy size={15} aria-hidden="true" /></button>}
                      </div>
                    )}
                  </div>
                  <div className="bk-day-rows">
                    {rows.map((rule) => (
                      <div className="bk-window" key={`${version}-${rule.id}`}>
                        <div className="bk-window-times">
                          <div className="bk-field"><span>From</span><TimeDropdown value={rule.start} placeholder="6:20" onChange={(value) => editRule(rule.id, { start: value })} /></div>
                          <span className="bk-to">to</span>
                          <div className="bk-field"><span>To</span><TimeDropdown value={rule.end} placeholder="12:00" onChange={(value) => editRule(rule.id, { end: value })} /></div>
                          <details className="bk-exact bk-repeat">
                          <summary><Repeat size={14} aria-hidden="true" />{describe(rule)}</summary>
                          <div className="bk-form">
                            <label><span>Starts on</span><input type="date" required value={rule.effectiveFrom} onChange={(event) => editRule(rule.id, { effectiveFrom: event.target.value })} /></label>
                            <label><span>Ends on (optional)</span><input type="date" min={rule.effectiveFrom} value={rule.effectiveTo} onChange={(event) => editRule(rule.id, { effectiveTo: event.target.value })} /></label>
                            <label><span>Repeat every (weeks)</span><input type="number" min={1} max={12} value={rule.intervalWeeks} onChange={(event) => editRule(rule.id, { intervalWeeks: event.target.value })} /></label>
                            <fieldset className="bk-weeks bk-wide">
                              <legend>Only these weeks of the month (none ticked means every week)</legend>
                              {[1, 2, 3, 4, 5].map((week) => (
                                <label key={week} className="bk-check"><input type="checkbox" checked={rule.weeksOfMonth.includes(week)} onChange={(event) => editRule(rule.id, { weeksOfMonth: event.target.checked ? [...rule.weeksOfMonth, week].sort() : rule.weeksOfMonth.filter((item) => item !== week) })} /><span>{["1st", "2nd", "3rd", "4th", "5th"][week - 1]}</span></label>
                              ))}
                            </fieldset>
                          </div>
                          </details>
                          <button type="button" className="bk-icon-button is-danger bk-remove" title="Remove these hours" aria-label={`Remove ${WEEKDAYS[weekday]} window`} onClick={() => change({ rules: form.rules.filter((item) => item.id !== rule.id) })}><Trash2 size={17} aria-hidden="true" /></button>
                        </div>
                      </div>
                    ))}
                    {rows.length === 0 && (
                      <div className="bk-off-row">
                        <span>Unavailable</span>
                        <button type="button" className="bk-link-button" aria-label={`Add ${WEEKDAYS[weekday]} hours`} onClick={() => addRule(weekday)}><Plus size={15} aria-hidden="true" />Add hours</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </section>

          <section className="bk-card" id="exceptions">
            <div className="bk-card-head">
              <div>
                <h2>Date overrides, holidays and time off</h2>
                <p>These replace your weekly hours on the dates you choose.</p>
              </div>
              <button type="button" className="bk-button bk-secondary" onClick={() => addOverride()}><CalendarPlus size={16} aria-hidden="true" />Add date exception</button>
            </div>
            {form.overrides.length === 0 && <Empty icon={Palmtree} title="No date exceptions.">Add time off, a holiday or different hours for a particular date.</Empty>}
            {form.overrides.map((item) => (
              <div className="bk-exception bk-window" key={`${version}-${item.id}`}>
                <div className="bk-form">
                  <label><span>Type</span>
                    <select value={item.kind} onChange={(event) => editOverride(item.id, { kind: event.target.value })}>
                      <option value="TIME_OFF">Time off</option>
                      <option value="HOLIDAY">Holiday</option>
                      <option value="CUSTOM">Different hours</option>
                    </select>
                  </label>
                  <label><span>First date</span><input type="date" value={item.startDate} onChange={(event) => editOverride(item.id, { startDate: event.target.value, endDate: item.endDate < event.target.value ? event.target.value : item.endDate })} /></label>
                  <label><span>Last date</span><input type="date" min={item.startDate} value={item.endDate} onChange={(event) => editOverride(item.id, { endDate: event.target.value })} /></label>
                  <label><span>Note (optional)</span><input type="text" maxLength={120} value={item.note} onChange={(event) => editOverride(item.id, { note: event.target.value })} /></label>
                </div>
                {item.kind === "CUSTOM" && (
                  <>
                    {item.windows.map((row) => (
                      <div className="bk-window-times" key={row.id}>
                        <div className="bk-field"><span>From</span><TimeDropdown value={row.start} onChange={(value) => editOverride(item.id, { windows: item.windows.map((entry) => (entry.id === row.id ? { ...entry, start: value } : entry)) })} /></div>
                        <span className="bk-to">to</span>
                        <div className="bk-field"><span>To</span><TimeDropdown value={row.end} onChange={(value) => editOverride(item.id, { windows: item.windows.map((entry) => (entry.id === row.id ? { ...entry, end: value } : entry)) })} /></div>
                        {item.windows.length > 1 && <button type="button" className="bk-icon-button is-danger" aria-label="Remove these hours" onClick={() => editOverride(item.id, { windows: item.windows.filter((entry) => entry.id !== row.id) })}><Trash2 size={17} aria-hidden="true" /></button>}
                      </div>
                    ))}
                    <button type="button" className="bk-link-button" onClick={() => editOverride(item.id, { windows: [...item.windows, { id: uid(), start: "", end: "" }] })}><Plus size={15} aria-hidden="true" />Add another window</button>
                  </>
                )}
                <div className="bk-exception-foot">
                  <button type="button" className="bk-button bk-danger" onClick={() => change({ overrides: form.overrides.filter((entry) => entry.id !== item.id) })}><Trash2 size={15} aria-hidden="true" />Remove</button>
                </div>
              </div>
            ))}
          </section>

          <form className="bk-card" onSubmit={saveOffer}>
            <h2>Services and prices</h2>
            <p className="bk-muted">{data.usingProfileDefaults ? "These come from your profile. Save to manage your own list." : "What members can book, how long it takes and what it costs."}</p>
            <div className="bk-form">
              <div className="bk-wide">
                {services.map((item) => {
                  const edit = (patch) => setServices((list) => list.map((entry) => (entry.key === item.key ? { ...entry, ...patch } : entry)));
                  return (
                    <div className="bk-service" key={item.key}>
                      <label><span>Service name</span><input type="text" required maxLength={80} value={item.name} onChange={(event) => edit({ name: event.target.value })} /></label>
                      <label><span>Duration (minutes)</span><input type="number" required min={5} max={480} step={1} value={item.durationMinutes} onChange={(event) => edit({ durationMinutes: event.target.value })} /></label>
                      <label><span>Price (₹)</span><input type="number" required min={0} max={1000000} step={0.01} value={item.priceInr} onChange={(event) => edit({ priceInr: event.target.value })} /></label>
                      <button type="button" className="bk-icon-button is-danger" aria-label={`Remove ${item.name || "service"}`} disabled={services.length <= 1} onClick={() => setServices((list) => list.filter((entry) => entry.key !== item.key))}><Trash2 size={17} aria-hidden="true" /></button>
                      <p className="bk-token-note">{item.priceInr === "" ? "Enter a price" : `= ${formatTokens(Number(item.priceInr) / data.tokenPriceInr)}`}</p>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="bk-actions">
              <button type="button" className="bk-button bk-secondary" disabled={services.length >= 12} onClick={() => setServices((list) => [...list, { key: uid(), id: "", name: "", durationMinutes: 50, priceInr: "" }])}><Plus size={16} aria-hidden="true" />Add service</button>
              <button type="submit" className="bk-button" disabled={busy}>Save services</button>
            </div>
          </form>
        </div>

        <aside className="bk-aside">
          <MonthOverview version={version} timeZone={data.schedule?.timeZone} onPick={(date) => addOverride(date, "TIME_OFF")} />

          <section className="bk-card">
            <h2>Timezone and booking limits</h2>
            <p className="bk-muted">Changing the timezone keeps the same clock times in the new zone. Confirmed bookings do not move.</p>
            <div className="bk-form">
              <label className="bk-wide"><span>Your timezone</span>
                <select value={form.timeZone} onChange={(event) => change({ timeZone: event.target.value })}>
                  {[...new Set([form.timeZone, ...timeZones()])].map((zone) => <option key={zone} value={zone}>{zone}</option>)}
                </select>
              </label>
              <label className="bk-wide"><span>Buffer before (minutes)</span><input type="number" min={0} max={240} step={1} value={form.bufferBeforeMinutes} onChange={(event) => change({ bufferBeforeMinutes: event.target.value })} /></label>
              <label className="bk-wide"><span>Buffer after (minutes)</span><input type="number" min={0} max={240} step={1} value={form.bufferAfterMinutes} onChange={(event) => change({ bufferAfterMinutes: event.target.value })} /></label>
              <label className="bk-wide"><span>Minimum notice (minutes)</span><input type="number" min={0} max={43200} step={1} value={form.minNoticeMinutes} onChange={(event) => change({ minNoticeMinutes: event.target.value })} /></label>
              <label className="bk-wide"><span>Bookable up to (days ahead)</span><input type="number" min={1} max={365} step={1} value={form.horizonDays} onChange={(event) => change({ horizonDays: event.target.value })} /></label>
              <label className="bk-wide"><span>Offer a start every (minutes)</span><input type="number" min={1} max={720} step={1} placeholder="Session plus buffers" value={form.startIntervalMinutes} onChange={(event) => change({ startIntervalMinutes: event.target.value })} /></label>
            </div>
          </section>
        </aside>
      </div>

      <div className={`bk-savebar${dirty ? " is-dirty" : ""}`}>
        <span>{dirty ? <CircleDot size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}{dirty ? "You have unsaved calendar changes." : "Calendar is up to date."}</span>
        <button type="button" className="bk-button" disabled={busy || !dirty} onClick={saveHours}>{busy ? "Saving…" : "Save availability"}</button>
      </div>
    </div>
  );
}

function MonthOverview({ version, timeZone, onPick }) {
  const [month, setMonth] = useState(() => dateKey(Date.now(), timeZone || browserTimeZone()).slice(0, 7));
  const key = `${month}|${version}`;
  const [result, setResult] = useState({ key: "", data: null, error: "" });
  const [selected, setSelected] = useState("");
  const panel = useRef(null);

  useEffect(() => {
    let active = true;
    getAvailabilityMonth(month)
      .then((data) => active && setResult({ key, data, error: "" }))
      .catch((err) => active && setResult({ key, data: null, error: err?.message || "Unable to load the month." }));
    return () => { active = false; };
  }, [key, month]);

  const data = result.key === key ? result.data : null;
  const day = data?.days.find((item) => item.date === selected);
  const shift = (amount) => {
    const [year, number] = month.split("-").map(Number);
    setMonth(new Date(Date.UTC(year, number - 1 + amount, 1)).toISOString().slice(0, 7));
    setSelected("");
  };
  const offset = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7;

  return (
    <section className="bk-card" ref={panel}>
      <h2>Monthly overview</h2>
      <div className="bk-month-head">
        <button type="button" className="bk-icon-button" onClick={() => shift(-1)} aria-label="Previous month"><ChevronLeft size={18} aria-hidden="true" /></button>
        <strong>{formatDay(`${month}-01`, { month: "long", year: "numeric" })}</strong>
        <button type="button" className="bk-icon-button" onClick={() => shift(1)} aria-label="Next month"><ChevronRight size={18} aria-hidden="true" /></button>
      </div>
      <p className="bk-muted">Shows your saved calendar{data?.timeZone ? ` in ${data.timeZone}` : ""}.</p>
      {result.key !== key && <Loading label="Loading month…" rows={3} />}
      {result.key === key && result.error && <Notice tone="error">{result.error}</Notice>}
      {data && data.days.length === 0 && <Notice>Save your availability to see the month.</Notice>}
      {data && data.days.length > 0 && (
        <div className="bk-month">
          {ORDER.map((weekday) => <span key={weekday} className="bk-month-label">{WEEKDAYS[weekday].slice(0, 3)}</span>)}
          {Array.from({ length: offset }, (_, index) => <span key={`gap-${index}`} />)}
          {data.days.map((item) => {
            const closed = item.kind === "TIME_OFF" || item.kind === "HOLIDAY";
            const state = closed ? "is-off" : item.windows.length ? "is-open" : "";
            return (
              <button type="button" key={item.date} className={`bk-day ${state}`} aria-pressed={item.date === selected} onClick={() => setSelected(item.date)} aria-label={`${formatDay(item.date)}: ${closed ? KINDS[item.kind] : item.windows.length ? "available" : "unavailable"}, ${item.bookings.length} bookings`}>
                <strong>{Number(item.date.slice(8))}</strong>
                {item.bookings.length > 0 && <span className="bk-unread">{item.bookings.length}</span>}
              </button>
            );
          })}
        </div>
      )}
      {data && data.days.length > 0 && (
        <p className="bk-legend" aria-hidden="true">
          <span><i style={{ background: "var(--bk-good-bg)", border: "1px solid var(--bk-good-line)" }} />Available</span>
          <span><i style={{ background: "var(--bk-bad-bg)", border: "1px solid var(--bk-bad-line)" }} />Time off or holiday</span>
          <span><i style={{ background: "var(--bk-brand)" }} />Bookings that day</span>
        </p>
      )}
      {day && (
        <div className="bk-callout bk-stack">
          <p><strong>{formatDay(day.date, { weekday: "long", day: "numeric", month: "long" })}</strong> · {KINDS[day.kind]}{day.note ? ` · ${day.note}` : ""}</p>
          <p>{day.windows.length ? day.windows.map(windowText).join(", ") : "Not available."}</p>
          {day.bookings.map((item) => (
            <p key={item.inquiryId}><Link to={`/app/inquiries/${item.inquiryId}`}>{formatClock(item.start, data.timeZone)} – {formatClock(item.end, data.timeZone)} · {item.member}</Link></p>
          ))}
          <button type="button" className="bk-button bk-secondary" onClick={() => onPick(day.date)}>Add an exception for this date</button>
        </div>
      )}
    </section>
  );
}
