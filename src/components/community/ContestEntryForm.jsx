import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { community, communityError, photoProblem, uploadCommunityPhoto } from "../../api/communityApi";
import { clean } from "../../utils/communityModel";
import { usePhotoPreview } from "./useCommunity";
import { Problem, UploadBox } from "./CommunityCommon";

export default function ContestEntryForm({ contest, categories, open, myCount, onSaved, name, sectionRef }) {
  const [file,setFile] = useState(null), [authorName,setAuthorName] = useState(name || ""), [title,setTitle] = useState(""), [category,setCategory] = useState(""), [allowInstagram,setAllowInstagram] = useState(false);
  const [error,setError]=useState(""), [busy,setBusy]=useState(false), [notice,setNotice]=useState("");
  const lock=useRef(false), preview=usePhotoPreview(file);
  const limit=contest?.entriesPerUser;
  const atLimit=Number.isFinite(Number(limit))&&limit!=null&&myCount!=null&&myCount>=Number(limit);
  function choosePhoto(f) { const problem=photoProblem(f,"ENTRY"); if(problem){setError(problem);return;}setFile(f);setError("");setNotice(""); }
  async function submit(event) {
    event.preventDefault();
    if(lock.current||!open||atLimit) return;
    setError("");setNotice("");
    if(!file){setError("Choose a photo to enter.");return;}
    if(!clean(authorName)&&!clean(name)){setError("Enter your name.");return;}
    if(!clean(title)){setError("Enter a title for your photo.");return;}
    if(!categories.includes(category)){setError("Select a category.");return;}
    lock.current=true;setBusy(true);
    try {
      const photoPathname=await uploadCommunityPhoto(file,"ENTRY");
      await community.enter({authorName:clean(authorName)||clean(name),title:clean(title),category,photoPathname,allowInstagram});
      setNotice("Your photo has been entered into the competition.");
      setFile(null);setTitle("");setCategory("");setAllowInstagram(false);
      onSaved();
    } catch(e){setError(communityError(e));}
    finally{lock.current=false;setBusy(false);}
  }
  return <section ref={sectionRef} id="community-enter-photo" className="cm-panel cm-entry-form">
    <header className="cm-section-heading"><h2>Enter a photo</h2><p>Share a moment from your voyage or from home.</p></header>
    {!open&&<p className="cm-muted">{contest?"This competition is not accepting entries right now.":"There is no active photo competition at the moment."}</p>}
    {atLimit&&<p role="status" className="cm-muted">You have reached your entry limit for this competition.</p>}
    <form onSubmit={submit} className="cm-entry-form-grid" noValidate>
      <UploadBox preview={preview} onFile={choosePhoto} onRemove={()=>setFile(null)} disabled={busy||!open||atLimit}/>
      <div className="cm-entry-fields">
        <label>Your Name<input value={authorName} onChange={e=>setAuthorName(e.target.value)} autoComplete="name" placeholder="Enter your name" disabled={busy||!open||atLimit}/></label>
        <label>Title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Give your photo a title" disabled={busy||!open||atLimit}/></label>
        <div className="cm-field-label">Category</div>
        <div className="cm-chips" role="group" aria-label="Photo category">{categories.map(c=><button type="button" key={c} className={category===c?"cm-chip cm-chip-selected":"cm-chip"} aria-pressed={category===c} disabled={busy||!open||atLimit} onClick={()=>{setCategory(c);setError("");}}>{c==="Other"&&<Plus size={14}/>} {c}</button>)}</div>
        <button type="submit" className="cm-primary cm-submit-entry" disabled={busy||!open||atLimit}>{busy?"Submitting…":"Submit entry"}</button>
        <label className="cm-consent"><input type="checkbox" checked={allowInstagram} onChange={e=>setAllowInstagram(e.target.checked)} disabled={busy||!open||atLimit}/><span>You retain the copyright to your photos. With your permission, we may share your entries on Instagram using #AnandumSeaLens, with full credit to you.</span></label>
        <Problem message={error}/>{notice&&<p className="cm-success" role="status">{notice}</p>}
      </div>
    </form>
  </section>;
}
