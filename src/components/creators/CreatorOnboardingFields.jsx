import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Plus, X, Pencil, Trash2, Image as ImageIcon, Video, FileText, Mic, FolderOpen, Link as LinkIcon, Award, Globe, Instagram, Youtube, Facebook } from "lucide-react";
import { itemImage, safeWebUrl, safeImageUrl, uniqueTags } from "../../utils/creatorProfileModel";
export const typeLabel = t => String(t || "OTHER").toLowerCase().replace(/^./,c=>c.toUpperCase());
const icons={VIDEO:Video,ARTICLE:FileText,PODCAST:Mic,PROJECT:FolderOpen,OTHER:LinkIcon};
const socialIcons={instagramUrl:Instagram,youtubeUrl:Youtube,facebookUrl:Facebook,websiteUrl:Globe};
export function SocialIcon({name}) {
  const Icon = socialIcons[name] || LinkIcon;
  return <span className={`co-social-icon co-social-icon--${name}`}><Icon size={18} aria-hidden="true"/></span>;
}
export function Field({label,required=false,error,children,wide=false,help}) {
  const id=useId();
  return <div className={`co-field${wide?" co-wide":""}`}>
    <label htmlFor={id}>{label}{required&&<span className="co-required"> *</span>}</label>
    {children({id,"aria-invalid":Boolean(error),"aria-describedby":error?`${id}-error`:help?`${id}-help`:undefined})}
    {error?<span className="co-field-error" id={`${id}-error`} role="alert">{error}</span>:help&&<small id={`${id}-help`}>{help}</small>}
  </div>;
}
export function Tags({label,values,onChange,options,placeholder,required,error,disabled,wide=false}) {
  const [search,setSearch]=useState(""),[open,setOpen]=useState(false);
  const id=useId();
  const suggestions=options.filter(x=>!values.some(v=>v.toLowerCase()===x.toLowerCase())&&x.toLowerCase().includes(search.toLowerCase())).slice(0,14);
  const custom=search.trim()&&!values.some(v=>v.toLowerCase()===search.trim().toLowerCase())&&!suggestions.some(x=>x.toLowerCase()===search.trim().toLowerCase());
  function add(v){if(values.length<10){onChange(uniqueTags([...values,v]));setSearch("");setOpen(false);}}
  return <div className={`co-field co-tags-field${wide?" co-wide":""}`}>
    <label htmlFor={id}>{label}{required&&<span className="co-required"> *</span>}</label>
    <div className={`co-tags-input${error?" co-invalid":""}`} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen(false);}}>
      {values.map(v=><span className="co-chip" key={v}>{v}<button type="button" disabled={disabled} aria-label={`Remove ${v}`} onClick={()=>onChange(values.filter(x=>x!==v))}><X size={12}/></button></span>)}
      <input id={id} value={search} placeholder={values.length? "Add another":placeholder} disabled={disabled||values.length>=10}
        aria-invalid={Boolean(error)} aria-expanded={open} aria-controls={`${id}-options`}
        onFocus={()=>setOpen(true)} onChange={e=>{setSearch(e.target.value);setOpen(true);}}
        onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();if(search.trim())add(suggestions.find(x=>x.toLowerCase()===search.trim().toLowerCase())||search.trim());}if(e.key==="Escape")setOpen(false);}}/>
      <button type="button" aria-label="Toggle suggestions" disabled={disabled||values.length>=10} aria-expanded={open} onClick={()=>setOpen(v=>!v)}><ChevronDown size={16}/></button>
      {open&&values.length<10&&<div className="co-tag-options" id={`${id}-options`}>
        {suggestions.map(v=><button type="button" key={v} onClick={()=>add(v)}>{v}</button>)}
        {custom&&<button type="button" onClick={()=>add(search.trim())}><Plus size={14}/> Add “{search.trim()}”</button>}
        {!suggestions.length&&!custom&&<small>No matching options</small>}
      </div>}
    </div>
    {error&&<span className="co-field-error" role="alert">{error}</span>}
  </div>;
}
export function Accordion({title,subtitle,count,open,onToggle,children}) {
  const id=useId();
  return <section className="co-accordion">
    <button type="button" className="co-accordion__header" onClick={onToggle} aria-expanded={open} aria-controls={id}>
      <span><strong>{title}</strong><small>{subtitle}</small></span>
      <span className="co-accordion__state">{count>0&&<span className="co-count">{count} added</span>}{open?<ChevronUp size={17}/>:<ChevronDown size={17}/>}</span>
    </button>
    {open&&<div className="co-accordion__body" id={id}>{children}</div>}
  </section>;
}
export function SafeAnchor({url,children}) {
  const safe=safeWebUrl(url);
  return safe?<a href={safe} target="_blank" rel="noopener noreferrer">{children||url}</a>:<span>{children||url}</span>;
}
export function PortfolioRow({item,kind,onEdit,onDelete,disabled=false}) {
  const Icon=kind==="achievement"?Award:icons[item.type]||LinkIcon;
  return <div className="co-portfolio-row">
    <span className={`co-item-icon${kind==="achievement"?" co-item-icon--award":""}`}><Icon size={19} aria-hidden="true"/></span>
    <div className="co-item-copy">
      <strong>{kind==="achievement"?item.name:item.title}</strong>
      <div className="co-item-meta">{kind==="achievement"?item.year:<>{typeLabel(item.type)} · <SafeAnchor url={item.url}/></>}</div>
      {item.description&&<p>{item.description}</p>}
    </div>
    {(onEdit||onDelete)&&<div className="co-row-actions">
      {onEdit&&<button type="button" aria-label="Edit item" disabled={disabled} onClick={onEdit}><Pencil size={16}/></button>}
      {onDelete&&<button type="button" aria-label="Delete item" disabled={disabled} onClick={onDelete}><Trash2 size={16}/></button>}
    </div>}
  </div>;
}
export function PhotoGrid({photos,onDelete,disabled=false}) {
  return <div className="co-gallery-grid">{photos.map((photo,i)=><div className="co-gallery-tile" key={photo.id??i}>
    {itemImage(photo)?<img src={itemImage(photo)} alt={photo.alt||`Portfolio photo ${i+1}`} loading="lazy"/>:<div className="co-photo-placeholder"><ImageIcon size={28}/></div>}
    {onDelete&&<button type="button" className="co-photo-remove" disabled={disabled||photo.id==null} aria-label={`Remove photo ${i+1}`} onClick={()=>onDelete(photo.id)}><Trash2 size={15}/></button>}
  </div>)}</div>;
}
export function ProfileAvatar({src,name,className=""}) {
  const safe=safeImageUrl(src);
  return safe?<img className={`co-avatar ${className}`} src={safe} alt={name||"Creator profile"}/>:<span className={`co-avatar co-avatar--empty ${className}`}><ImageIcon size={42} aria-hidden="true"/></span>;
}
export function ReviewSection({title,onEdit,children}) {
  return <section className="co-review-section"><div className="co-review-heading"><h3>{title}</h3><button type="button" onClick={onEdit}><Pencil size={14}/> Edit</button></div>{children}</section>;
}
export function ReviewValue({label,children,privateField=false,wide=false}) {
  return <div className={wide?"co-wide":undefined}><b>{label} {privateField&&<small>Private</small>}</b><div className="co-review-value">{children||"Not added"}</div></div>;
}
export function ReadTags({values}) {
  return values.length?<div className="co-read-tags">{values.map(x=><span className="co-chip" key={x}>{x}</span>)}</div>:<span>Not added</span>;
}
