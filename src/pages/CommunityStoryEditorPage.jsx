import { useRef, useState, useEffect } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import { community, communityError, photoProblem, uploadCommunityPhoto } from "../api/communityApi";
import { getStoredAuthUser } from "../api/authApi";
import { AUDIENCES, DEFAULT_TOPICS, allowedAudience, clean, labelsOf, safePicture, unwrapStory } from "../utils/communityModel";
import { useCommunityQuery, usePhotoPreview } from "../components/community/useCommunity";
import { Problem, Loading, UploadBox } from "../components/community/CommunityCommon";
import "../styles/marketplaceCommunity.css";

function StoryForm({ record, membership, options, onBack, onSaved }) {
  const topics=labelsOf(options?.topics,DEFAULT_TOPICS).filter(x=>x.toLowerCase()!=="other");
  const user=getStoredAuthUser();
  const name=user?.fullName||user?.name||"";
  const existingTopic=record?.topic||"";
  const custom=Boolean(existingTopic&&!topics.includes(existingTopic));
  const [form,setForm]=useState(()=>({
    authorName:record?.authorName||(!record?.anonymous&&record?.author?.name)||name,
    title:record?.title||"", story:record?.body||"", topic:custom?"Other":existingTopic,
    customTopic:custom?existingTopic:"", audience:record?.audience||"EVERYONE", anonymous:Boolean(record?.anonymous)
  }));
  const [file,setFile]=useState(null),[removed,setRemoved]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState("");
  const preview=usePhotoPreview(file);
  const lock=useRef(false);
  const update=(key,value)=>{setForm(f=>({...f,[key]:value}));setError("");};
  const photo=preview||(!removed&&safePicture(record?.photoUrl))||"";
  const topic=clean(form.topic==="Other"?form.customTopic:form.topic);
  function choosePhoto(f){
    const problem=photoProblem(f,"STORY");
    if(problem){setError(problem);return;}
    setFile(f);setRemoved(false);setError("");
  }
  async function submit(e){
    e.preventDefault();
    if(lock.current)return;
    setError("");
    if(!topic){setError("Select a topic or enter your own.");return;}
    if(!clean(form.authorName)){setError("Enter your name.");return;}
    if(!clean(form.title)){setError("Enter a story title.");return;}
    if(clean(form.story).length<20){setError("Your story must contain at least 20 characters.");return;}
    if(!allowedAudience(form.audience,membership)&&form.audience!==record?.audience){setError("Choose an audience you belong to.");return;}
    lock.current=true;setBusy(true);
    try{
      const payload={authorName:clean(form.authorName),title:clean(form.title),story:clean(form.story),topic,audience:form.audience,anonymous:form.anonymous};
      if(file)payload.photoPathname=await uploadCommunityPhoto(file,"STORY");
      else if(removed&&record?.photoUrl)payload.photoPathname=null;
      if(record){
        const old={authorName:record.authorName??(!record.anonymous?record.author?.name:undefined),title:record.title,story:record.body,topic:record.topic,audience:record.audience,anonymous:Boolean(record.anonymous)};
        for(const key of Object.keys(old))if(payload[key]===old[key])delete payload[key];
      }
      const result=record?(Object.keys(payload).length?await community.editStory(record.id,payload):{story:record}):await community.createStory(payload);
      const id=unwrapStory(result)?.id||record?.id;
      onSaved(id);
    }catch(e){setError(communityError(e));}
    finally{lock.current=false;setBusy(false);}
  }
  return <form className="cm-story-form" onSubmit={submit} noValidate>
    <div className="cm-story-privacy">
      <div className="cm-audience-tabs" role="group" aria-label="Story audience">{AUDIENCES.map(([value,label])=>
        <button type="button" key={value} disabled={busy||(!allowedAudience(value,membership)&&value!==record?.audience)} title={!allowedAudience(value,membership)&&value!==record?.audience?"You must belong to this group to post to it":undefined} aria-pressed={form.audience===value} className={form.audience===value?"cm-audience-active":""} onClick={()=>update("audience",value)}>{label}</button>)}
      </div>
      <label className="cm-anonymous">Post anonymously <input type="checkbox" role="switch" checked={form.anonymous} disabled={busy} onChange={e=>update("anonymous",e.target.checked)}/><span className="cm-switch" aria-hidden="true"/></label>
    </div>
    <UploadBox compact purpose="STORY" preview={photo} onFile={choosePhoto} onRemove={()=>{setFile(null);setRemoved(true);}} disabled={busy}/>
    <fieldset disabled={busy} className="cm-topic-field"><legend>Select A Topic <span>*</span></legend><div className="cm-chips cm-topic-chips" role="group" aria-label="Story topic">{[...topics,"Other"].map(t=><button type="button" key={t} className={form.topic===t?"cm-chip cm-chip-selected":"cm-chip"} aria-pressed={form.topic===t} onClick={()=>update("topic",t)}>{t==="Other"&&<Plus size={17}/>} {t}</button>)}</div>
      {form.topic==="Other"&&<label className="cm-custom-topic">Your topic<input value={form.customTopic} onChange={e=>update("customTopic",e.target.value)} placeholder="Enter your own topic"/></label>}
    </fieldset>
    <div className="cm-story-form-row">
      <label>Your Name <span>*</span><input value={form.authorName} onChange={e=>update("authorName",e.target.value)} disabled={busy} autoComplete="name" placeholder="Enter your name"/></label>
      <label>Story Title <span>*</span><input value={form.title} onChange={e=>update("title",e.target.value)} disabled={busy} placeholder="Give your story a title"/></label>
    </div>
    {form.anonymous&&<p className="cm-muted cm-private-note">Your name is saved privately for you. Other readers will see Anonymous. Avoid including identifying information in the title, story or photo.</p>}
    <label>Your Story <span>*</span><textarea className="cm-story-body-input" value={form.story} onChange={e=>update("story",e.target.value)} disabled={busy} placeholder="Write a few lines, it doesn’t need to be polished"/></label>
    <Problem message={error}/>
    <button type="submit" className="cm-primary" disabled={busy}>{busy?"Saving…":record?"Save changes":"Continue"}</button>
    <button type="button" className="cm-outline cm-editor-cancel" disabled={busy} onClick={onBack}>Cancel</button>
  </form>;
}
export default function CommunityStoryEditorPage({storyId,onBack,onSaved}){
  const root=useRef(null);
  const options=useCommunityQuery("story-options",community.storyOptions);
  const home=useCommunityQuery("story-membership",community.home);
  const record=useCommunityQuery("edit:"+storyId,()=>community.story(storyId),Boolean(storyId));
  const story=storyId?unwrapStory(record.data):null;
  useEffect(()=>{root.current?.scrollIntoView({block:"start"});},[storyId]);
  const loading=options.loading||home.loading||(storyId&&record.loading);
  const failed=options.error||home.error||record.error;
  return <main ref={root} className="cm-story-editor cm-root">
    <button className="cm-back" type="button" onClick={onBack}><ArrowLeft size={17}/> Back</button>
    <h1>{storyId?"Edit your story":"Share your story"}</h1>
    <p className="cm-muted">Short stories from ships and from home. Read one on your watch, or write your own.</p>
    {loading?<Loading/>:failed?<Problem message={failed} retry={()=>{options.reload();home.reload();if(storyId)record.reload();}}/>:
      storyId&&(!story||story.isMine!==true)?<Problem message="You can only edit your own stories."/>:
      <StoryForm key={storyId||"new"} record={story} options={options.data} membership={home.data?.membership} onBack={onBack} onSaved={onSaved}/>}
  </main>;
}
