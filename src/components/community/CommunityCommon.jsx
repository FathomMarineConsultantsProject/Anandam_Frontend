import { Camera, Image as ImageIcon, UserRound, X, ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { useRef } from "react";
import { safePicture } from "../../utils/communityModel";

// User may add the four original Figma illustrations without changing code.
const assets = import.meta.glob("../../assets/community/*.{png,jpg,jpeg,webp}", { eager: true, query: "?url", import: "default" });
export const artwork = (file) => assets[`../../assets/community/${file}`] || null;
export function Photo({ src, alt = "", className = "", eager = false, local = false }) {
  const url = local ? src : safePicture(src);
  return url ? <img src={url} alt={alt} className={className} loading={eager ? "eager" : "lazy"} /> : <div className={`cm-image-empty ${className}`} aria-label={alt || "Photo unavailable"}><ImageIcon size={30} strokeWidth={1.25} aria-hidden="true" /></div>;
}
export function Avatar({ author, anonymous = false }) {
  const url = !anonymous && safePicture(author?.avatarUrl || author?.profileImageUrl || author?.photoUrl);
  return url ? <img src={url} className="cm-avatar" alt="" /> : <span className="cm-avatar cm-avatar-empty" aria-hidden="true"><UserRound size={18} /></span>;
}
export function Problem({ message, retry }) { return message ? <div role="alert" className="cm-error">{message}{retry && <button type="button" onClick={retry}>Retry</button>}</div> : null; }
export function Loading({ text = "Loading…" }) { return <p className="cm-loading" role="status">{text}</p>; }
export function HeartButton({ active, count, disabled, onClick, label }) {
  return <button type="button" className={`cm-heart${active ? " cm-heart-active" : ""}`} aria-pressed={Boolean(active)} aria-label={label} title={label} disabled={disabled} onClick={onClick}><Heart size={21} strokeWidth={1.55} fill={active ? "currentColor" : "none"}/><span>{count ?? 0}</span></button>;
}
export function Pagination({ page, hasNext, loading, setPage }) {
  if (page === 1 && !hasNext) return null;
  return <div className="cm-pagination"><button type="button" className="cm-outline" disabled={loading || page<=1} onClick={() => setPage(page-1)}><ChevronLeft size={16}/> Previous</button><span>Page {page}</span><button type="button" className="cm-outline" disabled={loading || !hasNext} onClick={() => setPage(page+1)}>Next <ChevronRight size={16}/></button></div>;
}
export function UploadBox({ preview, onFile, onRemove, disabled, compact = false, purpose = "ENTRY" }) {
  const input = useRef(null);
  const text = purpose === "ENTRY" ? "JPG, PNG or WebP, up to 10 MB." : "JPG, PNG or WebP, up to 5 MB.";
  return <div className={`cm-upload${compact ? " cm-upload-compact" : ""}`}>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="cm-file-input" disabled={disabled} onChange={e => { const f = e.target.files?.[0]; e.target.value=""; if (f) onFile(f); }} />
    <button type="button" className="cm-upload-button" disabled={disabled} onClick={() => input.current?.click()} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!disabled&&e.dataTransfer.files?.[0])onFile(e.dataTransfer.files[0]);}} aria-label={preview ? "Change photo" : "Upload photo"}>
      {preview ? <img src={preview} alt="Selected photo preview"/> : <span className="cm-upload-icon"><ImageIcon size={compact?42:54} strokeWidth={1.5}/></span>}
      {!compact&&!preview&&<span>Drop Your Image Here Or <b>Browse</b></span>}
      {!compact&&!preview&&<small>{text}</small>}
    </button>
    {compact&&<div><button type="button" className="cm-upload-title" disabled={disabled} onClick={()=>input.current?.click()}>{preview?"Change your photo":"Upload your photo"}</button><small>Choose a photo for your story. {text}</small></div>}
    {preview&&onRemove&&<button type="button" className="cm-remove-photo" aria-label="Remove photo" disabled={disabled} onClick={onRemove}><X size={17}/></button>}
  </div>;
}
export function HeroPlaceholder({ family = false }) {
  return <div className={`cm-hero-placeholder${family?" cm-family-placeholder":""}`} aria-hidden="true"><Camera size={family?48:35} strokeWidth={1.2}/></div>;
}
