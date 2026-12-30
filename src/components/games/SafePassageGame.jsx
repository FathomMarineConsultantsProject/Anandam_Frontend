import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Heart, Pause, Play, Ship, X } from "lucide-react";
import { SHIPS, MAPS, DIFFICULTIES, makeRun, stepRun } from "../../utils/safePassageEngine";
import { buildMapMask, drawScene, loadImage, prepareSprite, resizeCanvas } from "../../utils/safePassageRenderer";
import { MAP_ART, SHIP_ART, RESULT_ART } from "./safePassageAssets";
import "../../styles/safe-passage.css";

const EMPTY_HUD={health:3,score:0,progress:0};
const relevantKeys=new Set(["ArrowLeft","ArrowRight","KeyA","KeyD"]);

export function SafePassagePreview(){
  return <div className="sp-card-preview"><img className="sp-card-map" src={MAP_ART.hormuz} alt=""/><img className="sp-card-ship" src={SHIP_ART.tanker} alt=""/></div>;
}

function Selector({label,choices,chosen,onChange,maps=false}){
  return <fieldset className={`sp-selector${maps?" sp-map-selector":""}`}>
    <legend>{label}</legend>
    <div className="sp-choices">
      {choices.map(({id,label:text})=><button type="button" key={id} className={`sp-choice${chosen===id?" sp-choice--active":""}`} aria-pressed={chosen===id} onClick={()=>onChange(id)}>{text}</button>)}
    </div>
  </fieldset>;
}

function Health({count}){
  return <div className="sp-health" role="status" aria-label={`Health: ${count} of 3`}>
    <span>Health</span>
    <div className="sp-hearts" aria-hidden="true">{[0,1,2].map(i=><Heart key={i} size={16} strokeWidth={0} fill={i<count?"#C2674A":"#DED4D1"}/>)}</div>
  </div>;
}

function ResultDialog({outcome,map,onAgain,onClose,onBack}){
  const focusRef=useRef(null);
  useEffect(()=>{focusRef.current?.focus();},[]);
  return <div className="sp-modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section role="dialog" aria-modal="true" aria-labelledby="sp-result-title" className="sp-result"
      onKeyDown={e=>{
        if(e.key==="Escape"){e.preventDefault();onClose();}
        if(e.key==="Tab"){
          const list=[...e.currentTarget.querySelectorAll("button:not([disabled])")];
          if(e.shiftKey&&document.activeElement===list[0]){e.preventDefault();list.at(-1)?.focus();}
          else if(!e.shiftKey&&document.activeElement===list.at(-1)){e.preventDefault();list[0]?.focus();}
        }
      }}>
      <button className="sp-result-x" type="button" aria-label="Close results" onClick={onClose}><X size={17}/></button>
      <img className="sp-result-image" src={RESULT_ART[outcome]} alt=""/>
      <h2 id="sp-result-title">{outcome==="won"?"Safe Waters Reached!":"Run Ended"}</h2>
      <p>{outcome==="won"?`You navigated the strait, dodged the missiles, and brought your ship safely through ${map.short}.`:"Your ship didn’t make it through this time. Try again and steer clear of incoming missiles to reach safe waters."}</p>
      <div className="sp-result-actions">
        <button type="button" className="sp-outline" onClick={onBack}>Back to Brain Games</button>
        <button type="button" className="sp-primary" ref={focusRef} onClick={onAgain}>Play Again</button>
      </div>
    </section>
  </div>;
}

