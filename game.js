import {createWorld,ROOMS} from './world-play.js';
import {getMode} from './session.js';
import {drawActor} from './world-actors.js';
import {icon} from './icons.js';

const roomIcons={Emergency:'bag',Core1:'layers',Core2:'layers',Treatment:'shield',Registration:'clipboard',Information:'book',Pharmacy:'pill',Entrance:'building',OPD:'bag',Ward:'bed',Storage:'pill',Lounge:'seat',Meeting:'people',Dental:'tooth',Lab:'flask'};
const routes={Pharmacy:'practice',Storage:'warehouse'};
const positionKey='mcs-game-position-v1';
let guestPosition;
window.addEventListener('mcs-mode-change',()=>{guestPosition=undefined;});

export function renderGame(root,{navigate}){
  root.innerHTML=`<section class="live-hospital" aria-label="โรงพยาบาล MCS">
    <header class="game-hud">
      <div class="hud-left"><div class="crew-card"><span class="crew-face"><canvas width="112" height="108" data-crew aria-hidden="true"></canvas></span><span class="crew-info"><strong>เภสัชกร</strong><span class="crew-role">ห้องจ่ายยา</span></span></div></div>
      <div class="floor-plaque"><span class="floor-symbol">${icon('building',22)}</span><h1 data-floor></h1></div>
      <div class="hud-right"><button class="hud-square" data-act="directory" aria-label="ป้ายบอกทาง">${icon('layers',22)}</button></div>
    </header>
    <div class="game-stage"><canvas class="world-canvas" tabindex="0" aria-label="เดินด้วยลูกศรหรือ WASD กด E เมื่อถึงห้อง หรือแตะห้องเพื่อเดินไป"></canvas>
      <button class="map-lens hud-square" data-act="camera" aria-label="สลับมุมกล้อง">${icon('zoom',22)}</button>
    </div>
    <footer class="game-controls"><div class="walk-help"><span class="key-cluster"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span> เดิน หรือแตะจุดหมาย</div>
      <div class="game-pad" role="group" aria-label="เดิน">${[['up','ขึ้น','▲'],['left','ซ้าย','◀'],['down','ลง','▼'],['right','ขวา','▶']].map(([id,name,label])=>`<button data-dir="${id}" aria-label="เดิน${name}">${label}</button>`).join('')}</div>
      <div class="control-actions"><button class="game-direction" data-act="directory">${icon('location',19)} ไปยังห้อง</button><button class="game-action" data-act="interact" disabled><kbd>E</kbd><span>เข้าห้อง</span></button></div>
    </footer>
    <span class="visually-hidden" aria-live="polite" data-status></span>
    <dialog class="game-panel" aria-labelledby="game-panel-title"><header class="game-panel-head"><h2 id="game-panel-title" tabindex="-1"></h2><button class="hud-square" data-act="close" aria-label="ปิด">${icon('close',18)}</button></header><div class="game-panel-content"></div></dialog></section>`;
  const one=selector=>root.querySelector(selector);
  const canvas=one('.world-canvas'),panel=one('dialog'),title=one('#game-panel-title'),content=one('.game-panel-content');
  const guest=getMode()==='guest';
  let start=guest?guestPosition:null,world,lastSave=0,disposed=false;
  if(!guest){try{start=JSON.parse(sessionStorage.getItem(positionKey));}catch{}}
  function save(pos,force=false){
    if(guest){guestPosition=pos;return;}
    if(!force&&Date.now()-lastSave<500)return;
    try{sessionStorage.setItem(positionKey,JSON.stringify(pos));lastSave=Date.now();}catch{}
  }
  const persist=()=>save(world.getState(),true);
  function openPanel(name,markup){
    title.textContent=name;content.innerHTML=markup;content.scrollTop=0;
    if(!panel.open)panel.showModal();
    world.pause(true);title.focus({preventScroll:true});
  }
  function enter(room){
    if(routes[room.id]){persist();navigate(routes[room.id]);return;}
    const pharmacy=room.floor===1;
    openPanel(room.name,`<p class="room-note">${pharmacy?'ห้องจ่ายยาอยู่ปีกขวาของชั้นนี้':'คลังยาอยู่ปีกซ้ายของชั้นนี้'}</p>
      <div class="npc-options"><button class="game-start" data-go="${pharmacy?'Pharmacy':'Storage'}">${pharmacy?'เดินไปห้องจ่ายยา':'เดินไปคลังยา'}</button><button class="demo-secondary" data-act="close">เดินต่อ</button></div>`);
  }
  function directory(){
    const floor=world.getState().floor;
    openPanel('ป้ายบอกทาง',`<div class="floor-directory">${[1,2].map(f=>`<section><h3>ชั้น ${f}${f===floor?' · คุณอยู่ที่นี่':''}</h3><div>${ROOMS[f].map(r=>`<button type="button" class="room-sign" data-go="${r.id}" data-room="${r.id}" ${routes[r.id]?'data-goal':''}><i>${icon(roomIcons[r.id],19)}</i><span>${r.name}</span><b aria-hidden="true">›</b></button>`).join('')}</div></section>`).join('')}</div>`);
  }
  const crew=one('[data-crew]');
  drawActor(crew.getContext('2d'),{x:56,y:155,scale:2.5,role:'player',facing:'down',walking:false,phase:0,reducedMotion:true},0);
  world=createWorld(canvas,{floor:start?.floor||1,position:start,onMove:save,onInteract:enter,
    onNear:room=>{const btn=one('[data-act=interact]');btn.disabled=!room;btn.querySelector('span').textContent=room?.name||'เข้าห้อง';if(room)one('[data-status]').textContent='ถึง'+room.name;},
    onFloor:floor=>{one('[data-floor]').textContent='ชั้น '+floor+' · '+(floor===1?'โถงบริการ':'แผนกผู้ป่วย');},
    onCamera:overview=>{const lens=one('.map-lens');lens.title=overview?'ซูมตามตัวละคร':'ดูภาพรวมทั้งชั้น';lens.setAttribute('aria-label',lens.title);lens.classList.toggle('zoom-out',!overview);}
  });
  panel.addEventListener('close',()=>{if(!disposed&&!panel.open){world.pause(false);canvas.focus({preventScroll:true});}});
  one('.live-hospital').addEventListener('click',e=>{
    const button=e.target.closest('button');if(!button)return;
    if(button.dataset.go){panel.close();world.pause(false);world.walkTo(button.dataset.go,{interact:true});return;}
    switch(button.dataset.act){
      case 'close':panel.close();break;
      case 'camera':world.setOverview(!world.getState().overview);canvas.focus({preventScroll:true});break;
      case 'directory':directory();break;
      case 'interact':world.interact();break;
    }
  });
  const dirs={up:[0,-1],left:[-1,0],down:[0,1],right:[1,0]};
  for(const button of root.querySelectorAll('[data-dir]')){
    const move=()=>world.setDirection(...dirs[button.dataset.dir]),stop=()=>world.setDirection(0,0);
    button.onpointerdown=e=>{e.preventDefault();button.setPointerCapture(e.pointerId);move();};
    button.onpointerup=button.onpointercancel=button.onlostpointercapture=stop;
    button.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();move();}};
    button.onkeyup=button.onblur=stop;
  }
  window.addEventListener('pagehide',persist);
  return {destroy(){disposed=true;persist();window.removeEventListener('pagehide',persist);world.destroy();if(panel.open)panel.close();}};
}
