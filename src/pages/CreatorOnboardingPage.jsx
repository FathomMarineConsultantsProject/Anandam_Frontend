import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronsRight, MapPin } from "lucide-react";
import * as auth from "../api/authApi";
import {
  getMyCreator, saveMyCreator, submitMyCreator, addFeatured, updateFeatured, deleteFeatured,
  addAchievement, updateAchievement, deleteAchievement, deleteGalleryPhoto,
  uploadCreatorPhoto, photoProblem, creatorErrorCode, missingCreatorFields,
} from "../api/creatorOnboardingApi";
import {
  CATEGORY_LABELS, EXPERIENCE_LABELS, EXPERTISE_SUGGESTIONS, LANGUAGES, SOCIALS, STEP_FIELDS,
  changedFields, initialStep, validateStep, readCreatorState, optionRows, safeWebUrl,
  isPublished, fieldStep, CONTENT_TYPES,
} from "../utils/creatorProfileModel";
import {
  Field, Tags, ProfileAvatar, ReviewSection, ReviewValue, ReadTags, PortfolioRow,
  PhotoGrid, SocialIcon, SafeAnchor,
} from "../components/creators/CreatorOnboardingFields";
import CreatorPortfolioStep from "../components/creators/CreatorPortfolioStep";
import backgroundWave from "../assets/landing/about-wave.png";
import "../styles/creator-onboarding.css";

const LABELS=["Basic details","Creator details","Online presence","Review & submit"];
const SUBTITLES=[
  "Tell us a little about yourself.",
  "Tell us what you create and what makes your work unique.",
  "Showcase your work and help the community discover your journey.",
  "Review your information before submitting your creator profile.",
];
const stepKeys=Object.values(STEP_FIELDS).flat();
const message=(e,fallback)=>e?.message||fallback;

