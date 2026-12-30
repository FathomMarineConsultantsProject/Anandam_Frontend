import { WORLD_WIDTH, VIEW_HEIGHT, cameraY, makeWaterMask, clamp } from "./safePassageEngine.js";

export function loadImage(url) {
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>resolve(img);
    img.onerror=()=>reject(new Error("Unable to load a Safe Passage image. Check its filename."));
    img.src=url;
  });
}
export function buildMapMask(image) {
  const w=256,h=Math.max(256,Math.round(w*image.naturalHeight/image.naturalWidth));
  const canvas=document.createElement("canvas");
  canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  return makeWaterMask(ctx.getImageData(0,0,w,h).data,w,h);
}
export function prepareSprite(image) {
  // Trim transparent space around the supplied PNGs, which may be square
  // exports. Scan a scaled copy to limit allocation; retain original pixels.
  const scale=Math.min(1,640/Math.max(image.naturalWidth,image.naturalHeight));
  const w=Math.max(1,Math.round(image.naturalWidth*scale)), h=Math.max(1,Math.round(image.naturalHeight*scale));
  const cv=document.createElement("canvas");cv.width=w;cv.height=h;
  const ctx=cv.getContext("2d",{willReadFrequently:true});ctx.drawImage(image,0,0,w,h);
  const a=ctx.getImageData(0,0,w,h).data;
  let minX=w,minY=h,maxX=-1,maxY=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(a[(y*w+x)*4+3]>28){
    minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
  if(maxX<0)throw new Error("The ship illustration is empty.");
  // Include a small border for the antialiased pixels.
  minX=Math.max(0,minX-2);minY=Math.max(0,minY-2);maxX=Math.min(w-1,maxX+2);maxY=Math.min(h-1,maxY+2);
  return {image,sx:minX/w*image.naturalWidth,sy:minY/h*image.naturalHeight,sw:(maxX-minX+1)/w*image.naturalWidth,sh:(maxY-minY+1)/h*image.naturalHeight};
}
export function resizeCanvas(canvas) {
  const rect=canvas.getBoundingClientRect();
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const width=Math.max(1,Math.round(rect.width*dpr)),height=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==width)canvas.width=width;
  if(canvas.height!==height)canvas.height=height;
}
function shipArt(ctx,game,sprite,now) {
  const {ship,x,y,angle,immunity,status}=game;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  if(status==="playing"&&immunity>0&&immunity<1.5&&Math.floor(now*8)%2===0)ctx.globalAlpha=.72;
  // The PNG includes the wake below the stern, so the hull occupies
  // approximately 82% of the full trimmed illustration.
  const h=ship.length/.82;
  const w=h*sprite.sw/sprite.sh;
  ctx.drawImage(sprite.image,sprite.sx,sprite.sy,sprite.sw,sprite.sh,-w/2,-ship.length/2,w,h);
  ctx.restore();
}
function rocket(ctx,h,t) {
  // Fictional cartoon obstacle (not a model of any real weapon).
  const x=h.x,y=h.y;
  ctx.save();ctx.translate(x,y);
  const jitter=4*Math.sin(t*24+x);
  ctx.beginPath();ctx.moveTo(-6,-30);ctx.quadraticCurveTo(-15,-46,0,-67-jitter);ctx.quadraticCurveTo(13,-47,6,-30);ctx.closePath();
  ctx.fillStyle="#e75c28";ctx.fill();
  ctx.beginPath();ctx.moveTo(-4,-31);ctx.quadraticCurveTo(-7,-45,0,-55-jitter*.55);ctx.quadraticCurveTo(8,-45,4,-31);ctx.fillStyle="#ffda54";ctx.fill();
  ctx.beginPath();ctx.moveTo(-8,-28);ctx.lineTo(8,-28);ctx.lineTo(8,8);ctx.lineTo(0,26);ctx.lineTo(-8,8);ctx.closePath();
  ctx.fillStyle="#c6c9ca";ctx.fill();ctx.strokeStyle="#303941";ctx.lineWidth=1.5;ctx.stroke();
  ctx.fillStyle="#56616a";ctx.beginPath();ctx.moveTo(-8,-25);ctx.lineTo(-18,-25);ctx.lineTo(-8,-7);ctx.closePath();ctx.moveTo(8,-25);ctx.lineTo(18,-25);ctx.lineTo(8,-7);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle="#cb3631";ctx.fillRect(-8,4,16,9);ctx.strokeRect(-8,4,16,9);
  ctx.restore();
}
function explosion(ctx,fx) {
  const p=clamp(fx.age/.65,0,1),r=15+36*Math.sin(Math.PI*p*.8);
  ctx.save();ctx.translate(fx.x,fx.y);ctx.globalAlpha=1-p;
  if(fx.kind==="shore"){
    ctx.strokeStyle="#e9f5f6";ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke();ctx.restore();return;
  }
  // A flat comic-style impact, complementary to the provided artwork.
  ctx.beginPath();
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,d=i%2?r*.72:r*1.2;
    if(!i)ctx.moveTo(Math.cos(a)*d,Math.sin(a)*d);else ctx.lineTo(Math.cos(a)*d,Math.sin(a)*d);
  }
  ctx.closePath();ctx.fillStyle="#f08a16";ctx.fill();
  for(let i=0;i<6;i++){const a=i*Math.PI/3;ctx.fillStyle=i%2?"#ffc640":"#ffda64";ctx.beginPath();ctx.arc(Math.cos(a)*r*.44,Math.sin(a)*r*.4,r*.45,0,Math.PI*2);ctx.fill();}
  ctx.beginPath();ctx.arc(0,0,r*.5,0,Math.PI*2);ctx.fillStyle="#ffe48a";ctx.fill();ctx.restore();
}
function minimap(ctx,mapImage,game,top) {
  const mh=100,mw=Math.min(72,mh*WORLD_WIDTH/game.map.worldHeight);
  const mx=WORLD_WIDTH-mw-30,my=18;
  ctx.save();
  ctx.fillStyle="#ffffff";ctx.fillRect(mx-1.5,my-1.5,mw+3,mh+3);
  ctx.drawImage(mapImage,mx,my,mw,mh);
  ctx.strokeStyle="rgba(255,255,255,.85)";ctx.lineWidth=1;
  ctx.strokeRect(mx+.5,my+top/game.map.worldHeight*mh,mw-1,VIEW_HEIGHT/game.map.worldHeight*mh);
  ctx.beginPath();ctx.arc(mx+game.x/WORLD_WIDTH*mw,my+game.y/game.map.worldHeight*mh,2.8,0,Math.PI*2);
  ctx.fillStyle="#e9d75a";ctx.fill();ctx.restore();
}
export function drawScene(canvas,game,mapImage,sprite,{mini=true,preview=false,time=game.elapsed}={}) {
  const ctx=canvas.getContext("2d");
  ctx.setTransform(canvas.width/WORLD_WIDTH,0,0,canvas.height/VIEW_HEIGHT,0,0);
  ctx.clearRect(0,0,WORLD_WIDTH,VIEW_HEIGHT);
  const top=cameraY(game);
  ctx.save();ctx.translate(0,-top);
  ctx.drawImage(mapImage,0,0,WORLD_WIDTH,game.map.worldHeight);
  shipArt(ctx,game,sprite,time);
  for(const hazard of game.hazards)rocket(ctx,hazard,time);
  for(const effect of game.effects)explosion(ctx,effect);
  if(preview){
    // The setup preview matches the Figma without starting a run.
    rocket(ctx,{x:game.x-36,y:game.y-game.ship.length-118},0);
  }
  ctx.restore();
  if(mini)minimap(ctx,mapImage,game,top);
}
