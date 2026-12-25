import {useEffect,useState} from 'react';
import {getCreator,listCreators,rows} from '../api/creatorsApi';
import {CreatorCard} from './MarketplaceCreatorsPage';
import '../styles/marketplaceCreators.css';
const safeLink=v=>{try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
export default function CreatorProfilePage({creatorId,onBack,onSelectCreator}){
 const [creator,setCreator]=useState(null),[similar,setSimilar]=useState([]),[error,setError]=useState('');
 useEffect(()=>{let live=true;setCreator(null);setSimilar([]);setError('');getCreator(creatorId).then(async r=>{if(!live)return;const c=r?.creator||r?.profile||r;setCreator(c);try{const s=await listCreators({category:c.category,limit:5});if(live)setSimilar(rows(s,'creators','items','results','records').filter(x=>x.slug!==creatorId).slice(0,3));}catch{}}).catch(e=>{if(live)setError(e.message||'Creator unavailable');});return()=>{live=false;};},[creatorId]);
 const c=creator;const links=Array.isArray(c?.links)?c.links.map(l=>[l.label||l.type||'Website',l.url]):Object.entries(c?.links||{});
 return <main className="cr-root cr-profile"><button className="cr-back" onClick={onBack}>← Back to Creators</button>{error?<p role="alert">{error}</p>:!c?<p>Loading creator…</p>:<><header>{c.profileImageUrl?<img src={c.profileImageUrl} alt={c.name}/>:<div className="cr-placeholder">{c.name?.[0]}</div>}<h1>{c.name}</h1><p>{c.category}</p><p>⌖ {c.location}</p><div className="cr-social">{links.map(([k,v])=>safeLink(v)&&<a key={k} href={safeLink(v)} target="_blank" rel="noopener noreferrer">{k.replace(/Url$/,'')}</a>)}</div></header><section><h3>About the creator</h3><p>{c.about||c.shortBio}</p><h3>Areas of expertise</h3><div className="cr-tags">{(c.expertise||[]).map(x=><span key={x}>{x}</span>)}</div>{!!c.languages?.length&&<p>Languages: {c.languages.join(', ')}</p>}</section>{similar.length>0&&<section><h3>Explore similar creators</h3><div className="cr-grid cr-similar">{similar.map(x=><CreatorCard key={x.slug} creator={x} onSelect={onSelectCreator}/>)}</div></section>}</>}</main>;
}
