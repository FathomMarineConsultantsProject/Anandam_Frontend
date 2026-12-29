import { useEffect, useRef, useState } from "react";
import { ArrowLeft, CalendarDays, Globe, Users, Share2, Pencil, Trash2 } from "lucide-react";
import { community, communityError } from "../api/communityApi";
import { audienceLabel, dateLabel, shareUrl, storyAuthor, unwrapStory, safePicture } from "../utils/communityModel";
import { useCommunityQuery } from "../components/community/useCommunity";
import { Avatar, Photo, Loading, Problem, HeartButton } from "../components/community/CommunityCommon";
import "../styles/marketplaceCommunity.css";

export function StoryArticle({ story, publicView=false, onBack, onEdit, onDelete, onRefresh, refreshing=false }) {
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[copy,setCopy]=useState(""),[showLink,setShowLink]=useState(false);
  const lock=useRef(false);
  const own=!publicView&&story.isMine===true;
  const link=!publicView?shareUrl(story,window.location.origin):null;
  async function action(work,callback){
    if(lock.current)return;
    lock.current=true;setBusy(true);setError("");
    try{await work();callback?.();}
    catch(e){setError(communityError(e));}
    finally{lock.current=false;setBusy(false);}
  }
  async function share(){
    if(!link)return;
    setCopy("");setShowLink(true);
    try{await navigator.clipboard.writeText(link);setCopy("Link copied.");}
    catch{setCopy("Copy the link below to share this story.");}
  }
  return <article className="cm-reader-panel">
    <div className="cm-reader-toolbar">
      {onBack?<button type="button" className="cm-back" onClick={onBack}><ArrowLeft size={17}/> Back</button>:<span/>}
      <div className="cm-reader-actions">
        <span className="cm-audience-badge">{story.audience==="EVERYONE"?<Globe size={16}/>:<Users size={16}/>} {audienceLabel(story.audience)}</span>
        {link&&<button type="button" className="cm-outline" onClick={share}><Share2 size={17}/> Share</button>}
        {own&&<><button type="button" className="cm-outline" disabled={busy} onClick={onEdit}><Pencil size={17}/> Edit</button><button type="button" className="cm-outline cm-delete" disabled={busy} onClick={()=>{if(window.confirm("Delete this story? This cannot be undone."))action(()=>community.deleteStory(story.id),onDelete);}}><Trash2 size={18}/> Delete story</button></>}
      </div>
    </div>
    {showLink&&link&&<div className="cm-share-box"><label>Story link<input readOnly value={link} onFocus={e=>e.target.select()}/></label><button type="button" className="cm-outline" onClick={share}>Copy link</button><span role="status">{copy}</span></div>}
    <Problem message={error}/>
    {safePicture(story.photoUrl)&&<Photo src={story.photoUrl} alt={story.title||"Story cover"} eager className="cm-reader-cover"/>}
    <header className="cm-reader-heading"><h1>{story.title}</h1><div className="cm-reader-meta"><Avatar author={story.author} anonymous={story.anonymous}/><span>{storyAuthor(story)}</span>{story.createdAt&&<span className="cm-reader-date"><CalendarDays size={17}/> {dateLabel(story.createdAt)}</span>}{!publicView&&<HeartButton active={story.likedByMe} count={story.likesCount} disabled={busy||refreshing} label={story.likedByMe?"Unlike story":"Like story"} onClick={()=>action(()=>community.likeStory(story.id),onRefresh)}/>}</div></header>
    <div className="cm-reader-text">{String(story.body??"")}</div>
  </article>;
}
export default function CommunityStoryPage({storyId,onBack,onEdit}){
  const root=useRef(null);
  const query=useCommunityQuery("story:"+storyId,()=>community.story(storyId),Boolean(storyId));
  useEffect(()=>{root.current?.scrollIntoView({block:"start"});},[storyId]);
  const story=unwrapStory(query.data);
  return <main className="cm-reader cm-root" ref={root}>
    {query.loading&&!story?<Loading text="Loading story…"/>:query.error?<><button type="button" className="cm-back" onClick={onBack}><ArrowLeft size={17}/> Back</button><Problem message={query.error} retry={query.reload}/></>:story?<StoryArticle key={storyId} story={story} onBack={onBack} onEdit={onEdit} onDelete={onBack} onRefresh={query.reload} refreshing={query.loading}/>:<Problem message="Story unavailable."/>}
  </main>;
}
