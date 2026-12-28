import { useRef, useState } from "react";
import { Plus, Trash2, UploadCloud } from "lucide-react";
import { Accordion, Field, PortfolioRow, PhotoGrid, SocialIcon } from "./CreatorOnboardingFields";
import { CONTENT_TYPES, SOCIALS, optionRows } from "../../utils/creatorProfileModel";

export default function CreatorPortfolioStep({draft,change,errors,options,busy,editor,setEditor,saveItem,removeItem,uploadGallery,removePhoto,focusSection}) {
  const [open,setOpen] = useState(()=>({social:true,featured:!!draft.featuredContent.length,gallery:!!draft.gallery.length,achievement:!!draft.achievements.length,...(focusSection?{[focusSection]:true}:{})}));
  const galleryInput=useRef(null);
  const [itemErrors,setItemErrors]=useState({});
  const toggle=key=>setOpen(prev=>({...prev,[key]:!prev[key]}));
  const types=optionRows(options.contentTypes,CONTENT_TYPES);
  const countLinks=SOCIALS.filter(({key})=>draft[key].trim()).length+draft.extraLinks.filter(x=>x.label.trim()&&x.url.trim()).length;
  function openEditor(kind,item) {
    setItemErrors({});
    setEditor({kind,id:item?.id??null,fields:kind==="featured"?{title:item?.title??"",type:item?.type??types[0]?.value??"VIDEO",url:item?.url??"",description:item?.description??""}:{name:item?.name??"",year:item?.year??String(new Date().getFullYear()),description:item?.description??""}});
    setOpen(prev=>({...prev,[kind]:true}));
  }
  const updateEditor=(key,value)=>{setEditor(prev=>({...prev,fields:{...prev.fields,[key]:value}}));setItemErrors(prev=>({...prev,[key]:""}));};
  async function commitEditor() {
    const result=await saveItem(editor);
    if(result?.errors)setItemErrors(result.errors);
  }
  const canEdit=!busy&&!editor;
  function itemForm(kind) {
    if(editor?.kind!==kind)return null;
    const current=editor.fields;
    return <div className="co-item-editor">
      <div className="co-grid">
        <Field label={kind==="featured"?"Content title":"Achievement name"} required error={itemErrors[kind==="featured"?"title":"name"]}>{props=><input {...props} value={current[kind==="featured"?"title":"name"]} onChange={e=>updateEditor(kind==="featured"?"title":"name",e.target.value)} placeholder={kind==="featured"?"e.g. My latest project":"e.g. Photography award"} disabled={busy}/>}</Field>
        {kind==="featured"?<Field label="Content type" required error={itemErrors.type}>{props=><select {...props} value={current.type} onChange={e=>updateEditor("type",e.target.value)} disabled={busy}>{types.map(t=><option key={t.value} value={t.value}>{t.label[0]+t.label.slice(1).toLowerCase()}</option>)}</select>}</Field>:
          <Field label="Year" required error={itemErrors.year}>{props=><input {...props} type="number" min="1950" max={new Date().getFullYear()} value={current.year} onChange={e=>updateEditor("year",e.target.value)} disabled={busy}/>}</Field>}
        {kind==="featured"&&<Field wide label="Content URL" required error={itemErrors.url}>{props=><input {...props} type="text" inputMode="url" placeholder="https://example.com/my-work" value={current.url} onChange={e=>updateEditor("url",e.target.value)} disabled={busy}/>}</Field>}
        <Field wide label="Description (optional)" error={itemErrors.description}>{props=><textarea {...props} rows={2} value={current.description} onChange={e=>updateEditor("description",e.target.value)} placeholder="Tell us a little about it" disabled={busy}/>}</Field>
      </div>
      <div className="co-editor-actions"><button type="button" className="co-button co-button--secondary" disabled={busy} onClick={()=>{setEditor(null);setItemErrors({});}}>Cancel</button><button type="button" className="co-button" disabled={busy} onClick={commitEditor}>{busy?"Saving…":editor.id!=null?"Save changes":kind==="featured"?"Add content":"Add achievement"}</button></div>
    </div>;
  }
  return <>
    <div className="co-step-heading"><h2>Your online presence &amp; portfolio</h2><p>Everything here is optional. You can add or update it later from your profile.</p></div>
    <div className="co-accordions">
      <Accordion title="Social media links" subtitle="Where people can follow your work" count={countLinks} open={open.social} onToggle={()=>toggle("social")}>
        {SOCIALS.map(({key,label})=><div className="co-social-field" key={key}><SocialIcon name={key}/><div><input aria-label={`${label} profile URL`} aria-invalid={Boolean(errors[key])} placeholder={label==="Website"?"Website URL":`${label} profile URL`} type="text" inputMode="url" value={draft[key]} disabled={busy} onChange={e=>change(key,e.target.value)}/>{errors[key]&&<span className="co-field-error" role="alert">{errors[key]}</span>}</div></div>)}
        {draft.extraLinks.map((item,i)=><div className="co-extra-link" key={i}><Field label="Link label" error={errors[`extraLabel${i}`]}>{props=><input {...props} value={item.label} placeholder="e.g. Vimeo" onChange={e=>change("extraLinks",draft.extraLinks.map((x,j)=>j===i?{...x,label:e.target.value}:x))} disabled={busy}/>}</Field><Field label="URL" error={errors[`extraUrl${i}`]}>{props=><input {...props} value={item.url} placeholder="https://..." inputMode="url" onChange={e=>change("extraLinks",draft.extraLinks.map((x,j)=>j===i?{...x,url:e.target.value}:x))} disabled={busy}/>}</Field><button type="button" className="co-icon-button" aria-label="Remove extra link" disabled={busy} onClick={()=>change("extraLinks",draft.extraLinks.filter((_,j)=>i!==j))}><Trash2 size={17}/></button></div>)}
        {errors.extraLinks&&<span className="co-field-error">{errors.extraLinks}</span>}
        <div className="co-add-line"><button type="button" disabled={busy||draft.extraLinks.length>=6} onClick={()=>change("extraLinks",[...draft.extraLinks,{label:"",url:""}])}><Plus size={16}/> Add link</button></div>
      </Accordion>
      <Accordion title="Featured content" subtitle="Videos, articles or projects you’re proud of" count={draft.featuredContent.length} open={open.featured} onToggle={()=>toggle("featured")}>
        {draft.featuredContent.map(x=><PortfolioRow key={x.id} item={x} disabled={!canEdit||x.id==null} onEdit={()=>openEditor("featured",x)} onDelete={()=>removeItem("featured",x.id)}/>)}
        {itemForm("featured")}
        <div className="co-add-line"><button type="button" disabled={!canEdit||draft.featuredContent.length>=12} onClick={()=>openEditor("featured")}><Plus size={16}/> Add featured content</button></div>
      </Accordion>
      <Accordion title="Photo gallery" subtitle="Images that show your work" count={draft.gallery.length} open={open.gallery} onToggle={()=>toggle("gallery")}>
        <input ref={galleryInput} className="co-file" type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{const files=Array.from(e.target.files||[]);e.target.value="";if(files.length)uploadGallery(files);}}/>
        <div className="co-drop" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(!busy&&draft.gallery.length<12)uploadGallery(Array.from(e.dataTransfer.files||[]));}}>
          <UploadCloud size={26}/><p>Drag &amp; drop photos or <button type="button" disabled={busy||draft.gallery.length>=12} onClick={()=>galleryInput.current?.click()}>Browse</button></p>
          <small>JPG, PNG or WebP, up to 10 MB each. {draft.gallery.length} of 12 added.</small>
        </div>
        <PhotoGrid photos={draft.gallery} onDelete={removePhoto} disabled={busy}/>
      </Accordion>
      <Accordion title="Achievements &amp; milestones" subtitle="Recognition and moments that shaped your journey" count={draft.achievements.length} open={open.achievement} onToggle={()=>toggle("achievement")}>
        {draft.achievements.slice().sort((a,b)=>Number(b.year)-Number(a.year)).map(x=><PortfolioRow key={x.id} item={x} kind="achievement" disabled={!canEdit||x.id==null} onEdit={()=>openEditor("achievement",x)} onDelete={()=>removeItem("achievement",x.id)}/>)}
        {itemForm("achievement")}
        <div className="co-add-line"><button type="button" disabled={!canEdit||draft.achievements.length>=20} onClick={()=>openEditor("achievement")}><Plus size={16}/> Add achievement</button></div>
      </Accordion>
    </div>
  </>;
}
