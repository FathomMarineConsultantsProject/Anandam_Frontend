// Pure, in-memory arcade simulation. The reference Channel Pilot supplies
// the vessel-dependent inertia, three hull points/health, collision cooldown,
// voyage progress and per-run score concept. Safe Passage uses Figma's simpler
// left/right controls rather than the reference's bridge simulator.
export const WORLD_WIDTH = 1000;
export const VIEW_HEIGHT = 632;
export const SHIPS = [
  { id:"tanker", label:"Tanker", length:142, beam:33, steer:152, inertia:2.6, drift:0.5, reward:1.5 },
  { id:"container", label:"Container Ship", length:137, beam:32, steer:174, inertia:3.2, drift:0.8, reward:1.3 },
  { id:"car", label:"Car Carrier", length:129, beam:30, steer:185, inertia:3.6, drift:1.2, reward:1.3 },
  { id:"roro", label:"Ro-Ro", length:123, beam:29, steer:199, inertia:4.3, drift:1, reward:1.15 },
  { id:"ferry", label:"Ro-Pax", length:118, beam:29, steer:219, inertia:5, drift:1.1, reward:1 },
];
export const DIFFICULTIES = {
  easy:{label:"Easy", speed:49, hazardSpeed:77, spawn:3.8, drift:1, score:1},
  medium:{label:"Medium", speed:63, hazardSpeed:113, spawn:2.85, drift:3, score:1.25},
  hard:{label:"Hard", speed:80, hazardSpeed:158, spawn:1.95, drift:5, score:1.6},
};
export const MAPS = [
  { id:"hormuz", label:"Strait of Hormuz", short:"Hormuz", asset:"hormuz", drift:1 },
  { id:"gibraltar", label:"Strait of Gibraltar", short:"Gibraltar", asset:"gibraltar", drift:1.4, shipScale:.62, speedScale:.68 },
  { id:"dover", label:"Dover Strait", short:"Dover", asset:"dover", drift:1.15 },
  { id:"bab-el-mandeb", label:"Bab el-Mandeb Strait", short:"Bab el-Mandeb", asset:"bab-el-mandeb", drift:0.9, shipScale:.85, speedScale:.85 },
];
export const clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
export function waterPixel(r,g,b,a=255) {
  // These supplied artwork maps use saturated blue water and tan/green shores.
  // An image with alpha (transparent padding) is never treated as open water.
  return a>190 && b>r+24 && b>g+7;
}
export function makeWaterMask(pixels,width,height) {
  if(!width||!height||pixels.length!==width*height*4)throw new Error("Invalid coastline mask.");
  const data=new Uint8Array(width*height);
  for(let i=0;i<data.length;i++)data[i]=waterPixel(pixels[i*4],pixels[i*4+1],pixels[i*4+2],pixels[i*4+3])?1:0;
  return {width,height,worldHeight:WORLD_WIDTH*height/width,data};
}
export function isWater(map,x,y) {
  if(x<0||y<0||x>=WORLD_WIDTH||y>=map.worldHeight)return false;
  return map.data[Math.min(map.height-1,Math.floor(y/map.worldHeight*map.height))*map.width+Math.min(map.width-1,Math.floor(x/WORLD_WIDTH*map.width))]===1;
}
function hullCircles(ship,x,y,angle=0) {
  return [-0.32,0,0.32].map(f=>({x:x+Math.sin(angle)*ship.length*f,y:y-Math.cos(angle)*ship.length*f,r:ship.beam*.49}));
}
export function fitsHull(map,ship,x,y,angle=0) {
  for(const p of hullCircles(ship,x,y,angle)) {
    for(const [dx,dy] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[-.7,-.7],[.7,-.7],[-.7,.7],[.7,.7]])
      if(!isWater(map,p.x+dx*p.r,p.y+dy*p.r))return false;
  }
  return true;
}
export function safePositions(map,ship,y,angle=0) {
  const results=[];
  const step=WORLD_WIDTH/map.width;
  for(let x=step/2;x<WORLD_WIDTH;x+=step)if(fitsHull(map,ship,x,y,angle))results.push(x);
  return results;
}
export function nearestSafe(map,ship,x,y,angle=0) {
  if(fitsHull(map,ship,x,y,angle))return x;
  const positions=safePositions(map,ship,y,angle);
  return positions.reduce((best,v)=>best===null||Math.abs(v-x)<Math.abs(best-x)?v:best,null);
}
function middleOfWidest(positions,map) {
  if(!positions.length)return null;
  const step=WORLD_WIDTH/map.width;
  let start=0,bestStart=0,bestEnd=0;
  for(let i=1;i<=positions.length;i++){
    if(i===positions.length||positions[i]-positions[i-1]>step*1.5){
      if(i-1-start>bestEnd-bestStart){bestStart=start;bestEnd=i-1;}
      start=i;
    }
  }
  return (positions[bestStart]+positions[bestEnd])/2;
}
export function cameraY(game) {
  return clamp(game.y-VIEW_HEIGHT*.76,0,Math.max(0,game.map.worldHeight-VIEW_HEIGHT));
}
export function makeRun(map,ship,difficulty="medium",mapInfo=MAPS[0],rng=Math.random) {
  const base=DIFFICULTIES[difficulty]||DIFFICULTIES.medium;
  const settings={...base,speed:base.speed*(mapInfo.speedScale||1)};
  const scale=mapInfo.shipScale||1;
  ship={...ship,length:ship.length*scale,beam:ship.beam*scale};
  const startY=map.worldHeight-ship.length*.76;
  const goalY=ship.length*.76;
  const x=middleOfWidest(safePositions(map,ship,startY),map);
  if(x===null||!safePositions(map,ship,goalY).length||startY<=goalY)throw new Error("This map has no usable starting or exit channel. Choose another map or check its artwork.");
  return {map,ship,settings,mapInfo,rng,x,y:startY,startY,goalY,vx:0,angle:0,health:3,score:0,dodges:0,elapsed:0,progress:0,immunity:1.4,nextHazard:2.4,hazards:[],effects:[],status:"playing"};
}
function damage(game,x,y,kind) {
  if(game.immunity>0||game.status!=="playing")return false;
  game.health--;game.immunity=1.55;
  game.effects.push({x,y,age:0,kind});
  if(game.health<=0){game.health=0;game.status="lost";game.score=0;}
  return true;
}
function spawnHazard(game) {
  const y=cameraY(game)-65;
  if(y<game.goalY-60)return;
  // Spawn only in a broad navigable stretch, so an unavoidable one-ship-wide
  // choke point is not filled with an obstacle.
  const ahead=clamp(game.y-240,game.goalY,game.startY);
  const safe=safePositions(game.map,game.ship,ahead);
  if(safe.length<WORLD_WIDTH/1000*34)return;
  const choices=safe.filter(x=>isWater(game.map,x,Math.max(1,y))&&isWater(game.map,x,Math.max(1,y+65)));
  if(!choices.length)return;
  const p=choices[Math.min(choices.length-1,Math.floor(game.rng()*choices.length))];
  game.hazards.push({x:p,y,previousY:y,r:12,speed:game.settings.hazardSpeed*(.9+game.rng()*.2)});
}
function hitHazard(game,h) {
  // Swept vertical test prevents a hazard skipping through the ship at low FPS.
  const lo=Math.min(h.y,h.previousY),hi=Math.max(h.y,h.previousY);
  for(const p of hullCircles(game.ship,game.x,game.y,game.angle)){
    const dy=p.y-clamp(p.y,lo,hi);
    if(Math.hypot(p.x-h.x,dy)<p.r+h.r)return true;
  }
  return false;
}
export function stepRun(game,dt,direction=0) {
  if(game.status!=="playing"||!Number.isFinite(dt)||dt<=0)return game;
  dt=Math.min(dt,.05);
  game.elapsed+=dt;
  game.immunity=Math.max(0,game.immunity-dt);
  const ship=game.ship;
  const wanted=clamp(direction,-1,1)*ship.steer;
  game.vx+=(wanted-game.vx)*(1-Math.exp(-ship.inertia*dt));
  game.angle+=(clamp(game.vx/ship.steer,-1,1)*.18-game.angle)*(1-Math.exp(-6*dt));
  const drift=Math.sin(game.elapsed*.55)*ship.drift*game.settings.drift*(game.mapInfo?.drift||1);
  const nextY=Math.max(game.goalY,game.y-game.settings.speed*dt);
  const nextX=game.x+(game.vx+drift)*dt;
  // Grounding: one health point, bounce safely back inside the visible water.
  // Per-ship clearance is checked at bow, middle and stern.
  const x=nearestSafe(game.map,ship,nextX,nextY,game.angle);
  if(x!==null){
    if(x!==nextX){damage(game,game.x,game.y,"shore");game.vx*=.25;}
    game.x=x;game.y=nextY;
  }else{
    const straight=nearestSafe(game.map,ship,nextX,nextY,0);
    if(straight!==null){damage(game,game.x,game.y,"shore");game.x=straight;game.y=nextY;game.angle=0;game.vx=0;}
    else{game.vx=0;damage(game,game.x,game.y,"shore");}
  }
  if(game.status!=="playing")return game;
  game.nextHazard-=dt;
  if(game.nextHazard<=0){
    spawnHazard(game);
    game.nextHazard=game.settings.spawn*(.8+game.rng()*.4);
  }
  const visibleEnd=cameraY(game)+VIEW_HEIGHT+100;
  for(let i=game.hazards.length-1;i>=0;i--){
    const h=game.hazards[i];
    h.previousY=h.y;h.y+=h.speed*dt;
    if(hitHazard(game,h)){damage(game,h.x,h.y,"impact");game.hazards.splice(i,1);}
    else if(h.y>visibleEnd){game.dodges++;game.hazards.splice(i,1);}
    if(game.status!=="playing")return game;
  }
  for(const effect of game.effects)effect.age+=dt;
  game.effects=game.effects.filter(f=>f.age<.65);
  game.progress=clamp((game.startY-game.y)/(game.startY-game.goalY),0,1);
  game.score=Math.floor((game.progress*500+game.dodges*25)*ship.reward*game.settings.score);
  if(game.y<=game.goalY+1){game.progress=1;game.status="won";game.score=0;}
  return game;
}
