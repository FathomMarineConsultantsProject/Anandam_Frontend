import { useId, useState } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatDay } from "../../utils/bookingFormat";

const number = (value) => Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });

function ceiling(value) {
  if (value <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 4, 5, 10].map((factor) => factor * step).find((limit) => limit >= value);
}

const short = (day) => formatDay(day, { day: "numeric", month: "short" });

function bucketName(bucket, range) {
  if (range === "12m") return formatDay(bucket.start, { month: "long", year: "numeric" });
  if (range === "90d") return `${short(bucket.start)} to ${short(bucket.end)}`;
  return formatDay(bucket.start, { weekday: "short", day: "numeric", month: "short" });
}

const axisName = (bucket, range) => (range === "12m" ? formatDay(bucket.start, { month: "short", year: "2-digit" }) : short(bucket.start));

function Change({ now, before, range }) {
  const span = range === "12m" ? "12 months" : range === "90d" ? "13 weeks" : "30 days";
  if (!before) return <p className="ad-change">{now ? `Nothing in the previous ${span}` : `No activity in these ${span}`}</p>;
  const percent = Math.round(((now - before) / before) * 100);
  const Icon = percent < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <p className="ad-change">
      {percent !== 0 && <Icon size={14} aria-hidden="true" />}
      {percent === 0 ? "Same as" : `${Math.abs(percent)}% ${percent > 0 ? "more than" : "less than"}`} the previous {span}
    </p>
  );
}

export function TimeChart({ title, unit, tone, data, field, range }) {
  const [active, setActive] = useState(null);
  const headingId = useId();
  const values = data.buckets.map((bucket) => bucket[field]);
  const max = ceiling(Math.max(...values, 0));
  const count = values.length;
  const current = active === null ? null : data.buckets[active];
  const move = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((index) => Math.min(count - 1, Math.max(0, (index ?? (step > 0 ? -1 : count)) + step)));
  };
  return (
    <section className="bk-card ad-chart" data-tone={tone} aria-labelledby={headingId}>
      <header>
        <h3 id={headingId}>{title}</h3>
        <p className="ad-total"><strong>{number(data.totals[field])}</strong>{unit && <span>{unit}</span>}</p>
        <Change now={data.totals[field]} before={data.previous[field]} range={range} />
      </header>
      <div className="ad-plot">
        <div className="ad-scale" aria-hidden="true"><span>{number(max)}</span><span>{number(max / 2)}</span><span>0</span></div>
        <div className="ad-area" role="group" tabIndex={0} aria-label={`${title} chart. Use the left and right arrow keys to read each period.`} onKeyDown={move} onMouseLeave={() => setActive(null)} onBlur={() => setActive(null)}>
          {data.buckets.map((bucket, index) => (
            <div key={bucket.start} className={`ad-column${active === index ? " is-active" : ""}`} onMouseEnter={() => setActive(index)} onClick={() => setActive(index)}>
              {bucket[field] > 0 && <span style={{ height: `${Math.max(2, (bucket[field] / max) * 100)}%` }} />}
            </div>
          ))}
          {current && (
            <div className="ad-tip" style={{ left: `${((active + 0.5) / count) * 100}%`, transform: `translateX(-${((active + 0.5) / count) * 100}%)` }}>
              <strong>{number(current[field])}{unit ? ` ${unit}` : ""}</strong>
              <span>{bucketName(current, range)}</span>
            </div>
          )}
        </div>
      </div>
      <div className="ad-axis" aria-hidden="true">
        {[0, Math.floor((count - 1) / 2), count - 1].map((index) => <span key={index}>{axisName(data.buckets[index], range)}</span>)}
      </div>
      <p className="bk-visually-hidden" aria-live="polite">{current ? `${bucketName(current, range)}: ${number(current[field])} ${unit}` : ""}</p>
      <details className="bk-exact ad-data">
        <summary>Show as table</summary>
        <div className="bk-table">
          <table>
            <thead><tr><th>Period</th><th>{title}</th></tr></thead>
            <tbody>{data.buckets.map((bucket) => <tr key={bucket.start}><td>{bucketName(bucket, range)}</td><td>{number(bucket[field])}{unit ? ` ${unit}` : ""}</td></tr>)}</tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function Breakdown({ title, hint, tone, rows, empty }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  const max = Math.max(...rows.map((row) => row.count), 1);
  return (
    <section className="bk-card ad-chart" data-tone={tone}>
      <header>
        <h3>{title}</h3>
        <p className="ad-change">{hint}</p>
      </header>
      {total === 0 ? <p className="ad-none">{empty}</p> : (
        <ul className="ad-rows">
          {rows.map((row) => (
            <li key={row.label} title={`${row.label}: ${number(row.count)} (${Math.round((row.count / total) * 100)}%)`}>
              <span className="ad-row-label">{row.label}</span>
              <span className="ad-track" aria-hidden="true">{row.count > 0 && <span style={{ width: `${Math.max(1.5, (row.count / max) * 100)}%` }} />}</span>
              <span className="ad-row-value">{number(row.count)}<small>{Math.round((row.count / total) * 100)}%</small></span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
