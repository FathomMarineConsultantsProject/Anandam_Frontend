import {useEffect,useState} from 'react';
import {getCreator,listCreators,rows} from '../api/creatorsApi';
import {CreatorCard} from './MarketplaceCreatorsPage';
import {safeWebUrl,safeImageUrl,itemImage,SOCIALS} from '../utils/creatorProfileModel';
import '../styles/marketplaceCreators.css';
import '../styles/creator-public-profile.css';

const asList=value=>Array.isArray(value)?value:[];
function creatorLinks(c){
  if(!c)return [];
  const links=Array.isArray(c.links)
    ? c.links.map(l=>({label:l.label||l.type||'Website',url:l.url}))
    : Object.entries(c.links||{}).map(([key,url])=>({label:SOCIALS.find(s=>s.key===key)?.label||key.replace(/Url$/,''),url}));
  const all=[...SOCIALS.map(({key,label})=>({label,url:c[key]})),...links,...asList(c.extraLinks)];
  const seen=new Set();
  return all.map(l=>({label:l.label||'Website',url:safeWebUrl(l.url)}))
    .filter(l=>l.url&&!seen.has(l.url)&&seen.add(l.url));
}
export default function CreatorProfilePage({creatorId,onBack,onSelectCreator}){
  const [creator,setCreator]=useState(null),[similar,setSimilar]=useState([]),[error,setError]=useState('');
  useEffect(()=>{
    let live=true;setCreator(null);setSimilar([]);setError('');
    getCreator(creatorId).then(async r=>{
      if(!live)return;
      const c=r?.creator||r?.profile||r;setCreator(c);
      try{
        const s=await listCreators({category:c.category||c.creatorCategory,limit:5});
        if(live)setSimilar(rows(s,'creators','items','results','records').filter(x=>x.slug!==creatorId).slice(0,3));
      }catch{/* Related list is optional. */}
    }).catch(e=>{if(live)setError(e.message||'Creator unavailable');});
    return()=>{live=false;};
  },[creatorId]);
  const c=creator,links=creatorLinks(c);
  const name=c?.name||c?.fullName;
  const photo=safeImageUrl(c?.profileImageUrl||c?.profilePhotoUrl);
  return <main className="cr-root cr-profile cr-public-profile">
    <button className="cr-back" type="button" onClick={onBack}>← Back to Creators</button>
    {error?<p role="alert">{error}</p>:!c?<p role="status">Loading creator…</p>:<>
      <header>
        {photo?<img src={photo} alt={name}/>:<div className="cr-placeholder">{name?.[0]}</div>}
        <h1>{name}</h1>
        {c.title&&<p className="cr-profile-title">{c.title}</p>}
        <p>{c.category||c.creatorCategory}</p>
        {c.location&&<p>⌖ {c.location}</p>}
        {links.length>0&&<div className="cr-social">{links.map(l=><a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>)}</div>}
      </header>
      <section>
        <h3>About the creator</h3><p className="cr-profile-about">{c.about||c.shortBio}</p>
        {asList(c.expertise).length>0&&<><h3>Areas of expertise</h3><div className="cr-tags">{c.expertise.map(x=><span key={x}>{x}</span>)}</div></>}
        {c.experience&&<p>Experience: {c.experience}</p>}
        {asList(c.languages).length>0&&<p>Languages: {c.languages.join(', ')}</p>}
      </section>
      {asList(c.featuredContent).length>0&&<section><h3>Featured content</h3><div className="cr-public-portfolio">{c.featuredContent.map((item,i)=>{
        const url=safeWebUrl(item.url),thumbnail=safeImageUrl(item.thumbnailUrl);
        return <article key={item.id??i} className="cr-public-item">
          {thumbnail&&<img src={thumbnail} alt="" loading="lazy"/>}
          <div><strong>{item.title}</strong><small>{String(item.type||'').toLowerCase()}</small>{item.description&&<p>{item.description}</p>}{url&&<a href={url} target="_blank" rel="noopener noreferrer">View content ↗</a>}</div>
        </article>;
      })}</div></section>}
      {asList(c.gallery).some(itemImage)&&<section><h3>Photo gallery</h3><div className="cr-public-gallery">{c.gallery.filter(itemImage).map((item,i)=><img key={item.id??i} src={itemImage(item)} alt={item.alt||`Portfolio photo ${i+1}`} loading="lazy"/>)}</div></section>}
      {asList(c.achievements).length>0&&<section><h3>Achievements &amp; milestones</h3><div className="cr-public-portfolio">{c.achievements.slice().sort((a,b)=>Number(b.year)-Number(a.year)).map((item,i)=><article className="cr-public-item" key={item.id??i}><div><strong>{item.name}</strong><small>{item.year}</small>{item.description&&<p>{item.description}</p>}</div></article>)}</div></section>}
      {similar.length>0&&<section><h3>Explore similar creators</h3><div className="cr-grid cr-similar">{similar.map(x=><CreatorCard key={x.slug} creator={x} onSelect={onSelectCreator}/>)}</div></section>}
    </>}
  </main>;
}