export default function SafePassageGame({onBack}){
  const [shipId,setShipId]=useState("tanker");
  const [difficulty,setDifficulty]=useState("medium");
  const [mapId,setMapId]=useState("hormuz");
  const [phase,setPhase]=useState("setup"); // setup / playing / paused / won / lost
  const [resources,setResources]=useState(null);
  const [problem,setProblem]=useState("");
  const [retry,setRetry]=useState(0);
  const [hud,setHud]=useState(EMPTY_HUD);
  const [touchSide,setTouchSide]=useState(0);

  const canvasRef=useRef(null), stageRef=useRef(null), runRef=useRef(null);
  const inputRef=useRef({keys:new Set(),left:new Set(),right:new Set()});
  const ship=SHIPS.find(s=>s.id===shipId)||SHIPS[0];
  const mapInfo=MAPS.find(m=>m.id===mapId)||MAPS[0];
  const resourceKey=shipId+":"+mapId;
  const assets=resources?.key===resourceKey?resources:null;
  const active=phase==="playing"||phase==="paused";
  function clearInput(){
    inputRef.current.keys.clear();inputRef.current.left.clear();inputRef.current.right.clear();setTouchSide(0);
  }
  useEffect(()=>{
    let current=true;
    setProblem("");
    Promise.all([loadImage(MAP_ART[mapId]),loadImage(SHIP_ART[shipId])]).then(([image,shipImage])=>{
      if(!current)return;
      const mask=buildMapMask(image), sprite=prepareSprite(shipImage);
      // Validate the real selected artwork before enabling Start Voyage.
      makeRun(mask,ship,difficulty,mapInfo);
      setResources({key:resourceKey,image,mask,sprite});
    }).catch(e=>{if(current){setResources(null);setProblem(e.message||"Could not load the game artwork.");}});
    return()=>{current=false;};
    // Ship and map objects are static, difficulty does not change image data.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[resourceKey,retry]);

  // Setup redraw, pause/result redraw and DPR-aware resize. The same canvas
  // stays mounted when the play state changes, avoiding a visual jump.
  useEffect(()=>{
    if(!assets||!canvasRef.current)return;
    let preview=null;
    if(phase==="setup"){
      try{preview=makeRun(assets.mask,ship,difficulty,mapInfo);preview.status="ready";}
      catch(e){setProblem(e.message);return;}
    }
    const canvas=canvasRef.current;
    const redraw=()=>{
      resizeCanvas(canvas);
      const run=preview||runRef.current;
      if(run)drawScene(canvas,run,assets.image,assets.sprite,{mini:phase!=="setup",preview:phase==="setup",time:run.elapsed});
    };
    redraw();
    const observer=typeof ResizeObserver==="function"?new ResizeObserver(redraw):null;
    if(observer)observer.observe(canvas);
    else window.addEventListener("resize",redraw);
    return()=>{observer?.disconnect();window.removeEventListener("resize",redraw);};
  },[assets,phase,ship,difficulty,mapInfo]);

  // The only simulation loop. Fixed timestep; pausing, unmounting and changing
  // tabs cancel requestAnimationFrame. No storage or API access.
  useEffect(()=>{
    if(phase!=="playing"||!assets||!runRef.current)return;
    let raf=0,last=0,accumulator=0,alive=true,lastHud=0;
    const run=runRef.current;
    const frame=now=>{
      if(!alive)return;
      if(!last)last=now;
      accumulator+=Math.min(.075,(now-last)/1000);last=now;
      const input=inputRef.current;
      const left=input.keys.has("ArrowLeft")||input.keys.has("KeyA")||input.left.size>0;
      const right=input.keys.has("ArrowRight")||input.keys.has("KeyD")||input.right.size>0;
      while(accumulator>=1/60&&run.status==="playing"){
        stepRun(run,1/60,Number(right)-Number(left));accumulator-=1/60;
      }
      if(canvasRef.current)drawScene(canvasRef.current,run,assets.image,assets.sprite);
      if(now-lastHud>100||run.status!=="playing"){
        setHud({health:run.health,score:run.score,progress:run.progress});lastHud=now;
      }
      if(run.status==="won"||run.status==="lost"){
        clearInput();
        setHud({health:run.health,score:0,progress:run.progress});
        setPhase(run.status);
        return;
      }
      raf=requestAnimationFrame(frame);
    };
    raf=requestAnimationFrame(frame);
    return()=>{alive=false;cancelAnimationFrame(raf);};
  },[phase,assets]);

  useEffect(()=>{
    if(!active)return;
    function pause(){
      if(phase==="playing"){clearInput();setPhase("paused");}
    }
    function keyDown(e){
      if(e.code==="Escape"&&!e.repeat){
        e.preventDefault();
        if(phase==="playing")pause();
        else if(phase==="paused")setPhase("playing");
        return;
      }
      if(phase!=="playing"||!relevantKeys.has(e.code))return;
      if(e.target instanceof HTMLElement&&["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName))return;
      e.preventDefault();inputRef.current.keys.add(e.code);
    }
    function keyUp(e){if(relevantKeys.has(e.code))inputRef.current.keys.delete(e.code);}
    function hidden(){if(document.hidden)pause();}
    window.addEventListener("keydown",keyDown);
    window.addEventListener("keyup",keyUp);
    window.addEventListener("blur",pause);
    document.addEventListener("visibilitychange",hidden);
    return()=>{
      window.removeEventListener("keydown",keyDown);window.removeEventListener("keyup",keyUp);
      window.removeEventListener("blur",pause);document.removeEventListener("visibilitychange",hidden);
      inputRef.current.keys.clear();inputRef.current.left.clear();inputRef.current.right.clear();
    };
  },[active,phase]);

  function begin(){
    if(!assets||problem)return;
    try{
      runRef.current=makeRun(assets.mask,ship,difficulty,mapInfo);
      clearInput();setHud(EMPTY_HUD);setPhase("playing");
      requestAnimationFrame(()=>stageRef.current?.focus({preventScroll:true}));
    }catch(e){setProblem(e.message);}
  }
  function reset(){
    clearInput();runRef.current=null;setHud(EMPTY_HUD);setPhase("setup");
  }
  function back(){clearInput();runRef.current=null;setHud(EMPTY_HUD);onBack();}
  function togglePause(){clearInput();setPhase(p=>p==="playing"?"paused":"playing");}
  function hold(e,side){
    if(phase!=="playing")return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    inputRef.current[side].add(e.pointerId);setTouchSide(side==="left"?-1:1);
  }
  function release(e,side){
    inputRef.current[side].delete(e.pointerId);
    setTouchSide(inputRef.current.left.size?-1:inputRef.current.right.size?1:0);
  }

  return <section className={`sp-page${phase==="setup"?" sp-page--setup":""}`}>
    <header className="sp-header">
      <div>
        <button className="sp-back" type="button" onClick={back}><ArrowLeft size={16}/> Brain Games</button>
        <h1>Safe Passage</h1>
        <p>{phase==="setup"?"Navigate smart. Sail safe.":"Navigate the strait. Dodge the missiles. Reach safe waters."}</p>
      </div>
      {phase!=="setup"&&<div className="sp-hud">
        {active&&<span className="sp-score" aria-label={`Score ${hud.score}`}>Score <b>{hud.score}</b></span>}
        <Health count={hud.health}/>
        {active&&<button type="button" className="sp-pause" onClick={togglePause} aria-label={phase==="paused"?"Resume voyage":"Pause voyage"}>{phase==="paused"?<Play size={16}/>:<Pause size={16}/>}</button>}
      </div>}
    </header>
    {phase==="setup"&&<div className="sp-config">
      <div className="sp-config-top">
        <Selector label="Choose Ship" choices={SHIPS} chosen={shipId} onChange={setShipId}/>
        <Selector label="Difficulty" choices={Object.entries(DIFFICULTIES).map(([id,d])=>({id,label:d.label}))} chosen={difficulty} onChange={setDifficulty}/>
        <button type="button" className="sp-primary sp-start" onClick={begin} disabled={!assets||Boolean(problem)}>Start Voyage <Ship size={22} strokeWidth={1.5}/></button>
      </div>
      <Selector label="Choose Map" choices={MAPS} chosen={mapId} onChange={setMapId} maps/>
    </div>}
    <div className="sp-stage" ref={stageRef} tabIndex={-1} aria-label="Safe Passage gameplay area">
      <canvas ref={canvasRef} className="sp-canvas" aria-label={`${mapInfo.label} gameplay view`} role="img"/>
      {(problem||!assets)&&<div className="sp-stage-message" role={problem?"alert":"status"}>
        {problem?<><p>{problem}</p><button className="sp-outline" type="button" onClick={()=>{setResources(null);setRetry(n=>n+1);}}>Retry</button></>:<p>Loading voyage artwork…</p>}
      </div>}
      {phase==="paused"&&<div className="sp-pause-overlay">
        <div className="sp-pause-card"><h2>Voyage paused</h2><p>Take your time. Your ship will wait.</p><button type="button" className="sp-primary" onClick={togglePause}>Resume Voyage</button><button type="button" className="sp-outline" onClick={reset}>Change voyage</button></div>
      </div>}
      {active&&<div className="sp-progress" role="progressbar" aria-label="Voyage progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(hud.progress*100)}><i style={{width:`${hud.progress*100}%`}}/></div>}
    </div>
    {active&&<div className="sp-controls">
      <p className="sp-key-hint">steer with <span>← →</span> or A/D</p>
      <div className="sp-touch" role="group" aria-label="Touch steering">
        {[["left",ArrowLeft,-1],["right",ArrowRight,1]].map(([side,Icon,value])=><button key={side} type="button" className={touchSide===value?"sp-touch--held":""} disabled={phase!=="playing"} aria-label={side==="left"?"Steer left":"Steer right"} onPointerDown={e=>hold(e,side)} onPointerUp={e=>release(e,side)} onPointerCancel={e=>release(e,side)} onLostPointerCapture={e=>release(e,side)}><Icon size={22}/></button>)}
      </div>
    </div>}
    {(phase==="won"||phase==="lost")&&<ResultDialog outcome={phase} map={mapInfo} onAgain={begin} onClose={reset} onBack={back}/>}
  </section>;
}
