import { useEffect, useRef, useState } from 'react';
import { Search, X, ChevronLeft, ChevronRight } from 'lucide-react';

export const list = value => Array.isArray(value) ? value : Array.isArray(value?.rows) ? value.rows : [];
export const numeric = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
export const fmt = value => value == null || value === '' ? '—' : numeric(value) ? Number(value).toLocaleString('en-IN', { maximumFractionDigits: 6 }) : typeof value === 'string' ? value : '—';
export const date = value => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric'}) : '—';
export const time = value => value && !Number.isNaN(new Date(value).getTime()) ? new Date(value).toLocaleTimeString('en-GB', {hour:'numeric',minute:'2-digit',hour12:true,timeZoneName:'shortOffset'}) : '';
export const dateTime = value => `${date(value)}${time(value) ? ` · ${time(value)}` : ''}`;
export const typeName = type => ({ CREW:'Crew member', SEAFARER:'Seafarer', FAMILY:'Family member', INDIVIDUAL:'Individual' }[type] || fmt(type));
export const initials = name => (name || '?').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
export function useRemote(load, key) {
  const [revision, bump] = useState(0);
  const [state, setState] = useState({ key:null, revision:-1, loading:true, data:null, error:'' });
  useEffect(() => {
    let active = true;
    Promise.resolve().then(load).then(data => { if(active) setState({key,revision,data,loading:false,error:''}); }).catch(e=>{if(active)setState({key,revision,data:null,loading:false,error:e?.message || 'Unable to load data.'});});
    return () => { active = false; };
    // key includes every request parameter; load is recreated on render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, revision]);
  return {...(state.key === key && state.revision === revision ? state : {loading:true,data:null,error:''}), reload:()=>bump(v=>v+1)};
}
export function useDebounced(value, delay=300) { const [debounced,set] = useState(value); useEffect(()=>{const timer=setTimeout(()=>set(value),delay);return()=>clearTimeout(timer);},[value,delay]);return debounced; }
export function State({ state, children }) { if(state.loading)return <div className="ca-state" role="status">Loading…</div>; if(state.error)return <div className="ca-error" role="alert">{state.error} <button type="button" onClick={state.reload}>Retry</button></div>; return children; }
export function Empty({ title='No records found', detail='Try a different search or filter.' }) { return <div className="ca-empty"><Search size={26} strokeWidth={1.4}/><strong>{title}</strong><span>{detail}</span></div>; }
export function Badge({ children, tone='neutral' }) { return <span className={`ca-badge ca-badge-${tone}`}>{children}</span>; }
export function labelTone(label) { const s=String(label||'').toLowerCase();return /needs attention|high|very low|poor/.test(s)?'red':/moderate|okay|pending/.test(s)?'gold':/good|great|low|active/.test(s)?'green':'neutral'; }
export function Stats({items, columns=4}) {return <div className={`ca-stats ca-cols-${columns}`}>{items.map(({label,value,Icon,color='blue',status,note})=><article className="ca-stat" key={label}>{Icon&&<span className={`ca-stat-icon ca-color-${color}`}><Icon size={19} strokeWidth={1.5}/></span>}<span className="ca-stat-label">{label}</span><div className="ca-stat-bottom"><strong>{value ?? '—'}</strong>{status&&<Badge tone={labelTone(status)}>{status}</Badge>}{note&&<small>{note}</small>}</div></article>)}</div>}
export function Panel({title,subtitle,actions,children,className=''}) {return <section className={`ca-panel ${className}`}><div className="ca-panel-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{actions}</div>{children}</section>}
export function SearchBox({value,onChange,placeholder='Search'}) {return <label className="ca-search"><Search size={16} strokeWidth={1.8}/><input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)}/></label>}
export function Table({headers,children}) {return <div className="ca-table-scroll"><table className="ca-table"><thead><tr>{headers.map((x,i)=><th key={i} scope="col">{x}</th>)}</tr></thead><tbody>{children}</tbody></table></div>}
export function Pagination({pagination,page,count,onChange,limit=10}) {
  const total=pagination?.total ?? pagination?.totalCount ?? pagination?.totalItems;
  const pages=pagination?.totalPages ?? pagination?.pages ?? (numeric(total)?Math.ceil(Number(total)/limit):null);
  const next=pagination?.hasNext ?? (pages!=null?page<pages:count===limit);
  const start=count?(page-1)*limit+1:0, end=(page-1)*limit+count;
  const nums=pages?Array.from({length:Math.min(5,pages)},(_,i)=>Math.min(Math.max(1,page-2),Math.max(1,pages-4))+i):[page];
  return <div className="ca-pagination"><span>Showing {count?`${start}–${end}`:'0'}{total!=null?` of ${fmt(total)}`:''}</span><div><button type="button" aria-label="Previous page" disabled={page<=1} onClick={()=>onChange(page-1)}><ChevronLeft size={15}/></button>{nums.map(n=><button type="button" key={n} aria-current={page===n?'page':undefined} onClick={()=>onChange(n)}>{n}</button>)}<button type="button" aria-label="Next page" disabled={!next} onClick={()=>onChange(page+1)}><ChevronRight size={15}/></button></div></div>
}
export function Dialog({title,subtitle,children,onClose,drawer=false,busy=false}) {
  const ref=useRef(null);
  useEffect(()=>{const el=ref.current;el.showModal();return()=>{if(el.open)el.close();};},[]);
  return <dialog ref={ref} aria-label={title} className={`ca-dialog ${drawer?'ca-drawer':''}`} onCancel={e=>{e.preventDefault();if(!busy)onClose();}} onClick={e=>{if(e.target===ref.current&&!busy){const r=ref.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}><div className="ca-dialog-head"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div><button type="button" className="ca-icon-button" aria-label="Close" disabled={busy} onClick={onClose}><X size={20}/></button></div><div className="ca-dialog-body">{children}</div></dialog>
}
export function Facts({items}) {return <dl className="ca-facts">{items.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value??'—'}</dd></div>)}</dl>}
export function Identity({name,detail,end}) {return <div className="ca-identity"><span className="ca-avatar">{initials(name)}</span><div><strong>{name||'Not yet joined'}</strong><small>{detail}</small></div>{end&&<span className="ca-identity-end">{end}</span>}</div>}
export const defaultRange = {range:'this_month'};
export const ranges = [['this_week','This week'],['this_month','This month'],['last_month','Last month'],['last_3_months','Last 3 months'],['last_6_months','Last 6 months']];
export function RangePicker({value,onChange,includeLastMonth=false,includeYesterday=false}) {
  const [custom,setCustom]=useState(value.range==='custom');const [from,setFrom]=useState(value.from||'');const [to,setTo]=useState(value.to||'');
  const choices=[...(includeYesterday?[['yesterday','Yesterday']]:[]),...ranges.filter(([key])=>includeLastMonth||key!=='last_month')];
  const days=from&&to?(Date.parse(to)-Date.parse(from))/86400000+1:0;
  return <div className="ca-range-wrap"><div className="ca-range">{choices.map(([key,label])=><button type="button" key={key} aria-pressed={!custom&&value.range===key} onClick={()=>{setCustom(false);onChange({range:key});}}>{label}</button>)}<button type="button" aria-pressed={custom} onClick={()=>setCustom(v=>!v)}>Custom date range</button></div>{custom&&<div className="ca-custom"><label>From <input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To <input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button type="button" disabled={days<1||days>400} onClick={()=>onChange({range:'custom',from,to})}>Apply</button>{days>400&&<small>Maximum 400 days</small>}</div>}</div>
}
