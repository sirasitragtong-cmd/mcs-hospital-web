import * as environment from './world-art.js';
import { drawActor } from './world-actors.js';

export const WORLD_WIDTH = 1200;
export const WORLD_HEIGHT = 720;
const BOUNDS = {left:35,top:40,right:1165,bottom:680};
const RADIUS = 9;
const USE_DISTANCE = 62;
const WALK_SPEED = 226;

function room(id,name,floor,x,y,w,h) {
  return Object.freeze({id,name,th:name,floor,x,y,w,h,kind:id.startsWith('Core')?'lift':id,doorX:x+w/2,doorY:y+h+22});
}
export const ROOMS = Object.freeze({
  1: Object.freeze([
    room('Emergency','ห้องฉุกเฉิน',1,75,65,335,150),
    room('Core1','บันไดและลิฟต์',1,452,64,296,145),
    room('Treatment','ห้องหัตถการ',1,790,65,335,150),
    room('Registration','จุดลงทะเบียน',1,75,293,324,164),
    room('Information','ประชาสัมพันธ์',1,470,302,260,114),
    room('Pharmacy','ห้องจ่ายยา',1,801,293,324,164),
    room('Entrance','ทางเข้าหลัก',1,489,536,222,74)
  ]),
  2: Object.freeze([
    room('OPD','ห้องตรวจโรค',2,75,56,330,129),
    room('Core2','บันไดและลิฟต์',2,458,55,284,127),
    room('Ward','หอผู้ป่วย',2,795,56,330,129),
    room('Storage','คลังยา',2,75,254,330,140),
    room('Lounge','โซนพักคอย',2,488,284,224,91),
    room('Meeting','ห้องประชุม',2,795,254,330,140),
    room('Dental','ห้องทันตกรรม',2,75,470,330,123),
    room('Lab','ห้องปฏิบัติการ',2,795,470,330,123)
  ])
});
const allRooms = new Map(Object.values(ROOMS).flat().map(r=>[r.id,r]));
export const getRooms = floor=>ROOMS[floor]||[];
const solids=Object.fromEntries([1,2].map(floor=>[floor,[...ROOMS[floor],...(environment.SCENERY?.[floor]||[])]]));
const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp = (v,min,max)=>Math.max(min,Math.min(v,max));
const toDoor = r=>({x:r.doorX,y:r.doorY});
const clampPoint = p=>({x:clamp(p.x,BOUNDS.left,BOUNDS.right),y:clamp(p.y,BOUNDS.top,BOUNDS.bottom)});
const isObstacle = (p,r)=>p.x>r.x-RADIUS && p.x<r.x+r.w+RADIUS && p.y>r.y-RADIUS && p.y<r.y+r.h+RADIUS;
export function isWalkable(p,floor) {
  return Boolean(ROOMS[floor]) && Number.isFinite(p?.x) && Number.isFinite(p?.y) &&
    p.x>=BOUNDS.left && p.x<=BOUNDS.right && p.y>=BOUNDS.top && p.y<=BOUNDS.bottom &&
    !solids[floor].some(r=>isObstacle(p,r));
}

