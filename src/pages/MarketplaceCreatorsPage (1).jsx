import {useEffect,useState} from 'react';
import {listCreators,getCreatorCategories,rows} from '../api/creatorsApi';
import CreatorInvitation from '../components/creators/CreatorInvitation';
import hero from '../assets/creators/Rectangle 34625967.png';
import {CATEGORY_LABELS,optionRows,safeImageUrl} from '../utils/creatorProfileModel';
import '../styles/marketplaceCreators.css';
const titles={Travel:'Travel Creators and Explorers','Photography & Filmmaking':'Photographers and Filmmakers',Music:'Music'};
export function CreatorCard({creator:c,onSelect}){
  const photo=safeImageUrl(c.profileImageUrl),name=c.name||c.fullName;
  return <button type="button" className="cr-card" onClick={()=>onSelect(c.slug)} disabled={!c.slug}>
    {photo?<img src={photo} alt={name}/>:<div className="cr-placeholder">{name?.slice(0,1)}</div>}
    <b>{name}</b>{c.title&&<span>{c.title}</span>}<span>{c.category||c.creatorCategory}</span><small>⌖ {c.location||'Location not provided'}</small>
  </button>;
}
export default function MarketplaceCreatorsPage({onSelectCreator}){
  const [cats,setCats]=useState(()=>optionRows([],CATEGORY_LABELS)),[category,setCategory]=useState(''),[q,setQ]=useState(''),[page,setPage]=useState(1),[data,setData]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[more,setMore]=useState(false);
  useEffect(()=>{let live=true;getCreatorCategories().then(r=>{const c=optionRows(rows(r,'categories','items'),CATEGORY_LABELS);if(live&&c.length)setCats(c);}).catch(()=>{});return()=>{live=false;};},[]);
  useEffect(()=>{let live=true;setLoading(true);setError('');const timer=setTimeout(async()=>{try{const r=await listCreators({category,q,page,limit:25});if(!live)return;const items=rows(r,'creators','items','results','records');setData(items);setMore(r?.pagination?.hasNext??r?.hasNext??(items.length===25));}catch(e){if(live){setData([]);setError(e.message||'Unable to load creators');}}finally{if(live)setLoading(false);}},250);return()=>{live=false;clearTimeout(timer);};},[category,q,page]);
  const groupOf=c=>c.category||c.creatorCategory||'Other';
  const groups=[...new Set(data.map(groupOf))];
  return <div className="cr-root"><section className="cr-hero"><div><h1>Travel Creators, Sailors And Nomads</h1><p>Discover inspiring creators, explore their journeys and connect with fresh perspectives from the worlds of travel, wellbeing, creativity and life at sea.</p></div><img src={hero} alt="Travel creators around the world"/></section>
    <div className="cr-filters">{[{value:'',label:'All'},...cats].map(c=><button type="button" key={c.value} className={category===c.value?'selected':''} aria-pressed={category===c.value} onClick={()=>{setCategory(c.value);setPage(1);}}>{c.label}</button>)}<input aria-label="Search creators" placeholder="Search creators" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></div>
    {loading?<p role="status">Loading creators…</p>:error?<p role="alert">{error}</p>:!data.length?<p>No creators found.</p>:groups.map(g=><section className="cr-group" key={g}><h2>{titles[g]||cats.find(c=>c.value===g)?.label||g}</h2><p>Discover inspiring creators and explore their stories and experiences.</p><div className="cr-grid">{data.filter(c=>groupOf(c)===g).map(c=><CreatorCard key={c.id||c.slug} creator={c} onSelect={onSelectCreator}/>)}</div></section>)}
    <div className="cr-actions"><button type="button" disabled={page===1||loading} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page}</span><button type="button" disabled={!more||loading} onClick={()=>setPage(p=>p+1)}>Next</button></div>
    <CreatorInvitation/>
  </div>;
}