export default function CreatorOnboardingPage({initial, mode="onboarding", onPublished}) {
  const navigate=useNavigate();
  const [server,setServer]=useState(initial),[draft,setDraft]=useState(initial.fields);
  const [step,setStep]=useState(()=>initialStep(initial,mode==="profile"));
  const [errors,setErrors]=useState({}),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const [editor,setEditor]=useState(null),[focusSection,setFocusSection]=useState(""),[returnToReview,setReturnToReview]=useState(false);
  const [syncRequired,setSyncRequired]=useState(false);
  const lock=useRef(false), photoInput=useRef(null), top=useRef(null);
  const published=isPublished(server.record);
  const categories=optionRows(server.options.categories,CATEGORY_LABELS);
  const experience=optionRows(server.options.experienceRanges||server.options.experience,EXPERIENCE_LABELS);
  const languageOptions=optionRows(server.options.languages,LANGUAGES).map(x=>x.label);
  const expertiseOptions=optionRows(server.options.expertise,EXPERTISE_SUGGESTIONS).map(x=>x.label);
  const categoryLabel=categories.find(x=>x.value===draft.creatorCategory)?.label||draft.creatorCategory;
  const experienceLabel=experience.find(x=>x.value===draft.experience)?.label||draft.experience;
  const dirtyKeys=()=>stepKeys.filter(k=>JSON.stringify(draft[k])!==JSON.stringify(server.fields[k]));
  function change(key,value){
    setDraft(old=>({...old,[key]:value}));
    setErrors(old=>{const next={...old};delete next[key];if(key==="extraLinks")Object.keys(next).filter(k=>k.startsWith("extra")).forEach(k=>delete next[k]);return next;});
    setError("");
  }
  function go(to,section=""){
    setStep(to);setFocusSection(section);setError("");setErrors({});
    top.current?.scrollIntoView({block:"start",behavior:"auto"});
  }
  function correction(to,section=""){setReturnToReview(true);go(to,section);}
  async function run(work) {
    if(lock.current)return false;
    lock.current=true;setBusy(true);setError("");
    try{await work();return true;}
    catch(e){setError(message(e,"Something went wrong. Please try again."));return false;}
    finally{lock.current=false;setBusy(false);}
  }
  async function refresh(preserveKeys=[]) {
    try{
      const next=readCreatorState(await getMyCreator());
      setServer(next);
      setDraft(prev=>({...next.fields,...Object.fromEntries(preserveKeys.map(k=>[k,prev[k]]))}));
      setSyncRequired(false);
      return next;
    }catch(e){
      setSyncRequired(true);
      throw new Error("Could not refresh your saved profile. Reload the saved details before making another change.");
    }
  }
  async function persistStep(n) {
    const patch=changedFields(n,draft,server.fields);
    if(!Object.keys(patch).length)return;
    const preserve=dirtyKeys().filter(k=>!(k in patch));
    await saveMyCreator(patch);
    await refresh(preserve);
  }
  async function next(){
    if(editor){setError("Save or cancel the item you are editing before continuing.");return;}
    const validation=validateStep(step,draft);
    if(Object.keys(validation).length){setErrors(validation);if(step===3)setFocusSection("social");return;}
    await run(async()=>{await persistStep(step);go(returnToReview?4:step+1);setReturnToReview(false);});
  }
  function back(){
    if(editor&&!window.confirm("Discard the unsaved portfolio item?"))return;
    setEditor(null);
    if(returnToReview){setReturnToReview(false);go(4);return;}
    if(step>1){go(step-1);return;}
    // Keep the authenticated account intact, rather than returning to signed-out signup.
    if(window.confirm("Leave profile setup? Saved details will be available when you return."))navigate("/dashboard");
  }
  async function skip(){
    if((editor||dirtyKeys().some(k=>STEP_FIELDS[3].includes(k)))&&!window.confirm("Skip this step and discard unsaved online-presence changes? Already saved portfolio items are kept."))return;
    setEditor(null);setDraft(prev=>({...prev,...Object.fromEntries(STEP_FIELDS[3].map(k=>[k,server.fields[k]]))}));
    setReturnToReview(false);go(4);
  }
  async function uploadProfile(file) {
    if(!file)return;
    const problem=photoProblem(file,"PROFILE_IMAGE");
    if(problem){setErrors(prev=>({...prev,profileImageUrl:problem}));return;}
    await run(async()=>{
      await uploadCreatorPhoto(file,"PROFILE_IMAGE");
      await refresh(dirtyKeys());setErrors(prev=>({...prev,profileImageUrl:""}));
    });
  }
  async function uploadGallery(files) {
    if(!files.length)return;
    if(files.length+draft.gallery.length>12){setError("You can upload up to 12 gallery photos.");return;}
    const invalid=files.find(file=>photoProblem(file,"GALLERY"));
    if(invalid){setError(photoProblem(invalid,"GALLERY"));return;}
    await run(async()=>{
      const preserve=dirtyKeys();
      let failure;
      // Sequential tickets + confirmation avoid racing the gallery limit.
      try{for(const file of files)await uploadCreatorPhoto(file,"GALLERY");}
      catch(e){failure=e;}
      await refresh(preserve);
      if(failure)throw failure;
    });
  }
  async function saveItem(item){
    if(!item)return;
    const f=item.fields,e={};
    let body;
    if(item.kind==="featured"){
      if(!f.title.trim())e.title="Enter a title.";
      if(!optionRows(server.options.contentTypes,CONTENT_TYPES).some(x=>x.value===f.type))e.type="Select a valid content type.";
      if(!safeWebUrl(f.url))e.url="Enter a valid web address.";
      body={title:f.title.trim(),type:f.type,url:safeWebUrl(f.url),description:f.description.trim()};
    }else{
      const year=Number(f.year);
      if(!f.name.trim())e.name="Enter an achievement name.";
      if(!Number.isInteger(year)||year<1950||year>new Date().getFullYear())e.year=`Enter a year from 1950 to ${new Date().getFullYear()}.`;
      body={name:f.name.trim(),year,description:f.description.trim()};
    }
    if(Object.keys(e).length)return {errors:e};
    const success=await run(async()=>{
      const preserve=dirtyKeys();
      if(item.kind==="featured")await (item.id==null?addFeatured(body):updateFeatured(item.id,body));
      else await (item.id==null?addAchievement(body):updateAchievement(item.id,body));
      setEditor(null); // The mutation was accepted; never re-add if refresh fails.
      await refresh(preserve);
    });
    return {success};
  }
  async function removeItem(kind,id){
    if(id==null||!window.confirm("Remove this item from your profile?"))return;
    await run(async()=>{await (kind==="featured"?deleteFeatured(id):deleteAchievement(id));await refresh(dirtyKeys());});
  }
  async function removePhoto(id){
    if(id==null||!window.confirm("Remove this photo from your gallery?"))return;
    await run(async()=>{await deleteGalleryPhoto(id);await refresh(dirtyKeys());});
  }
  async function submit(){
    for(const n of [1,2,3]){
      const validation=validateStep(n,draft);
      if(Object.keys(validation).length){go(n,n===3?"social":"");setReturnToReview(true);setErrors(validation);return;}
    }
    await run(async()=>{
      // Persist any edits remaining after back navigation. PATCH only changed fields.
      const patch=Object.assign({},...[1,2,3].map(n=>changedFields(n,draft,server.fields)));
      if(Object.keys(patch).length){await saveMyCreator(patch);await refresh();}
      try{if(!(mode==="profile"&&published))await submitMyCreator();}
      catch(e){
        const missing=missingCreatorFields(e);
        if(creatorErrorCode(e)==="PROFILE_INCOMPLETE"||missing.length){
          const target=fieldStep(missing);go(target);setReturnToReview(true);
          setError(missing.length?"Complete these required fields: "+missing.map(x=>typeof x==="object"?(x.field||x.key||"Required field"):x).join(", ")+".":"Complete all required details before publishing.");
          return;
        }
        throw e;
      }
      // Only mark the existing practitioner onboarding cache complete after the
      // authenticated creator submit succeeds. No role or subtype is written locally.
      const old=auth.getStoredPractitionerOnboarding?.()||{};
      auth.updateStoredPractitionerOnboarding?.({...old,completed:true});
      window.dispatchEvent(new Event("anandam:profile-updated"));
      onPublished?.();
      navigate(mode==="profile"?"/dashboard":"/welcome",{replace:true});
    });
  }

  const disabled=busy||syncRequired;
  const input=(key,extra={})=>({value:draft[key],onChange:e=>change(key,e.target.value),disabled,...extra});
  return <main className="co-page" ref={top}>
    <img src={backgroundWave} alt="" aria-hidden="true" className="co-background"/>
    <div className="co-card" aria-busy={busy}>
      <header className="co-heading"><h1>{mode==="profile"&&published?"Your creator profile":"Create your creator profile"}</h1><p>{SUBTITLES[step-1]}</p></header>
      <ol className="co-progress" aria-label="Creator onboarding progress">{LABELS.map((label,i)=><li key={label} className={i+1<=step?"co-step-done":""} aria-current={i+1===step?"step":undefined}><span className="co-step-circle">{i+1}</span><span className="co-step-label">{label}</span>{i<3&&<ChevronsRight className="co-progress-arrow" size={21} aria-hidden="true"/>}</li>)}</ol>
      {error&&<div className="co-error" role="alert">{error}</div>}
      {syncRequired&&<button type="button" className="co-button co-button--secondary co-refresh" disabled={busy} onClick={()=>run(()=>refresh(dirtyKeys()))}>Reload saved details</button>}
      <fieldset className="co-fieldset" disabled={disabled}>
      {step===1&&<div className="co-basic">
        <div className="co-upload-row">
          <input ref={photoInput} type="file" className="co-file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const file=e.target.files?.[0];e.target.value="";uploadProfile(file);}}/>
          <button type="button" className="co-avatar-button" onClick={()=>photoInput.current?.click()} aria-label={draft.profileImageUrl?"Replace profile photo":"Upload profile photo"}><ProfileAvatar src={draft.profileImageUrl} name={draft.fullName}/></button>
          <div><button type="button" className="co-photo-title" onClick={()=>photoInput.current?.click()}>{draft.profileImageUrl?"Change profile photo":"Upload profile photo"}</button><p>Choose a clear photo of yourself. JPG, PNG or WebP, up to 5 MB.</p>{errors.profileImageUrl&&<span role="alert" className="co-field-error">{errors.profileImageUrl}</span>}</div>
        </div>
        <div className="co-grid co-basic-grid">
          <Field label="Full Name" required error={errors.fullName}>{p=><input {...p} {...input("fullName",{maxLength:100,autoComplete:"name",placeholder:"Enter your full name"})}/>}</Field>
          <Field label="Phone Number" required error={errors.phone}>{p=><input {...p} {...input("phone",{type:"tel",autoComplete:"tel",placeholder:"e.g. +91 98765 43210"})}/>}</Field>
          <Field label="Email" required help="Your account email is private.">{p=><input {...p} type="email" value={draft.email} readOnly aria-readonly="true"/>}</Field>
          <Field label="Location" required error={errors.location}>{p=><div className="co-input-icon"><MapPin size={18} aria-hidden="true"/><input {...p} {...input("location",{maxLength:120,placeholder:"e.g. Dubai"})}/></div>}</Field>
          <Tags wide label="Languages You Speak" required values={draft.languages} onChange={v=>change("languages",v)} options={languageOptions} placeholder="Search & select" error={errors.languages} disabled={disabled}/>
          <Field wide label="About You" required error={errors.about}>{p=><textarea {...p} {...input("about",{rows:5,maxLength:3000,placeholder:"Tell the community who you are and what inspires you to create"})}/>}</Field>
        </div>
      </div>}
      {step===2&&<div className="co-grid co-details-grid">
        <Field label="Creator Category" required error={errors.creatorCategory}>{p=><select {...p} {...input("creatorCategory")}><option value="">Search & select a category</option>{categories.map(c=><option key={c.value} value={c.value}>{c.label}</option>)}</select>}</Field>
        <Field label="Creator Title" required error={errors.title}>{p=><input {...p} {...input("title",{maxLength:100,placeholder:"e.g. Travel Photographer & Visual Storyteller"})}/>}</Field>
        <Tags label="Areas Of Expertise" required values={draft.expertise} onChange={v=>change("expertise",v)} options={expertiseOptions} placeholder="Search or type to enter" error={errors.expertise} disabled={disabled}/>
        <Field label="Years Of Experience (optional)">{p=><select {...p} {...input("experience")}><option value="">Select years of experience</option>{experience.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select>}</Field>
      </div>}
      {step===3&&<CreatorPortfolioStep key={focusSection||"portfolio"} draft={draft} change={change} errors={errors} options={server.options} busy={disabled} editor={editor} setEditor={setEditor} saveItem={saveItem} removeItem={removeItem} uploadGallery={uploadGallery} removePhoto={removePhoto} focusSection={focusSection}/>}
      {step===4&&<>
        <div className="co-step-heading"><h2>Review your details</h2><p>Make sure everything is correct. You can edit any section before submitting.</p></div>
        <ReviewSection title="Basic details" onEdit={()=>correction(1)}>
          <div className="co-review-profile"><ProfileAvatar src={draft.profileImageUrl} name={draft.fullName}/><div><h3>{draft.fullName||"Your name"}</h3><p>{draft.profileImageUrl?"Profile photo added":"Profile photo required"}</p></div></div>
          <div className="co-grid co-review-grid">
            <ReviewValue label="Full Name">{draft.fullName}</ReviewValue><ReviewValue label="Phone Number" privateField>{draft.phone}</ReviewValue>
            <ReviewValue label="Email" privateField>{draft.email}</ReviewValue><ReviewValue label="Location">{draft.location}</ReviewValue>
            <ReviewValue label="Languages You Speak" wide><ReadTags values={draft.languages}/></ReviewValue>
            <ReviewValue label="About You" wide>{draft.about}</ReviewValue>
          </div>
        </ReviewSection>
        <ReviewSection title="Creator details" onEdit={()=>correction(2)}>
          <div className="co-grid co-review-grid"><ReviewValue label="Creator Category">{categoryLabel}</ReviewValue><ReviewValue label="Creator Title">{draft.title}</ReviewValue><ReviewValue label="Areas Of Expertise"><ReadTags values={draft.expertise}/></ReviewValue><ReviewValue label="Years Of Experience">{experienceLabel}</ReviewValue></div>
        </ReviewSection>
        <ReviewSection title="Social media links" onEdit={()=>correction(3,"social")}>
          {[...SOCIALS.filter(s=>draft[s.key]).map(s=>({...s,url:draft[s.key]})),...draft.extraLinks].length?
          [...SOCIALS.filter(s=>draft[s.key]).map(s=>({...s,url:draft[s.key]})),...draft.extraLinks].map((item,i)=><div className="co-review-social" key={i}><SocialIcon name={item.key}/><div><b>{item.label}</b><SafeAnchor url={item.url}/></div></div>):<p className="co-empty">No social media links added.</p>}
        </ReviewSection>
        <ReviewSection title="Featured content" onEdit={()=>correction(3,"featured")}>{draft.featuredContent.length?draft.featuredContent.map(x=><PortfolioRow key={x.id} item={x}/>):<p className="co-empty">No featured content added.</p>}</ReviewSection>
        <ReviewSection title="Photo gallery" onEdit={()=>correction(3,"gallery")}>{draft.gallery.length?<PhotoGrid photos={draft.gallery} onDelete={removePhoto} disabled={disabled}/>:<p className="co-empty">No gallery photos added.</p>}</ReviewSection>
        <ReviewSection title="Achievements & milestones" onEdit={()=>correction(3,"achievement")}>{draft.achievements.length?draft.achievements.slice().sort((a,b)=>Number(b.year)-Number(a.year)).map(x=><PortfolioRow key={x.id} item={x} kind="achievement"/>):<p className="co-empty">No achievements added.</p>}</ReviewSection>
      </>}
      </fieldset>
      {busy&&<div className="co-busy" role="status">Saving your details…</div>}
      <footer className={`co-footer${step===3||step===4?" co-footer--border":""}`}>
        <button type="button" disabled={disabled} className="co-button co-button--secondary" onClick={back}><ChevronLeft size={15}/> Back</button>
        <div className="co-footer__right">{step===3&&<button type="button" disabled={disabled} className="co-skip" onClick={skip}>Skip for now</button>}
          <button type="button" className="co-button" disabled={disabled} onClick={step===4?submit:next}>{busy?"Saving…":step===4?(mode==="profile"&&published?"Save profile":"Submit profile"):"Continue"}</button>
        </div>
      </footer>
    </div>
  </main>;
}
