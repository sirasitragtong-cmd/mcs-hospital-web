import {GROUND, VIEW_WIDTH, VIEW_HEIGHT, buildingMatrix, groundPoint, projectPoint, roomAtScene, transformPoint} from './campus-projection.js';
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
  Ward:'nurse',Storage:'pharmacist',Meeting:'doctor',Dental:'doctor',Lab:'technician'};
const departures={
  1:[['patient','Registration',148,501,320,501],['nurse','Treatment',804,245,1015,245],['patient','Pharmacy',824,504,1052,504]],
  2:[['patient','OPD',142,220,319,220],['nurse','Ward',821,219,994,219],['technician','Lab',841,619,1005,619]]
};
function actorsOnFloor(floor,time,reduced) {
  const actors=[];
  for(const [i,r] of getRooms(floor).entries()) {
    const role=staffRoles[r.id];if(!role)continue;
    const counterPosition=['OPD','Ward','Emergency','Treatment'].includes(r.id) ? 0.38 : 0.5;
    const pose=r.id==='Pharmacy'||r.id==='Storage'?'read':r.id==='Registration'?'offer':undefined;
    actors.push({role,pose,stationed:true,roomId:r.id,x:r.x+r.w*counterPosition,y:r.y+r.h*.92,facing:'down',walking:false,phase:i*1.3});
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

// Rasterise the small on-map cast at two-times resolution. Portraits can still use the full vector artwork.
function sceneCast(){
  const frames=new Map();
  return function paintActor(ctx,actor,pos,t,still){
    const walking=actor.walking&&!still,phase=actor.phase||0;
    const cycle=walking?2*Math.PI/10.4:4.05,steps=walking?12:22;
    const at=still?1:((t+(walking?phase/10.4:phase))%cycle+cycle)%cycle;
    const frame=still?-1:Math.floor(at/cycle*steps);
    const tag=[actor.role,actor.pose,actor.facing,walking,frame].join('/');
    let sprite=frames.get(tag);
    if(!sprite){
      sprite=document.createElement('canvas');sprite.width=128;sprite.height=168;
      const surface=sprite.getContext('2d');surface.scale(2,2);
      drawActor(surface,{x:32,y:75,role:actor.role,pose:actor.pose,facing:actor.facing,walking,phase:0,reducedMotion:still},still?1:frame/steps*cycle);
      if(frames.size>=230)frames.delete(frames.keys().next().value);
      frames.set(tag,sprite);
    }
    ctx.drawImage(sprite,pos.x-32,pos.y-75,64,84);
  };
}
function displayPosition(actor){
  return actor.stationed?transformPoint(buildingMatrix(allRooms.get(actor.roomId)),actor):projectPoint(actor);
}
// Outside the board, extend the harbour and sky on screens with a different aspect ratio.
function surroundPattern(ctx,floor) {
  const tile=document.createElement('canvas');tile.width=192;tile.height=136;
  const c=tile.getContext('2d');
  c.fillStyle=floor===1?'#2bb8c7':'#93cbea';c.fillRect(0,0,192,136);
  c.lineCap='round';c.lineJoin='round';
  if(floor===1){
    for(const [x,y,length] of [[9,19,26],[98,56,35],[42,105,20],[155,117,18]]){
      c.strokeStyle='#8fe1dc';c.lineWidth=2;c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x+length*.3,y+3,x+length*.56,y);c.lineTo(x+length,y-1);c.stroke();
      c.strokeStyle='#239eaf';c.lineWidth=1.5;c.beginPath();c.moveTo(x+9,y+4);c.lineTo(x+length*.8,y+4);c.stroke();
    }
  }else{
    c.fillStyle='#cce9ed';c.beginPath();c.moveTo(29,49);
    c.bezierCurveTo(24,44,30,41,37,41);c.bezierCurveTo(36,33,49,31,54,39);
    c.bezierCurveTo(62,35,69,40,69,44);c.quadraticCurveTo(83,44,79,49);
    c.closePath();c.fill();c.strokeStyle='#77aec8';c.lineWidth=1.4;c.beginPath();c.moveTo(32,51);c.lineTo(72,51);c.stroke();
    c.strokeStyle='#78b2cd';c.beginPath();c.moveTo(131,100);c.quadraticCurveTo(135,98,139,103);c.quadraticCurveTo(142,98,146,99);c.stroke();
  }
  return ctx.createPattern(tile,'repeat');
}
function marker(ctx,p,t,goal) {
  const bob=Math.sin(t*2.8)*2;
  ctx.save();ctx.translate(p.x,p.y);
  ctx.lineWidth=1.7;ctx.strokeStyle='#304049';ctx.fillStyle=goal?'#f7bd5399':'#a5f1edb8';
  ctx.beginPath();ctx.ellipse(0,0,goal?15:8,goal?5:3.5,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  if(goal){
    ctx.translate(0,-15+bob);ctx.fillStyle='#ffd05b';ctx.lineWidth=2.2;
    ctx.beginPath();ctx.moveTo(-4,0);ctx.lineTo(0,6);ctx.lineTo(4,0);
    ctx.bezierCurveTo(17,-6,9,-21,0,-20);ctx.bezierCurveTo(-12,-21,-15,-6,-4,0);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.fillStyle='#283a41';ctx.beginPath();ctx.roundRect(-1.65,-16,3.3,8,1.2);ctx.fill();
    ctx.beginPath();ctx.arc(0,-4.4,1.65,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}
function drawRoute(ctx,player,path) {
  ctx.save();ctx.strokeStyle='#165c6dc7';ctx.lineWidth=3;ctx.lineCap='round';ctx.setLineDash([2,12]);
  const start=projectPoint(player);ctx.beginPath();ctx.moveTo(start.x,start.y);
  for(const p of path){const pt=projectPoint(p);ctx.lineTo(pt.x,pt.y);}ctx.stroke();ctx.restore();
}
function drawCompass(ctx,goal,camera,w,h) {
  const point=projectPoint(toDoor(goal));
  const gx=(point.x-camera.x)*camera.scale,gy=(point.y-camera.y)*camera.scale;
  if(gx>=14 && gx<=w-14 && gy>=20 && gy<=h-20)return;
  const vx=gx-w/2,vy=gy-h/2;
  const f=Math.min((w/2-22)/Math.max(Math.abs(vx),.001),(h/2-22)/Math.max(Math.abs(vy),.001));
  ctx.save();ctx.translate(w/2+vx*f,h/2+vy*f);ctx.rotate(Math.atan2(vy,vx));
  ctx.fillStyle='#ffdb69';ctx.strokeStyle='#253942';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-6,7);ctx.lineTo(-3,0);ctx.lineTo(-6,-7);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
}
const LIFT_DURATION=.5;
function drawLiftDoors(ctx,room,elapsed,direction) {
  const cycle=elapsed/(LIFT_DURATION/2)%1;
  const opening=Math.sin(Math.PI*cycle);
  ctx.save();ctx.transform(...buildingMatrix(room));ctx.translate(room.x,room.y);ctx.scale(room.w/300,room.h/140);
  ctx.fillStyle='#304a58';ctx.fillRect(112,59,76,69);
  ctx.fillStyle='#91b2b3';ctx.fillRect(119,64,62,51);
  ctx.fillStyle='#d9c9c2';ctx.fillRect(120,91,60,2.5);
  ctx.fillStyle='#6c7093';ctx.fillRect(116,116,68,10);
  ctx.save();ctx.beginPath();ctx.rect(112,59,76,69);ctx.clip();
  for(const x of [112-38*opening,150+38*opening]){
    ctx.fillStyle='#56bbca';ctx.strokeStyle='#304b54';ctx.lineWidth=1.6;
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
  const player={x:spawn.x,y:spawn.y,role:'player',isPlayer:true,walking:false,phase:0,
    facing:['left','right','up','down'].includes(initial.facing)?initial.facing:'up'};
  let width=1,height=1,dpr=1,camera={x:0,y:0,scale:1},overview=false,manualCamera=false;
  const surrounds={},drawSceneActor=sceneCast();
  let path=[],destination=null,goalId=options.objective||null,near=null;
  let padX=0,padY=0,paused=false,destroyed=false,frame=0,lastFrame=null,lastPaint=-Infinity,clock=0;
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
    const scale=overview?Math.min(width/VIEW_WIDTH,height/VIEW_HEIGHT):
      Math.max(width/VIEW_WIDTH,Math.min(height/570,width/480));
    const vw=width/scale,vh=height/scale;
    const target=(value,view,extent)=>view>extent?(extent-view)/2:clamp(value-view/2,0,extent-view);
    const feet=projectPoint(player);
    const cx=target(feet.x,vw,VIEW_WIDTH),cy=target(feet.y-24,vh,VIEW_HEIGHT);
    const ease=immediate||motion?.matches?1:1-Math.exp(-dt*7.5);
    camera={x:camera.x+(cx-camera.x)*ease,y:camera.y+(cy-camera.y)*ease,scale};
  }
  function resize() {
    const box=canvas.getBoundingClientRect();
    if(box.width<=0||box.height<=0)return;
    width=box.width;height=box.height;dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    if(!manualCamera)overview=width>=850 && width>height;
    calcCamera(true);notify('onCamera',overview);paint();
  }
  function goalHere() {
    const objective=allRooms.get(goalId);
    return objective?(objective.floor===floor?objective:allRooms.get('Core'+floor)):null;
  }
  function paint() {
    if(destroyed)return;
    const t=motion?.matches?0:clock,goal=goalHere();
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.save();ctx.scale(camera.scale,camera.scale);ctx.translate(-camera.x,-camera.y);
    if(!surrounds[floor])surrounds[floor]=surroundPattern(ctx,floor);
    ctx.fillStyle=surrounds[floor];ctx.fillRect(camera.x,camera.y,width/camera.scale,height/camera.scale);
    const rooms=ROOMS[floor],cast=actorsOnFloor(floor,clock,motion?.matches);
    environment.drawGround(ctx,floor,t,rooms);
    if(path.length){drawRoute(ctx,player,path);marker(ctx,projectPoint(path[path.length-1]),t,false);}
    if(goal)marker(ctx,projectPoint(toDoor(goal)),t,true);
    const layers=rooms.map(room=>({room,depth:projectPoint({x:room.doorX,y:room.y+room.h*.92}).y}));
    for(const actor of [...cast.filter(a=>!a.stationed),player])layers.push({actor,depth:projectPoint(actor).y});
    layers.sort((a,b)=>a.depth-b.depth);
    const figure=actor=>{
      const pos=displayPosition(actor);
      ctx.save();
      if(actor===player){
        ctx.fillStyle='#47b9b877';ctx.strokeStyle='#245f68';ctx.lineWidth=1.8;
        ctx.beginPath();ctx.ellipse(pos.x,pos.y+1.7,18,5.6,0,0,Math.PI*2);ctx.fill();ctx.stroke();
        if(liftRide){const visibility=clamp((Math.abs(liftRide.elapsed-LIFT_DURATION/2)-.03)/.13,0,1);
          ctx.globalAlpha=visibility;ctx.translate(0,-31*(1-visibility));}
      }
      drawSceneActor(ctx,actor,pos,t,!!motion?.matches);
      if(actor===player&&!liftRide){
        ctx.fillStyle='#ffd257';ctx.strokeStyle='#293e46';ctx.lineWidth=1.7;
        ctx.beginPath();ctx.roundRect(pos.x-15,pos.y-79,30,16,7);ctx.fill();ctx.stroke();
        ctx.font='bold 11px "Noto Thai", sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
        ctx.fillStyle='#253942';ctx.fillText('คุณ',pos.x,pos.y-71);
      }
      ctx.restore();
    };
    for(const layer of layers){
      if(layer.actor){figure(layer.actor);continue;}
      const room=layer.room;
      environment.drawRoom(ctx,floor,room,t);
      if(liftRide&&room.kind==='lift')drawLiftDoors(ctx,room,liftRide.elapsed,liftRide.to-liftRide.from);
      const staff=cast.find(a=>a.stationed&&a.roomId===room.id);
      if(staff)figure(staff);
      environment.drawRoomFront(ctx,room);
    }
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
      if(dist>.05)player.facing=direction(GROUND[0]*dx+GROUND[2]*dy,GROUND[1]*dx+GROUND[3]*dy);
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
      const wx=GROUND[3]*dx-GROUND[2]*dy,wy=GROUND[0]*dy-GROUND[1]*dx;
      const unit=travel/Math.hypot(wx,wy);
      const p=manualStep(player,wx*unit,wy*unit,floor);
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
    tick(dt);
    if(stamp-lastPaint>=1000/30-1){paint();lastPaint=stamp;}
    if(!destroyed&&!paused&&!document.hidden)frame=requestAnimationFrame(run);
  }
  function schedule(){if(!destroyed&&!paused&&!document.hidden&&!frame){lastFrame=null;frame=requestAnimationFrame(run);}}
  function stopFrame(){if(frame)cancelAnimationFrame(frame);frame=0;lastFrame=null;lastPaint=-Infinity;}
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
    const scene=pointFromClient(e.clientX,e.clientY),p=groundPoint(scene);
    const object=roomAtScene(ROOMS[floor],scene);
    const actor=actorsOnFloor(floor,clock,motion?.matches).map(a=>({a,pos:displayPosition(a)}))
      .sort((a,b)=>b.pos.y-a.pos.y).find(({pos})=>Math.abs(pos.x-scene.x)<18 && scene.y>=pos.y-57 && scene.y<=pos.y+3);
    const doorstep=ROOMS[floor].find(r=>distance(p,toDoor(r))<22);
    if(actor&&(!object||actor.a.roomId===object.id||actor.pos.y>=projectPoint({x:object.doorX,y:object.y+object.h*.92}).y))walkTo(actor.a.roomId);
    else if(object||doorstep)walkTo((object||doorstep).id);
    else if(p.x<0||p.x>WORLD_WIDTH||p.y<0||p.y>WORLD_HEIGHT)return;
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
    setOverview(value){manualCamera=true;overview=Boolean(value);calcCamera(true);notify('onCamera',overview);paint();}
  };
}