// Clip a movement segment to each expanded booth. Expanded corners leave room for the actor's feet.
function intersects(a,b,r) {
  let enter=0,exit=1;
  for(const [v,delta,min,max] of [[a.x,b.x-a.x,r.x-RADIUS,r.x+r.w+RADIUS],[a.y,b.y-a.y,r.y-RADIUS,r.y+r.h+RADIUS]]) {
    if(Math.abs(delta)<1e-8){if(v<=min || v>=max)return false;continue;}
    const t0=(min-v)/delta,t1=(max-v)/delta;
    enter=Math.max(enter,Math.min(t0,t1));exit=Math.min(exit,Math.max(t0,t1));
    if(enter>=exit)return false;
  }
  return exit>0 && enter<1;
}
export function clearSegment(a,b,floor) {
  return isWalkable(a,floor)&&isWalkable(b,floor)&&!solids[floor].some(r=>intersects(a,b,r));
}
function snap(point,floor) {
  const p=clampPoint(point);
  if(isWalkable(p,floor))return p;
  const options=[];
  for(const r of solids[floor])if(isObstacle(p,r)){
    const pad=RADIUS+2;
    options.push({x:r.x-pad,y:p.y},{x:r.x+r.w+pad,y:p.y},{x:p.x,y:r.y-pad},{x:p.x,y:r.y+r.h+pad});
  }
  return options.filter(q=>isWalkable(q,floor)).sort((a,b)=>distance(p,a)-distance(p,b))[0]||null;
}
const graphCache=new Map();
function floorGraph(floor) {
  if(graphCache.has(floor))return graphCache.get(floor);
  const nodes=[],pad=RADIUS+2;
  for(const r of solids[floor])for(const x of [r.x-pad,r.x+r.w+pad])for(const y of [r.y-pad,r.y+r.h+pad]){
    if(isWalkable({x,y},floor))nodes.push({x,y});
  }
  const edges=nodes.map(()=>[]);
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++)if(clearSegment(nodes[i],nodes[j],floor)){
    const d=distance(nodes[i],nodes[j]);edges[i].push([j,d]);edges[j].push([i,d]);
  }
  const graph={nodes,edges};graphCache.set(floor,graph);return graph;
}
export function findPath(from,to,floor) {
  if(!isWalkable(from,floor)||!to||!Number.isFinite(to.x)||!Number.isFinite(to.y))return [];
  const end=snap(to,floor);if(!end)return [];
  if(clearSegment(from,end,floor))return [end];
  const graph=floorGraph(floor),nodes=[...graph.nodes,from,end],edges=graph.edges.map(list=>[...list]);
  const start=nodes.length-2,finish=nodes.length-1;
  edges.push([],[]);
  for(const k of [start,finish])for(let i=0;i<start;i++)if(clearSegment(nodes[i],nodes[k],floor)){
    const d=distance(nodes[i],nodes[k]);edges[i].push([k,d]);edges[k].push([i,d]);
  }
  const best=Array(nodes.length).fill(Infinity),parent=Array(nodes.length).fill(-1),open=new Set([start]);
  best[start]=0;
  while(open.size){
    let current=-1;
    for(const candidate of open)if(current<0||best[candidate]<best[current])current=candidate;
    if(current===finish)break;
    open.delete(current);
    for(const [next,weight] of edges[current])if(best[current]+weight<best[next]){
      best[next]=best[current]+weight;parent[next]=current;open.add(next);
    }
  }
  if(parent[finish]<0)return [];
  const path=[];
  for(let p=finish;p!==start;p=parent[p])path.unshift(nodes[p]);
  return path;
}
export function manualStep(p,dx,dy,floor) {
  const length=Math.hypot(dx,dy),parts=Math.max(1,Math.ceil(length/5));
  let x=p.x,y=p.y;
  for(let i=0;i<parts;i++){
    const nextX=x+dx/parts,nextY=y+dy/parts;
    if(isWalkable({x:nextX,y},floor))x=nextX;
    if(isWalkable({x,y:nextY},floor))y=nextY;
  }
  return {x,y};
}
export function nearRoom(p,floor) {
  let near=null,best=USE_DISTANCE;
  for(const r of getRooms(floor)){
    const door=toDoor(r),d=distance(p,door);
    if(d<=best&&clearSegment(p,door,floor)){near=r;best=d;}
  }
  return near;
}
const direction=(dx,dy)=>Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
const keyVectors={ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0],ArrowUp:[0,-1],KeyW:[0,-1],ArrowDown:[0,1],KeyS:[0,1]};
const staffRoles={Emergency:'doctor',Treatment:'nurse',Registration:'receptionist',Information:'nurse',Pharmacy:'pharmacist',OPD:'doctor',
  Ward:'nurse',Storage:'technician',Meeting:'doctor',Dental:'doctor',Lab:'technician'};
const departures={
  1:[['patient','Registration',148,501,320,501],['nurse','Treatment',804,245,1015,245],['patient','Pharmacy',824,504,1052,504]],
  2:[['patient','OPD',142,220,319,220],['nurse','Ward',821,219,994,219],['technician','Lab',841,619,1005,619]]
};
function actorsOnFloor(floor,time,reduced) {
  const actors=[];
  for(const [i,r] of getRooms(floor).entries()) {
    const role=staffRoles[r.id];if(!role)continue;
    const counterPosition=['OPD','Ward','Emergency','Treatment'].includes(r.id) ? 0.38 : 0.5;
    actors.push({role,roomId:r.id,x:r.x+r.w*counterPosition,y:r.y+r.h*.92,facing:'down',walking:false,phase:i*1.3});
  }
  for(const [i,[role,id,x1,y1,x2,y2]] of departures[floor].entries()){
    const speed=37,len=Math.hypot(x2-x1,y2-y1),trip=len/speed,rest=2,clock=((reduced?0:time)+i*3.7)%(2*(trip+rest));
    const back=clock>=trip+rest,leg=back?clock-trip-rest:clock;
    const fraction=Math.min(1,leg/trip),blend=back?1-fraction:fraction;
    const walking=!reduced&&leg<trip;
    actors.push({role,roomId:id,x:x1+(x2-x1)*blend,y:y1+(y2-y1)*blend,facing:walking?(back?'left':'right'):'down',walking,phase:i*.72});
  }
  return actors;
}

