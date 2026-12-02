import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowLeft, Bold, CalendarDays, Check, ChevronDown, Clock3, Eye, Heart, ImagePlus,
  Italic, Link2, List, ListOrdered, MapPin, Plus, Search, Star, Trash2, Underline, Upload, X,
} from "lucide-react";
import { experiencesApi } from "../api/experiencesApi";
import { getStoredAuthUser } from "../api/authApi";
import "../styles/marketplaceExperiences.css";

const marketplaceIllustrations = import.meta.glob(
  "../assets/marketplace/main page illustrations/*.{png,jpg,jpeg,webp}",
  { eager: true, query: "?url", import: "default" }
);
const hero = Object.entries(marketplaceIllustrations).find(([name]) => /experien/i.test(name))?.[1];
const currencyChoices = ["INR", "USD", "EUR", "GBP", "SGD", "AED", "AUD"];
const tags = ["All", "Counselling", "Sleep & fatigue", "Mindfulness", "Fitness", "Nutrition", "Family & partners", "Peer circles", "Programmes", "Spa & recovery", "Talks & chats"];
const emptyVisit = { authorName: "", placeVisited: "", city: "", visitType: "DAY_VISIT", reasonForVisit: "", timeSpent: "", currency: "INR", amountSpent: "", rating: null, title: "", body: "" };
const dateString = (text) => text ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(text)) : "";
const cost = (value, currency) => { if (value === null || value === undefined || value === "") return "Not specified"; try { return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 0 }).format(Number(value)); } catch { return `${currency} ${value}`; } };
const shortText = (text, limit = 100) => String(text || "").replace(/[#*_\[\]]/g, "").slice(0, limit);
const srcOf = (obj) => obj?.url || obj?.previewUrl || null;

// Tiny safe Markdown presentation: we intentionally DO NOT inject arbitrary HTML.
// The toolbar writes markdown and this renderer creates only React elements.
function inlineMarkdown(text) {
  const re = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  return String(text || "").split(re).filter(Boolean).map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("__") && part.endsWith("__")) return <u key={i}>{part.slice(2, -2)}</u>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={i}>{part.slice(1, -1)}</em>;
    const match = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
    if (match) return <a key={i} href={match[2]} target="_blank" rel="noopener noreferrer nofollow">{match[1]}</a>;
    return <span key={i}>{part}</span>;
  });
}
function StoryBody({ text }) {
  return <div className="ae-story-copy">{String(text || "").split(/\n{2,}/).filter(Boolean).map((part, i) => {
    const line = part.trim();
    if (line.startsWith("## ")) return <h3 key={i}>{inlineMarkdown(line.slice(3))}</h3>;
    if (line.startsWith("# ")) return <h2 key={i}>{inlineMarkdown(line.slice(2))}</h2>;
    if (/^[-*] /m.test(line)) return <ul key={i}>{line.split("\n").filter(Boolean).map((item, j) => <li key={j}>{inlineMarkdown(item.replace(/^[-*] /, ""))}</li>)}</ul>;
    if (/^\d+\. /m.test(line)) return <ol key={i}>{line.split("\n").filter(Boolean).map((item, j) => <li key={j}>{inlineMarkdown(item.replace(/^\d+\. /, ""))}</li>)}</ol>;
    return <p key={i}>{inlineMarkdown(line)}</p>;
  })}</div>;
}
function Stars({ value = 0, onChange, editable = false }) {
  return <div className="ae-stars" aria-label={`${value || 0} out of 5 stars`}>{[1,2,3,4,5].map(n => editable ? <button key={n} type="button" aria-label={`Rate ${n} out of 5`} onClick={() => onChange(n)} className={n <= value ? "selected" : ""}><Star size={22} fill={n <= value ? "currentColor" : "none"}/></button> : <Star key={n} size={15} className={n <= value ? "selected" : ""} fill={n <= value ? "currentColor" : "none"}/>)}</div>;
}
function Field({ label, children, required = false, note, className = "" }) {
  return <label className={`ae-field ${className}`}><span>{label}{required && <b> *</b>}</span>{children}{note && <small>{note}</small>}</label>;
}
function Story({ story, onBack, onLike, loadingLike, preview = false }) {
  const pictures = story.photos || [];
  return <div className="ae-reader-wrap">
    <button type="button" className="ae-back" onClick={onBack}><ArrowLeft size={16}/> Back</button>
    <article className="ae-reader">
      <div className="ae-story-heading"><h1>{story.title || "Untitled experience"}</h1>{story.rating && <span className="ae-rating"><Star size={18} fill="currentColor" /> {Number(story.rating).toFixed(1)}</span>}</div>
      <div className="ae-story-subline"><span><CalendarDays size={16}/> {dateString(story.publishedAt || story.createdAt) || "Preview"}</span>
        <button type="button" className={`ae-like ${story.likedByMe ? "is-liked" : ""}`} disabled={preview || loadingLike || story.isMine} onClick={onLike} title={story.isMine ? "You cannot like your own experience" : "Like this experience"}><Heart size={17} fill={story.likedByMe ? "currentColor" : "none"}/> {story.likesCount ?? 0} Likes</button>
      </div>
      <div className="ae-author-line">{story.authorPhotoUrl ? <img src={story.authorPhotoUrl} alt="Author"/> : <span className="ae-author-fallback">{(story.authorName || "A").charAt(0).toUpperCase()}</span>}<span>By <strong>{story.authorName}</strong></span></div>
      <div className="ae-story-meta"><span><MapPin size={15}/> <strong>{story.placeVisited}</strong>{story.city ? ` · ${story.city}` : ""}</span><span><Clock3 size={15}/> {story.timeSpent}</span></div>
      {pictures.length ? <div className={`ae-photo-layout ${pictures.length === 1 ? "single" : ""}`}>
        <img className="ae-photo-main" src={srcOf(pictures[0])} alt={`${story.placeVisited} experience`} />
        {pictures.length > 1 && <div className="ae-photo-side">{pictures.slice(1).map((photo, i) => <img key={photo.id || i} src={srcOf(photo)} alt={`Experience ${i+2}`} />)}</div>}
      </div> : <div className="ae-photo-empty"><ImagePlus size={30}/><p>Experience photos will appear here</p></div>}
      <StoryBody text={story.body}/>
      <div className="ae-bottom-facts"><div><strong>Why I visited</strong><p>{story.reasonForVisit}</p></div><div><strong>What I paid</strong><p>{cost(story.amountSpent, story.currency)}</p></div><div><strong>Type of visit</strong><p>{story.visitType === "OVERNIGHT_STAY" ? "Overnight stay" : "Day visit"}</p></div></div>
    </article>
  </div>;
}
function Toolbar({ editorRef, value, setValue, onImage }) {
  const wrap = (prefix, suffix = prefix) => {
    const area = editorRef.current; if (!area) return;
    const start = area.selectionStart, end = area.selectionEnd;
    const selected = value.slice(start, end) || "text";
    const next = value.slice(0, start) + prefix + selected + suffix + value.slice(end);
    setValue(next);
    requestAnimationFrame(() => { area.focus(); area.setSelectionRange(start + prefix.length, start + prefix.length + selected.length); });
  };
  const add = (prefix) => {
    const area = editorRef.current; const pos = area?.selectionStart ?? value.length;
    const next = value.slice(0, pos) + `${pos ? "\n\n" : ""}${prefix} ` + value.slice(pos);
    setValue(next); requestAnimationFrame(() => area?.focus());
  };
  const addLink = () => { const url = window.prompt("Paste the https:// link:"); if (url && /^https?:\/\//i.test(url)) wrap("[", `](${url})`); };
  return <div className="ae-toolbar" aria-label="Story formatting tools">
    <button type="button" title="Bold" onClick={() => wrap("**")}><Bold size={18}/></button>
    <button type="button" title="Italic" onClick={() => wrap("*")}><Italic size={18}/></button>
    <button type="button" title="Underline" onClick={() => wrap("__")}><Underline size={18}/></button>
    <span className="ae-tool-separator"/>
    <button type="button" title="Bulleted list" onClick={() => add("- ")}><List size={18}/></button>
    <button type="button" title="Numbered list" onClick={() => add("1.")}><ListOrdered size={18}/></button>
    <span className="ae-tool-separator"/>
    <button type="button" title="Insert link" onClick={addLink}><Link2 size={18}/></button>
    <button type="button" title="Add experience image" onClick={onImage}><ImagePlus size={18}/></button>
    <span className="ae-tool-separator"/>
    <button type="button" title="Large heading" onClick={() => add("#")}><b className="ae-heading-symbol">T</b></button>
    <button type="button" title="Subheading" onClick={() => add("##")}><span className="ae-heading-symbol sm">T</span></button>
  </div>;
}
function Editor({ id, start, onReturn, onPublished }) {
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState({ ...emptyVisit, ...start });
  const [storyId, setStoryId] = useState(id || null);
  const [storedPhotos, setStoredPhotos] = useState(start?.photos || []);
  const [avatarFile, setAvatarFile] = useState(null);
  const [previewAvatar, setPreviewAvatar] = useState("");
  const [uploadFiles, setUploadFiles] = useState([]);
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(!!id && !start);
  const editRef = useRef(null), inputRef = useRef(null), avatarRef = useRef(null);
  const user = getStoredAuthUser();
  useEffect(() => { if (!draft.authorName && user?.fullName) setDraft(curr => ({...curr, authorName: user.fullName})); }, [user?.fullName]);
  useEffect(() => {
    if (!id || start) return;
    let cancelled = false;
    experiencesApi.one(id).then(r => { if (!cancelled) { setDraft({ ...emptyVisit, ...r.experience, amountSpent: r.experience.amountSpent ?? "" }); setStoredPhotos(r.experience.photos || []); setStoryId(id); } })
      .catch(e => { if (!cancelled) setError(e.message); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id]);
  useEffect(() => {
    if (!avatarFile) return;
    const url = URL.createObjectURL(avatarFile); setPreviewAvatar(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const change = (name, value) => setDraft(v => ({ ...v, [name]: value }));
  function filesChosen(fileList) {
    const files = Array.from(fileList || []);
    const available = 4 - storedPhotos.length - uploadFiles.length;
    if (files.length > available) { setError("You can upload up to 4 experience photos."); return; }
    if (files.some(f => !["image/jpeg", "image/png", "image/webp"].includes(f.type) || f.size > 5*1024*1024 || !f.size)) {
      setError("Use JPG, PNG or WebP, maximum 5 MB per image."); return;
    }
    setUploadFiles(old => [...old, ...files.map(file => ({ file, previewUrl: URL.createObjectURL(file), id: crypto.randomUUID?.() || `${Date.now()}-${file.name}` }))]); setError("");
  }
  async function stepOne(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const data = { ...draft, title: draft.title || "", body: draft.body || "", amountSpent: draft.amountSpent === "" ? null : Number(draft.amountSpent) };
      const result = storyId ? await experiencesApi.update(storyId, data) : await experiencesApi.create(data);
      setStoryId(result.experience.id);
      if (avatarFile) {
        const uploaded = await experiencesApi.upload(result.experience.id, avatarFile, "AUTHOR");
        change("authorPhotoUrl", uploaded.image.url);
        setAvatarFile(null);
        setPreviewAvatar("");
      }
      setStep(2);
    } catch (e) { setError(e.message || "Unable to save your visit."); } finally { setSaving(false); }
  }
  async function saveAll(publish = false) {
    if (!storyId) { setError("Complete Step 1 first."); setStep(1); return; }
    if (!draft.title?.trim() || !draft.body?.trim()) { setError("Give your experience a title and story before continuing."); setPreview(false); return; }
    setSaving(true); setError(""); setSuccess("");
    try {
      await experiencesApi.update(storyId, { title: draft.title, body: draft.body });
      // Remove each successfully uploaded file from the pending queue immediately.
      // If the third upload fails, retrying won't duplicate the first two.
      for (const row of [...uploadFiles]) {
        const uploaded = await experiencesApi.upload(storyId, row.file, "GALLERY");
        setStoredPhotos(old => [...old, uploaded.image]);
        setUploadFiles(old => old.filter(item => item.id !== row.id));
      }
      if (publish) {
        const published = await experiencesApi.publish(storyId);
        onPublished(published.experience.id);
      } else setSuccess("Saved as a draft. You can continue editing or publish when ready.");
    } catch (e) { setError(e.message || "Unable to save your story."); } finally { setSaving(false); }
  }
  async function removePhoto(photo) {
    if (!storyId || saving) return;
    if (!window.confirm("Remove this photo?")) return;
    setSaving(true); setError("");
    try { await experiencesApi.deletePhoto(storyId, photo.id); setStoredPhotos(old => old.filter(p => p.id !== photo.id)); }
    catch (e) { setError(e.message); } finally { setSaving(false); }
  }
  const previewPhotos = [...storedPhotos, ...uploadFiles.map(row => ({ id: row.id, url: row.previewUrl }))];
  if (loading) return <div className="ae-wizard"><p>Loading your saved experience…</p></div>;
  if (preview) return <div className="ae-preview"><div className="ae-preview-controls"><strong>Preview — not published</strong><button type="button" onClick={() => setPreview(false)}>Back to editor</button><button type="button" className="ae-primary" disabled={saving} onClick={() => saveAll(true)}>{saving ? "Publishing…" : "Publish experience"}</button></div><Story preview story={{...draft, photos:previewPhotos, authorPhotoUrl:previewAvatar || draft.authorPhotoUrl, isMine:true}} onBack={() => setPreview(false)} /></div>;
  return <div className="ae-wizard">
    <button className="ae-back" type="button" onClick={onReturn}><ArrowLeft size={17}/> Back</button>
    <div className="ae-editor-top"><div><h1>Share an experience</h1><p>Explore wellness stays and find practitioners who support your wellbeing</p></div>{step === 2 && <div className="ae-top-actions"><button type="button" className="ae-outline" onClick={() => { setError(""); setPreview(true); }}><Eye size={16}/> Preview</button><button type="button" className="ae-primary" disabled={saving} onClick={() => saveAll(true)}>{saving ? "Publishing…" : "Publish experience"}</button></div>}</div>
    {error && <p className="ae-error" role="alert">{error}</p>}
    {success && <p className="ae-success" role="status">{success}</p>}
    {step === 1 ? <form className="ae-visit-panel" onSubmit={stepOne}>
      <p className="ae-step-caption">Step 1</p><h2>About your visit</h2>
      <div className="ae-avatar-chooser"><button type="button" onClick={() => avatarRef.current?.click()} aria-label="Upload your photo">{previewAvatar || draft.authorPhotoUrl ? <img src={previewAvatar || draft.authorPhotoUrl} alt="Profile preview"/> : <ImagePlus size={38}/>}</button><div><strong>Upload your photo</strong><p>Choose a clear photo of yourself. JPG or PNG, up to 5 MB. Optional.</p></div><input ref={avatarRef} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { const f = e.target.files?.[0]; if (f) { if(f.size > 5*1024*1024) setError("Photo must be 5 MB or smaller."); else setAvatarFile(f); } e.target.value = ""; }}/></div>
      <div className="ae-form-grid">
        <Field label="Your Name" required><input required value={draft.authorName} placeholder="e.g. John Doe" maxLength={100} onChange={e=>change("authorName",e.target.value)}/></Field>
        <Field label="Place Visited" required><input required value={draft.placeVisited} placeholder="Search for a place or enter its name" maxLength={180} onChange={e=>change("placeVisited",e.target.value)}/></Field>
        <Field label="City" required><input required value={draft.city} placeholder="e.g. New Delhi" maxLength={120} onChange={e=>change("city",e.target.value)}/></Field>
        <Field label="Visit Type" required><span className="ae-radios"><label><input type="radio" name="visit-type" checked={draft.visitType === "DAY_VISIT"} onChange={()=>change("visitType","DAY_VISIT")}/> Day visit</label><label><input type="radio" name="visit-type" checked={draft.visitType === "OVERNIGHT_STAY"} onChange={()=>change("visitType","OVERNIGHT_STAY")}/> Overnight stay</label></span></Field>
        <Field label="Reason For Your Visit" required><input required value={draft.reasonForVisit} placeholder="Afternoon tea or a spa visit" maxLength={500} onChange={e=>change("reasonForVisit",e.target.value)}/></Field>
        <Field label="Time Spent" required><input required value={draft.timeSpent} placeholder="e.g. 2 hours or 3 nights" maxLength={80} onChange={e=>change("timeSpent",e.target.value)}/></Field>
        <Field label="Currency"><select value={draft.currency} onChange={e=>change("currency",e.target.value)}>{currencyChoices.map(c=><option key={c} value={c}>{c}</option>)}</select></Field>
        <Field label="Amount Spent" required><input type="number" min="0" step="0.01" required value={draft.amountSpent} placeholder="e.g. 2,500" onChange={e=>change("amountSpent",e.target.value)}/></Field>
      </div>
      <Field label="Select A Rating"><Stars editable value={draft.rating || 0} onChange={v=>change("rating",v)}/></Field>
      <div className="ae-form-footer"><button disabled={saving} type="submit" className="ae-primary">{saving ? "Saving…" : "Continue"}</button></div>
    </form> : <div className="ae-story-editor"><p className="ae-step-caption">Step 2</p>
      <div className="ae-editor-frame"><Toolbar editorRef={editRef} value={draft.body} setValue={value=>change("body",value)} onImage={()=>inputRef.current?.click()}/>
        <input className="ae-editor-title" value={draft.title} onChange={e=>change("title",e.target.value)} placeholder="Give your experience a title" maxLength={200} aria-label="Experience title"/>
        <textarea className="ae-editor-body" ref={editRef} value={draft.body} onChange={e=>change("body",e.target.value)} placeholder="Start writing about your experience…" maxLength={30000} aria-label="Experience story"/>
      </div>
      <div className="ae-uploads"><div className="ae-upload-header"><div><h3>Add photos of your experience</h3><p>Up to 4 photos, JPG, PNG or WebP, 5 MB each. Your first photo will be the main cover.</p></div><button type="button" className="ae-outline" disabled={storedPhotos.length + uploadFiles.length >= 4} onClick={()=>inputRef.current?.click()}><Upload size={16}/> Add photos</button></div>
        <input ref={inputRef} type="file" hidden multiple accept="image/jpeg,image/png,image/webp" onChange={e=>{filesChosen(e.target.files);e.target.value="";}}/>
        <div className="ae-upload-grid">{[0,1,2,3].map(i=>{const item=previewPhotos[i];const pending=uploadFiles.find(v=>v.id===item?.id);return <div className={`ae-photo-upload ${item ? "has-image" : ""}`} key={i}>
          {item ? <><img src={srcOf(item)} alt={`Photo ${i+1}`}/><button type="button" aria-label={`Remove photo ${i+1}`} disabled={saving} onClick={()=> pending ? setUploadFiles(old=>old.filter(p=>p.id!==pending.id)) : removePhoto(item)}><X size={17}/></button>{i===0&&<span>Cover</span>}</> : <button type="button" onClick={()=>inputRef.current?.click()}><Plus size={23}/><small>Add photo</small></button>}
        </div>})}</div>
      </div>
      <div className="ae-editor-footer"><button type="button" className="ae-outline" onClick={()=>{setError("");setStep(1);}}>Back</button><span className="ae-grow"/><button type="button" className="ae-outline" disabled={saving} onClick={()=>saveAll(false)}>{saving?"Saving…":"Save draft"}</button><button type="button" className="ae-primary" disabled={saving} onClick={()=>saveAll(true)}>{saving?"Publishing…":"Publish experience"}</button></div>
    </div>}
  </div>;
}
function ExperienceCards({ rows, onOpen, onEdit, onDelete, mineMode = false, busy = false }) {
  return <div className="ae-cards">{rows.map(item=><article key={item.id} className="ae-card">
    <button type="button" className="ae-card-photo" onClick={()=>onOpen(item)}>{item.photos?.[0]?.url ? <img src={item.photos[0].url} alt={item.placeVisited}/> : <div className="ae-no-image"><ImagePlus size={30}/></div>}</button>
    <div className="ae-card-body"><button type="button" className="ae-card-title" onClick={()=>onOpen(item)}>{item.title || "Untitled draft"}</button><div className="ae-card-rating">{item.rating && <><Star fill="currentColor" size={14}/> {item.rating.toFixed?.(1) || item.rating}</>}<span className="ae-status">{mineMode && item.status !== "PUBLISHED" ? "Draft" : item.city}</span></div><small>{item.placeVisited}</small><p>{shortText(item.reasonForVisit, 86)}</p><div className="ae-card-foot"><span>{cost(item.amountSpent, item.currency)}</span><span><Heart size={13}/> {item.likesCount || 0}</span></div>
      {mineMode && <div className="ae-card-actions"><button type="button" onClick={()=>onEdit(item)}>Edit</button><button type="button" disabled={busy} onClick={()=>onDelete(item)}><Trash2 size={14}/> Delete</button></div>}
    </div></article>)}</div>;
}
export default function MarketplaceExperiencesPage({ embedded = false }) {
  const [params, setParams] = useSearchParams();
  const viewMode = params.get("experience") || "list";
  const id = params.get("id");
  const [stories, setStories] = useState([]), [mine, setMine] = useState([]);
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [publicLoadError, setPublicLoadError] = useState("");
  const [mineLoadError, setMineLoadError] = useState("");
  const [query, setQuery] = useState(""), [search, setSearch] = useState(""), [category, setCategory] = useState("All"), [showMine, setShowMine] = useState(false);
  const [page, setPage] = useState(1), [totalPages, setTotalPages] = useState(1);
  const [retry, setRetry] = useState(0);
  const go = useCallback((mode, storyId = null) => {
    const next = new URLSearchParams(params);next.set("tab", "experiences");
    if (!mode || mode === "list") {next.delete("experience");next.delete("id");}
    else {next.set("experience",mode);if(storyId)next.set("id",storyId);else next.delete("id");}
    setParams(next);window.scrollTo({top:0,behavior:"smooth"});
  },[params,setParams]);
  useEffect(() => {
    if (viewMode !== "list") return;
    let active = true; setLoading(true); setError(""); setPublicLoadError(""); setMineLoadError("");
    // Discover and My stories must remain usable independently if one API fails.
    Promise.allSettled([
      experiencesApi.list({page,limit:15,search:search || (category === "All"?"":category)}),
      experiencesApi.mine(),
    ]).then(([publicResult, ownResult]) => {
      if (!active) return;
      if (publicResult.status === "fulfilled") {
        const a = publicResult.value;
        setStories(a.experiences || []);
        setTotalPages(a.pagination?.totalPages || 1);
      } else {
        setStories([]);
        setPublicLoadError(publicResult.reason?.message || "Unable to load published stories.");
      }
      if (ownResult.status === "fulfilled") {
        setMine(ownResult.value.experiences || []);
      } else {
        setMine([]);
        setMineLoadError(ownResult.reason?.message || "Unable to load your stories.");
      }
    }).finally(() => { if (active) setLoading(false); });
    return ()=>{active=false;};
  },[viewMode,page,search,category,retry]);
  useEffect(() => {
    if (viewMode !== "story" || !id) return;
    let active=true;setLoading(true);setError("");setStory(null);
    experiencesApi.one(id).then(r=>{if(active)setStory(r.experience);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
    return()=>{active=false;};
  },[viewMode,id]);
  const deleteStory = async item => {if(!window.confirm(`Delete "${item.title || "this experience"}"? This cannot be undone.`))return;setBusy(true);setError("");try{await experiencesApi.remove(item.id);setRetry(n=>n+1);}catch(e){setError(e.message);}finally{setBusy(false);}};
  const likeStory = async () => {if(!story||story.isMine)return;setBusy(true);try{const result=await experiencesApi.like(story.id);setStory(old=>({...old,...result}));}catch(e){setError(e.message);}finally{setBusy(false);}};
  if (viewMode === "create" || viewMode === "edit") return <Editor key={id || "new"} id={viewMode==="edit"?id:null} start={viewMode==="edit"?mine.find(s=>s.id===id):null} onReturn={()=>go("list")} onPublished={storyId=>go("story",storyId)}/>;
  if (viewMode === "story") return loading ? <div className="ae-loading">Loading experience…</div> : error ? <div className="ae-error">{error}<button type="button" onClick={()=>go("list")}>Back to experiences</button></div> : story ? <><Story story={story} onBack={()=>go("list")} onLike={likeStory} loadingLike={busy}/>{error && <p className="ae-error">{error}</p>}</> : null;
  const activeError = error || (showMine ? mineLoadError : publicLoadError);
  return <div className="ae-marketplace">
    {!embedded && <div className="ae-market-top"><div><h1>Experiences</h1><p>Real moments shared by the Anandum community.</p></div><button type="button" className="ae-host-button" onClick={()=>go("create")}> <Plus size={17}/> Host An Experience</button></div>}
    <form className="ae-search-bar" onSubmit={e=>{e.preventDefault();setPage(1);setSearch(query);}}><div><strong>Where</strong><input value={query} placeholder="Search experiences and places" onChange={e=>setQuery(e.target.value)} aria-label="Search experiences"/></div><div className="ae-search-info"><strong>When</strong><span>Explore any time</span></div><div className="ae-search-info"><strong>Who</strong><span>Everyone</span></div><button className="ae-search-submit" type="submit" aria-label="Search"><Search size={20}/></button></form>
    <div className="ae-hero">{hero ? <img src={hero} alt="Wellness experiences"/> : <div className="ae-hero-fallback"><span>Explore more. Feel more. Share more.</span></div>}</div>
    <div className="ae-category-row">{tags.map(tag=><button type="button" key={tag} className={category===tag?"active":""} onClick={()=>{setCategory(tag);setPage(1);}}>{tag}</button>)}</div>
    <div className="ae-section-title"><div><h2>{showMine?"My experiences":"Shared experiences"}</h2><p>{showMine?"Your drafts and published stories":"Stories from people who've been there"}</p></div><div className="ae-switcher"><button className={!showMine?"active":""} onClick={()=>setShowMine(false)} type="button">Discover</button><button className={showMine?"active":""} type="button" onClick={()=>setShowMine(true)}>My stories ({mine.length})</button></div></div>
    {activeError && <div className="ae-error ae-api-status" role="alert"><div>{activeError}</div><button type="button" className="ae-outline" onClick={()=>setRetry(n=>n+1)}>Retry loading</button></div>}
    {loading ? <p className="ae-loading">Loading experiences…</p> : (showMine ? mine : stories).length ?
      <ExperienceCards rows={showMine?mine:stories} onOpen={item=>go("story",item.id)} onEdit={item=>go("edit",item.id)} onDelete={deleteStory} busy={busy} mineMode={showMine}/> :
      activeError ? <div className="ae-api-unavailable" role="status"><ImagePlus size={30}/><h3>Experiences cannot be loaded right now</h3><p>Retry after the backend database connection is restored. Your existing entries have not been deleted.</p></div> :
      <div className="ae-empty"><ImagePlus size={37}/><h3>{showMine?"You haven't shared an experience yet":"No published experiences yet"}</h3><p>{showMine?"Create a story and optionally add up to four photos.":"Community experiences will appear here as soon as people publish them."}</p><button type="button" className="ae-primary" onClick={()=>go("create")}>Share an experience</button></div>}
    {!showMine && totalPages > 1 && <div className="ae-pagination"><button type="button" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} of {totalPages}</span><button type="button" disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}>Next</button></div>}
    <section className="ae-host-cta"><div><small>Host on ANANDUM</small><h2>Run a gym, spa or walk near a port?<br/>Welcome the crews who pass through.</h2><p>Ships tie up, crew need practical wellness options ashore. Share what you experienced so the next crew can choose with confidence.</p><button className="ae-primary" type="button" onClick={()=>go("create")}>Share your experience</button></div><ul><li>Share visits during approved shore leave windows</li><li>Tell crews what the place is really like</li><li>Include what you paid in the local currency</li><li>Add up to four photographs from your visit</li><li>Help the next crew discover a worthwhile experience</li></ul></section>
  </div>;
}
