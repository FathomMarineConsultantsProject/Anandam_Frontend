import { useEffect, useRef, useState } from "react";
import { Camera, PartyPopper, Gift, Heart, ArrowUpRight, Trash2 } from "lucide-react";
import { community, communityError } from "../api/communityApi";
import { getStoredAuthUser } from "../api/authApi";
import { DEFAULT_CATEGORIES, labelsOf, listOf, pageInfo, timeLeft, countdownParts, contestOpen, number, dateLabel, storyAuthor } from "../utils/communityModel";
import { useCommunityQuery, useNow } from "../components/community/useCommunity";
import { artwork, Photo, Avatar, Problem, Loading, HeartButton, Pagination, HeroPlaceholder } from "../components/community/CommunityCommon";
import ContestEntryForm from "../components/community/ContestEntryForm";
import "../styles/marketplaceCommunity.css";

const CONTEST_PAGE_SIZE=9, STORY_PAGE_SIZE=6;

function Countdown({contest}) {
  const now=useNow(contest?.state!=="CLOSED");
  const remaining=timeLeft(contest,now);
  const parts=remaining===null?["—","—","—","—"]:countdownParts(remaining);
  return <div className="cm-countdown-wrap">
    {contest.state === "OPEN" && remaining!==0 && <div className="cm-countdown">{parts.map((value,i)=><div key={i}><b>{String(value).padStart(2,"0")}</b><span>{["days","hrs","Mins","Secs"][i]}</span></div>)}</div>}
    <p>{contest.state==="CLOSED"||remaining===0?"Competition closed":contest.state==="UPCOMING"?"Competition opens soon":`Closes ${dateLabel(contest.closesAt)}`}</p>
  </div>;
}
function Hero({contest,open,onEnter,onStories}) {
  const live=Boolean(contest&&(contest.state==="UPCOMING"||open));
  const images=["contest-mountain.webp","contest-wave.webp","contest-turtle.webp"].map(key=>artwork(key));
  const family=artwork("community-family.webp");
  return <section className={`cm-hero${live?" cm-hero-contest":""}`}>
    <div className="cm-hero-copy">
      {live&&<div className="cm-competition-badge"><Camera size={16}/> Photography Competition</div>}
      <h2>{live?contest.title:"Share Moments, Celebrate Life And Stay Connected"}</h2>
      {live?<><p>{[contest.subtitle,contest.prize].filter(Boolean).join(" ")}</p><Countdown contest={contest}/></>:<p>Capture memories, share experiences and celebrate meaningful occasions with the Anandüm community. Every story, photograph and shared moment brings us a little closer.</p>}
      <div className="cm-hero-actions"><button type="button" className="cm-primary" onClick={onEnter} disabled={!open}>Enter a photo</button><button type="button" className="cm-outline" onClick={onStories}>Read stories</button></div>
    </div>
    {live?<div className="cm-hero-collage">{images.map((image,i)=><div className={`cm-collage-tile cm-collage-${i}`} key={i}>{image?<Photo src={image} alt="" local eager/>:<HeroPlaceholder/>}</div>)}</div>:<div className="cm-family-art">{family?<Photo src={family} local eager alt="Family practising yoga together"/>:<HeroPlaceholder family/>}</div>}
  </section>;
}
function Celebrations({items,busy,onWish,onWithdraw}) {
  const [editing,setEditing]=useState(null),[message,setMessage]=useState("");
  return <section className="cm-panel cm-celebrations"><h3><PartyPopper size={23} color="#ba8c3a"/> Celebrations on board</h3>
    {!items.length&&<p className="cm-muted">No upcoming celebrations.</p>}
    {items.map((item,i)=>{
      const holiday=/christmas/i.test(item.title||"");
      const art=artwork(holiday?"celebration-christmas.webp":"celebration-seafarer.webp");
      const blue=/blue|sea/i.test(String(item.accent||item.kind||""))||(!holiday&&i%2===1);
      return <div key={item.id} className={`cm-celebration ${blue?"cm-celebration-blue":"cm-celebration-gold"}`}>
        <div className="cm-celebration-row"><div className="cm-celebration-photo">{art?<Photo src={art} local alt=""/>:<PartyPopper size={24} strokeWidth={1.5}/>}</div><div className="cm-celebration-copy"><strong>{item.title}</strong><p>{dateLabel(item.date,false)}{item.daysAway!=null&&` · ${Number(item.daysAway)===0?"Today":`in ${item.daysAway} days`}`}</p></div>
          <button type="button" className="cm-primary" disabled={busy} onClick={()=>{setEditing(editing===item.id?null:item.id);setMessage("");}}><Gift size={15}/>{item.wishedByMe?"Wishes sent":"Send wishes"}</button>
        </div>
        {editing===item.id&&<form className="cm-wish-form" onSubmit={async e=>{e.preventDefault();if(await onWish(item.id,message)){setEditing(null);setMessage("");}}}><label>Personal message (optional)<textarea value={message} maxLength={200} placeholder="Write a wish…" onChange={e=>setMessage(e.target.value)} disabled={busy}/></label><div className="cm-wish-actions">{item.wishedByMe&&<button type="button" className="cm-outline" disabled={busy} onClick={async()=>{if(await onWithdraw(item.id))setEditing(null);}}>Withdraw wish</button>}<button type="button" className="cm-outline" disabled={busy} onClick={()=>setEditing(null)}>Cancel</button><button type="submit" className="cm-primary" disabled={busy}>{item.wishedByMe?"Update wish":"Send wishes"}</button></div></form>}
      </div>;
    })}
  </section>;
}
function Leaderboard({entries,live}) {
  const max=Math.max(1,...entries.map(e=>number(e.votesCount)));
  return <div className="cm-panel cm-leaderboard"><h3><span className={live?"cm-live-dot":"cm-live-dot cm-live-off"}/> Leaderboard{live?" · Live":""}</h3>
    {!entries.length&&<p className="cm-muted">No entries on the leaderboard yet.</p>}
    {entries.map((e,i)=><div className="cm-ranking" key={e.entryId??e.id??i}><span className={`cm-rank cm-rank-${i+1}`}>{e.rank??i+1}</span><Photo src={e.photoUrl} alt={e.title||"Contest entry"}/><div className="cm-ranking-copy"><strong>{e.title} · {e.author?.name||"Member"}</strong><div className="cm-rank-track"><i style={{width:`${number(e.votesCount)/max*100}%`}}/></div></div><div className="cm-rank-count"><Heart fill="#e45b58" color="#e45b58" size={20}/><span>{number(e.votesCount)}</span></div></div>)}
  </div>;
}
function EntryCard({entry,open,remaining,busy,onVote}) {
  const disabled=busy||!open||entry.isMine||(!entry.votedByMe&&remaining===0);
  return <article className="cm-entry-card cm-card"><Photo src={entry.photoUrl} alt={entry.title||"Contest photo"}/><div className="cm-entry-card-body"><div className="cm-card-title-row"><h3>{entry.title}</h3><HeartButton active={entry.votedByMe} count={entry.votesCount} disabled={disabled} onClick={()=>onVote(entry)} label={entry.isMine?"You cannot vote for your own photo":entry.votedByMe?"Remove your vote":remaining===0?"No votes remaining":"Vote for this photo"}/></div><p>{entry.author?.name||"Member"}</p></div></article>;
}
function StoryCard({story,busy,onRead,onLike}) {
  return <article className="cm-story-card cm-card">
    <button type="button" className="cm-story-photo-button" onClick={()=>onRead(story.id)} aria-label={`Read ${story.title}`}><Photo src={story.photoUrl} alt={story.title||"Story photo"}/></button>
    <div className="cm-story-card-body"><div className="cm-card-title-row"><span className="cm-topic">{story.topic}</span><HeartButton active={story.likedByMe} count={story.likesCount} disabled={busy} label={story.likedByMe?"Unlike story":"Like story"} onClick={()=>onLike(story.id)}/></div><button type="button" className="cm-story-title" onClick={()=>onRead(story.id)}>{story.title}</button><p className="cm-excerpt">{story.excerpt}</p>
      <footer><Avatar author={story.author} anonymous={story.anonymous}/><div className="cm-author"><b>{storyAuthor(story)}</b><small>{story.readMinutes!=null?`${story.readMinutes} min read`:""}</small></div><button type="button" className="cm-text-link" onClick={()=>onRead(story.id)}>Read story <ArrowUpRight size={14}/></button></footer>
    </div>
  </article>;
}
export default function MarketplaceCommunityPage({onShareStory,onReadStory}) {
  const [category,setCategory]=useState(""),[entryPage,setEntryPage]=useState(1),[storyPage,setStoryPage]=useState(1),[onlyMine,setOnlyMine]=useState(false);
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const lock=useRef(false), entryRef=useRef(null),storiesRef=useRef(null);
  const home=useCommunityQuery("community-home",community.home);
  const hasHome=Boolean(home.data);
  const hasContest=Boolean(home.data?.contest);
  const contestId=home.data?.contest?.id;
  const details=useCommunityQuery(`contest:${contestId}`,community.contest,hasContest);
  const contest=hasContest?(details.code==="NO_CONTEST"?null:details.data?.contest??details.data??home.data?.contest):null;
  const clock=useNow(Boolean(contest));
  const open=contestOpen(contest,clock);
  const categories=labelsOf(contest?.categories,DEFAULT_CATEGORIES);
  const leaderboard=useCommunityQuery(`leaderboard:${contestId}`,()=>community.leaderboard(3),hasContest);
  const entries=useCommunityQuery(`entries:${contestId}:${category}:${entryPage}`,()=>community.entries({category,sort:"votes",page:entryPage,limit:CONTEST_PAGE_SIZE}),hasContest);
  const mine=useCommunityQuery(`my-entries:${contestId}`,community.myEntries,hasContest);
  const votes=useCommunityQuery(`my-votes:${contestId}`,community.myVotes,hasContest);
  const celebrations=useCommunityQuery("celebrations",community.celebrations,Boolean(home.data));
  const stories=useCommunityQuery(`stories:${storyPage}`,()=>community.stories({page:storyPage,limit:STORY_PAGE_SIZE}),Boolean(home.data));
  const grid=pageInfo(entries.data,entryPage,CONTEST_PAGE_SIZE);
  const storyGrid=pageInfo(stories.data,storyPage,STORY_PAGE_SIZE);
  const myRows=listOf(mine.data,"rows","entries");
  const topRows=listOf(leaderboard.data??contest?.leaderboard,"leaderboard","rows").slice(0,3);
  const wishRows=listOf(celebrations.data??home.data?.celebrations,"celebrations","rows");
  const storyRows=stories.data?storyGrid.rows:storyPage===1&&!stories.error?listOf(home.data?.stories,"stories","rows"):[];
  const remainingRaw=votes.data?.remaining??contest?.myVotes?.remaining;
  const remaining=remainingRaw==null?null:number(remainingRaw);
  const contestLoading=details.loading||leaderboard.loading||entries.loading||votes.loading;
  const scroll=(ref)=>ref.current?.scrollIntoView({behavior:"smooth",block:"start"});
  const refreshContest=()=>{details.reload();leaderboard.reload();entries.reload();mine.reload();votes.reload();};
  // Refresh live contest counts every 30 seconds, only while the tab is visible.
  useEffect(()=>{
    if(!hasContest)return;
    const timer=setInterval(()=>{if(document.visibilityState==="visible"&&!lock.current)refreshContest();},30000);
    return()=>clearInterval(timer);
    // Query reload functions operate on their current hook state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[hasContest,contestId,category,entryPage]);
  useEffect(()=>{
    const timer=setInterval(()=>{if(document.visibilityState==="visible"&&!lock.current){home.reload();celebrations.reload();}},60000);
    return()=>clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[hasHome]);
  useEffect(()=>{setCategory("");setEntryPage(1);setOnlyMine(false);},[contestId]);
  async function act(work,refresh,message="") {
    if(lock.current)return false;
    lock.current=true;setBusy(true);setError("");setNotice("");
    try{await work();refresh();if(message)setNotice(message);return true;}
    catch(e){setError(communityError(e));return false;}
    finally{lock.current=false;setBusy(false);}
  }
  function vote(entry){
    if(!open||entry.isMine||contestLoading||(!entry.votedByMe&&remaining===0))return;
    act(()=>community.vote(entry.id,!entry.votedByMe),refreshContest);
  }
  function removeEntry(entry){
    if(!entry.isMine&&!myRows.some(x=>x.id===entry.id))return;
    if(!window.confirm("Remove your photo from this competition?"))return;
    act(()=>community.removeEntry(entry.id),refreshContest,"Photo removed.");
  }
  if(!home.data&&home.loading)return <div className="cm-root"><Loading text="Loading the community…"/></div>;
  if(!home.data&&home.error)return <div className="cm-root"><Problem message={home.error} retry={home.reload}/></div>;
  return <div className="cm-root">
    <Hero contest={contest} open={open} onEnter={()=>scroll(entryRef)} onStories={()=>scroll(storiesRef)}/>
    <Problem message={error}/>{notice&&<div className="cm-success" role="status">{notice}</div>}
    <Problem message={home.error} retry={home.reload}/>
    <Celebrations items={wishRows} busy={busy||celebrations.loading} onWish={(id,msg)=>act(()=>community.wish(id,msg.trim()),celebrations.reload,"Your wishes have been sent.")} onWithdraw={id=>act(()=>community.withdrawWish(id),celebrations.reload,"Wish withdrawn.")}/>
    <Problem message={celebrations.error} retry={celebrations.reload}/>
    <section className="cm-entries-section"><header className="cm-section-heading"><h2>The Entries</h2><p>{contest?`Vote for up to ${contest.votesPerUser??3} photos. Seafarers and their families can enter.${remaining===null?"":` ${remaining} votes remaining.`}`:"Explore photos shared by our community."}</p></header>
      {contest&&<><Problem message={details.error} retry={details.reload}/><Leaderboard entries={topRows} live={open}/><Problem message={leaderboard.error} retry={leaderboard.reload}/>
        <div className="cm-entries-toolbar"><div className="cm-chips" role="group" aria-label="Competition entry category">{["",...categories].map(c=><button type="button" key={c||"all"} className={!onlyMine&&category===c?"cm-chip cm-chip-selected":"cm-chip"} aria-pressed={!onlyMine&&category===c} onClick={()=>{setOnlyMine(false);setCategory(c);setEntryPage(1);}}>{c||"All"}</button>)}</div><button type="button" className={`cm-chip${onlyMine?" cm-chip-selected":""}`} aria-pressed={onlyMine} onClick={()=>setOnlyMine(v=>!v)}>My entries{mine.data? ` (${myRows.length})`:""}</button></div>
        {onlyMine?<><Problem message={mine.error} retry={mine.reload}/>{mine.loading&&!mine.data?<Loading/>:myRows.length?<div className="cm-card-grid">{myRows.map(e=><div className="cm-my-entry" key={e.id}><EntryCard entry={{...e,isMine:true}} open={false} remaining={remaining} busy={busy} onVote={vote}/><button type="button" className="cm-outline cm-delete" disabled={busy||mine.loading} onClick={()=>removeEntry(e)}><Trash2 size={15}/> Remove photo</button></div>)}</div>:<p className="cm-muted">You have not entered any photos yet.</p>}</>:<>
          <Problem message={entries.error} retry={entries.reload}/><Problem message={votes.error} retry={votes.reload}/>
          {entries.loading&&!entries.data?<Loading text="Loading competition entries…"/>:grid.rows.length?<div className="cm-card-grid">{grid.rows.map(e=><EntryCard key={e.id} entry={e} open={open} remaining={remaining} busy={busy||contestLoading||Boolean(votes.error)} onVote={vote}/>)}</div>:<p className="cm-muted">No photos in this category yet.</p>}
          <Pagination page={entryPage} hasNext={grid.hasNext} loading={entries.loading} setPage={setEntryPage}/>
        </>}
      </>}
      {!contest&&<div className="cm-panel"><p className="cm-muted">No current photo contest. Check back for the next competition.</p></div>}
    </section>
    <ContestEntryForm key={contestId||"no-contest"} contest={contest} categories={categories} open={open} myCount={mine.data?myRows.length:null} onSaved={refreshContest} name={getStoredAuthUser()?.fullName||getStoredAuthUser()?.name||""} sectionRef={entryRef}/>
    <section id="community-stories" ref={storiesRef} className="cm-stories-section"><header className="cm-section-heading cm-heading-actions"><div><h2>Stories To Share</h2><p>Short stories from ships and from home. Read one on your watch, or write your own.</p></div><button type="button" className="cm-primary" onClick={onShareStory}>Share story</button></header>
      <Problem message={stories.error} retry={stories.reload}/>
      {stories.loading&&!storyRows.length?<Loading text="Loading stories…"/>:storyRows.length?<div className="cm-card-grid cm-stories-grid">{storyRows.map(story=><StoryCard key={story.id} story={story} busy={busy||stories.loading} onRead={onReadStory} onLike={id=>act(()=>community.likeStory(id),stories.reload)}/>)}</div>:<p className="cm-muted">No stories yet. Share the first one with the community.</p>}
      <Pagination page={storyPage} hasNext={storyGrid.hasNext} loading={stories.loading} setPage={setStoryPage}/>
    </section>
  </div>;
}