function marker(ctx,p,t,goal) {
  const bob=Math.sin(t*2.8)*1.8;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.lineWidth=2;ctx.strokeStyle=goal?'#a86f23':'#527c91';ctx.fillStyle=goal?'#ffdc7588':'#b8eef899';
  ctx.beginPath();ctx.ellipse(0,0,goal?16:8,goal?7:4,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(goal){
    ctx.translate(0,-10+bob);ctx.fillStyle='#ffe071';ctx.lineWidth=2.3;
    ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(7,-6);ctx.lineTo(0,4);ctx.lineTo(-7,-6);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#fff9ce';ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(3,-6);ctx.lineTo(-2,-5);ctx.closePath();ctx.fill();
  }
  ctx.restore();
}
function drawRoute(ctx,player,path) {
  ctx.save();ctx.strokeStyle='#277e9380';ctx.lineWidth=3;ctx.lineCap='round';ctx.setLineDash([2,12]);
  ctx.beginPath();ctx.moveTo(player.x,player.y);for(const p of path)ctx.lineTo(p.x,p.y);ctx.stroke();ctx.restore();
}
function drawCompass(ctx,goal,camera,w,h) {
  const gx=(goal.doorX-camera.x)*camera.scale,gy=(goal.doorY-camera.y)*camera.scale;
  if(gx>=14 && gx<=w-14 && gy>=20 && gy<=h-20)return;
  const vx=gx-w/2,vy=gy-h/2;
  const f=Math.min((w/2-22)/Math.max(Math.abs(vx),.001),(h/2-22)/Math.max(Math.abs(vy),.001));
  ctx.save();ctx.translate(w/2+vx*f,h/2+vy*f);ctx.rotate(Math.atan2(vy,vx));
  ctx.fillStyle='#ffdb69';ctx.strokeStyle='#805528';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,7);ctx.lineTo(-3,0);ctx.lineTo(-6,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
const LIFT_DURATION=.5;
function drawLiftDoors(ctx,room,elapsed,direction) {
  const cycle=elapsed/(LIFT_DURATION/2)%1;
  const opening=Math.sin(Math.PI*cycle);
  ctx.save();ctx.translate(room.x,room.y);ctx.scale(room.w/300,room.h/140);
  ctx.fillStyle='#524d70';ctx.fillRect(112,59,76,69);
  ctx.fillStyle='#9695ac';ctx.fillRect(119,64,62,51);
  ctx.fillStyle='#d9c9c2';ctx.fillRect(120,91,60,2.5);
  ctx.fillStyle='#6c7093';ctx.fillRect(116,116,68,10);
  ctx.save();ctx.beginPath();ctx.rect(112,59,76,69);ctx.clip();
  for(const x of [112-38*opening,150+38*opening]){
    ctx.fillStyle='#7cb8d9';ctx.strokeStyle='#607c9c';ctx.lineWidth=1.6;
    ctx.fillRect(x,59,38,69);ctx.strokeRect(x+.8,59.8,36.4,67.4);
    ctx.fillStyle='#ceeaf099';ctx.beginPath();
    ctx.moveTo(x+14,60);ctx.lineTo(x+26,60);ctx.lineTo(x+5,123);ctx.lineTo(x,123);ctx.closePath();ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle='#3c4d66';ctx.fillRect(128,47,44,9);
  ctx.font='bold 8px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#bbffe0';
  ctx.fillText((direction>0?'▲ ':'▼ ')+room.floor,150,51.5);ctx.restore();
}

export function createWorld(canvas,options={}) {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx)throw new Error('อุปกรณ์นี้เปิดฉากโรงพยาบาลไม่ได้');
  let floor=Number(options.floor)===2?2:1;
  const initial=options.position||options;
  const valid=isWalkable(initial,floor);
  // Start on the hospital side of the glass entrance, with a clear first step into reception.
  const spawn=valid?initial:floor===1?{x:600,y:510}:toDoor(allRooms.get('Core2'));
  const player={x:spawn.x,y:spawn.y,role:'pharmacist',isPlayer:true,walking:false,phase:0,
    facing:['left','right','up','down'].includes(initial.facing)?initial.facing:'up'};
  let width=1,height=1,dpr=1,camera={x:0,y:0,scale:1},overview=false,manualCamera=false,matte=null;
  let path=[],destination=null,goalId=options.objective||null,near=null;
  let padX=0,padY=0,paused=false,destroyed=false,frame=0,lastFrame=null,clock=0;
  let liftRide=null,lastReport=0,pendingReport=false,firstFrame=true;
  const keys=new Set(),abort=new AbortController(),listen={signal:abort.signal};
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const notify=(name,...args)=>options[name]?.(...args);
  function getState(){
    return {floor,x:player.x,y:player.y,facing:player.facing,overview,inLift:!!liftRide,moving:player.walking,nearId:near?.id||null,targetId:destination?.id||null};
  }
  function report(force=false) {
    if(force || pendingReport && clock-lastReport>.22){
      lastReport=clock;pendingReport=false;notify('onMove',getState());
    }
  }
  function setNear(force=false) {
    const next=nearRoom(player,floor);
    if(force || next?.id!==near?.id){near=next;notify('onNear',near);}
  }
  function clearTravel() {
    if(!path.length&&!destination)return;
    path=[];destination=null;notify('onTarget',null);
  }
  function calcCamera(immediate,dt=0) {
    const scale=overview?Math.min(width/WORLD_WIDTH,height/WORLD_HEIGHT):
      Math.max(width/WORLD_WIDTH,Math.min(height/675,width/424));
    const vw=width/scale,vh=height/scale;
    const target=(value,view,extent)=>view>extent?(extent-view)/2:clamp(value-view/2,0,extent-view);
    const cx=target(player.x,vw,WORLD_WIDTH),cy=target(player.y,vh,WORLD_HEIGHT);
    const ease=immediate||motion?.matches?1:1-Math.exp(-dt*7.5);
    camera={x:camera.x+(cx-camera.x)*ease,y:camera.y+(cy-camera.y)*ease,scale};
  }
  function resize() {
    const box=canvas.getBoundingClientRect();
    if(box.width<=0||box.height<=0)return;
    width=box.width;height=box.height;dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    if(!manualCamera)overview=width>=850 && width>height;
    matte=ctx.createLinearGradient(0,0,0,height);
    matte.addColorStop(0,'#dce8e0');matte.addColorStop(.55,'#dce7da');matte.addColorStop(1,'#e6ddd9');
    calcCamera(true);paint();
  }
  function goalHere() {
    const objective=allRooms.get(goalId);
    return objective?(objective.floor===floor?objective:allRooms.get('Core'+floor)):null;
  }
  function paint() {
    if(destroyed)return;
    const t=motion?.matches?0:clock,goal=goalHere();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle=matte||'#dce7da';ctx.fillRect(0,0,width,height);
    ctx.save();ctx.scale(camera.scale,camera.scale);ctx.translate(-camera.x,-camera.y);
    environment.drawWorld(ctx,floor,t,ROOMS[floor]);
    if(liftRide)drawLiftDoors(ctx,allRooms.get('Core'+floor),liftRide.elapsed,liftRide.to-liftRide.from);
    if(path.length){drawRoute(ctx,player,path);marker(ctx,path[path.length-1],t,false);}
    if(goal)marker(ctx,toDoor(goal),t,true);
    ctx.fillStyle='#48b5b24d';ctx.strokeStyle='#278481';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.ellipse(player.x,player.y+1.7,19,6.2,0,0,Math.PI*2);ctx.fill();ctx.stroke();
    const cast=[...actorsOnFloor(floor,clock,motion?.matches),player].sort((a,b)=>a.y-b.y);
    for(const actor of cast){
      ctx.save();
      if(actor===player&&liftRide){
        const visibility=clamp((Math.abs(liftRide.elapsed-LIFT_DURATION/2)-.03)/.13,0,1);
        ctx.globalAlpha=visibility;ctx.translate(0,-31*(1-visibility));
      }
      drawActor(ctx,{...actor,reducedMotion:!!motion?.matches},t);
      if(actor===player && !liftRide){
        ctx.fillStyle='#316d72';ctx.strokeStyle='#fff9df';ctx.lineWidth=1.5;
        ctx.beginPath();ctx.roundRect(player.x-15,player.y-79,30,16,7);ctx.fill();ctx.stroke();
        ctx.font='bold 11px "Noto Sans Thai", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#fff';ctx.fillText('คุณ',player.x,player.y-71);
      }
      ctx.restore();
    }
    environment.drawWorldForeground?.(ctx,floor,t,ROOMS[floor]);
    ctx.restore();
    if(goal)drawCompass(ctx,goal,camera,width,height);
  }
  function go(p,intent) {
    const route=findPath(player,p,floor);
    if(!route.length)return false;
    keys.clear();padX=padY=0;path=route;destination=intent;
    notify('onTarget',intent?.id?allRooms.get(intent.id):null);return true;
  }
  function walkTo(id,settings={}) {
    if(destroyed||paused||liftRide)return false;
    if(typeof id==='object')id=id?.id;
    const room=allRooms.get(id);if(!room)return false;
    const next=room.floor===floor?room:allRooms.get('Core'+floor);
    return go(toDoor(next),{id:room.id,interact:settings.interact!==false});
  }
  function enterFloor(nextFloor) {
    floor=nextFloor;
    const lift=allRooms.get('Core'+floor);
    player.x=lift.doorX;player.y=lift.doorY+9;player.facing='down';player.walking=false;
    calcCamera(true);notify('onFloor',floor);setNear(true);report(true);
  }
  function finishRide(pending) {
    liftRide=null;
    if(pending && pending.id!==('Core'+floor))walkTo(pending.id,pending);
    else notify('onTarget',null);
  }
  function transit(nextFloor,pending) {
    if(destroyed||paused||liftRide||nextFloor===floor)return;
    path=[];destination=null;release();player.walking=false;player.facing='up';
    if(motion?.matches){enterFloor(nextFloor);finishRide(pending);return;}
    liftRide={from:floor,to:nextFloor,pending,elapsed:0};
  }
  function interact() {
    if(destroyed||paused||liftRide)return false;
    setNear();
    if(!near)return false;
    const room=near;
    if(room.kind==='lift'&&distance(player,toDoor(room))>2)return walkTo(room.id);
    clearTravel();player.walking=false;player.facing='up';report(true);
    if(room.kind==='lift')transit(floor===1?2:1);
    else notify('onInteract',room);
    return true;
  }
  function arrive() {
    const intent=destination;
    destination=null;notify('onTarget',null);player.walking=false;setNear();report(true);
    if(!intent?.id)return;
    const target=allRooms.get(intent.id);
    if(!target)return;
    if(target.floor!==floor){transit(target.floor,intent);return;}
    player.facing='up';
    if(intent.interact)interact();
  }
  function travel(amount) {
    while(path.length && amount>0){
      const next=path[0],dx=next.x-player.x,dy=next.y-player.y,dist=Math.hypot(dx,dy);
      if(dist>.05)player.facing=direction(dx,dy);
      if(dist<=amount){player.x=next.x;player.y=next.y;path.shift();amount-=dist;}
      else{player.x+=dx/dist*amount;player.y+=dy/dist*amount;amount=0;}
    }
    player.walking=path.length>0;pendingReport=true;setNear();if(!path.length)arrive();
  }
  function tick(dt) {
    clock+=dt;
    if(liftRide){
      liftRide.elapsed+=dt;
      if(liftRide.elapsed>=LIFT_DURATION/2 && floor!==liftRide.to)enterFloor(liftRide.to);
      if(liftRide.elapsed>=LIFT_DURATION)finishRide(liftRide.pending);
      return;
    }
    let dx=padX,dy=padY;
    for(const key of keys){const [x,y]=keyVectors[key];dx+=x;dy+=y;}
    const magnitude=Math.hypot(dx,dy);
    if(magnitude>.01){
      clearTravel();const travel=WALK_SPEED*dt;
      const p=manualStep(player,dx/magnitude*travel,dy/magnitude*travel,floor);
      player.walking=distance(p,player)>.02;player.facing=direction(dx,dy);player.x=p.x;player.y=p.y;
      pendingReport=true;setNear();
    }else if(path.length)travel(WALK_SPEED*dt);
    else if(player.walking){player.walking=false;report(true);}
    calcCamera(false,dt);report();
  }
  function run(stamp) {
    frame=0;
    if(destroyed||paused||document.hidden||!canvas.isConnected){if(!canvas.isConnected)destroy();return;}
    const dt=lastFrame==null?0:Math.min(.12,Math.max(0,(stamp-lastFrame)/1000));lastFrame=stamp;
    if(firstFrame){firstFrame=false;notify('onFloor',floor);setNear(true);}
    tick(dt);paint();
    if(!destroyed&&!paused&&!document.hidden)frame=requestAnimationFrame(run);
  }
  function schedule(){if(!destroyed&&!paused&&!document.hidden&&!frame){lastFrame=null;frame=requestAnimationFrame(run);}}
  function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=null;}
  function release(){keys.clear();padX=padY=0;}
  function pause(value=true){
    if(destroyed)return;
    paused=Boolean(value);release();
    if(paused){stopFrame();player.walking=false;paint();}
    else schedule();
  }
  function destroy(){
    if(destroyed)return;
    destroyed=true;stopFrame();release();observer?.disconnect();abort.abort();path=[];destination=null;
  }
  function canUseKeys(event) {
    if(paused||destroyed||liftRide||event.defaultPrevented||event.metaKey||event.altKey||event.ctrlKey)return false;
    const node=event.target;
    return !document.querySelector('dialog[open]') && (node===canvas||node===document.body||node===document.documentElement||
      node===document||node===window||node?.tagName==='MAIN');
  }
  window.addEventListener('keydown',e=>{
    if(!canUseKeys(e))return;
    if(Object.hasOwn(keyVectors,e.code)){e.preventDefault();keys.add(e.code);clearTravel();}
    else if(e.code==='KeyE'||e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)interact();}
  },listen);
  window.addEventListener('keyup',e=>{keys.delete(e.code);},listen);
  window.addEventListener('blur',release,listen);
  document.addEventListener('focusin',e=>{if(e.target!==canvas)release();},listen);
  document.addEventListener('visibilitychange',()=>{
    release();if(document.hidden){stopFrame();report(true);}else schedule();
  },listen);
  function pointFromClient(clientX,clientY){
    const rect=canvas.getBoundingClientRect();
    return {x:camera.x+(clientX-rect.left)/camera.scale,y:camera.y+(clientY-rect.top)/camera.scale};
  }
  let press=null;
  canvas.addEventListener('pointerdown',e=>{
    if(paused||liftRide||!e.isPrimary||e.button!==0)return;
    e.preventDefault();canvas.focus({preventScroll:true});
    press={id:e.pointerId,x:e.clientX,y:e.clientY};
    canvas.setPointerCapture?.(e.pointerId);
  },listen);
  canvas.addEventListener('pointercancel',()=>{press=null;},listen);
  canvas.addEventListener('pointerup',e=>{
    if(!press||e.pointerId!==press.id)return;
    const from=press;press=null;
    if(canvas.hasPointerCapture?.(e.pointerId))canvas.releasePointerCapture(e.pointerId);
    if(paused||liftRide||Math.hypot(e.clientX-from.x,e.clientY-from.y)>24)return;
    const p=pointFromClient(e.clientX,e.clientY);
    if(p.x<0||p.x>WORLD_WIDTH||p.y<0||p.y>WORLD_HEIGHT)return;
    const actor=actorsOnFloor(floor,clock,motion?.matches).reverse().find(a=>Math.abs(a.x-p.x)<20 && p.y>=a.y-53 && p.y<=a.y+3);
    const object=ROOMS[floor].find(r=>p.x>=r.x && p.x<=r.x+r.w && p.y>=r.y && p.y<=r.y+r.h);
    const doorstep=ROOMS[floor].find(r=>distance(p,toDoor(r))<22);
    if(actor)walkTo(actor.roomId);
    else if(object||doorstep)walkTo((object||doorstep).id);
    else go(p,null);
  },listen);
  const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
  observer?.observe(canvas);window.addEventListener('resize',resize,listen);
  canvas.tabIndex=0;canvas.style.touchAction='none';
  resize();schedule();
  return {getState,walkTo,interact,pause,destroy,
    setDirection(x=0,y=0){if(!paused&&!destroyed&&!liftRide){padX=Number.isFinite(x)?clamp(x,-1,1):0;padY=Number.isFinite(y)?clamp(y,-1,1):0;if(padX||padY)clearTravel();}},
    setObjective(id){goalId=allRooms.has(id)?id:null;if(paused)paint();},
    changeFloor(to){if(!ROOMS[to]||Number(to)===floor)return false;return walkTo('Core'+floor);},
    setOverview(value){manualCamera=true;overview=Boolean(value);calcCamera(true);paint();}
  };
}
