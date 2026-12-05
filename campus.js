import { act, getState, campusProgress } from './engine.js';
import { icon } from './icons.js';

// Hotspot bounds use pixels from the two original demo illustrations.
const rooms = {
  Emergency: { th:'ห้องฉุกเฉิน', en:'Emergency', floor:1, bounds:[48,3,164,74], icon:'bag', tint:'rose',
    detail:'อยู่ปีกซ้ายด้านใน ถัดจากจุดลงทะเบียน', },
  Registration: { th:'จุดลงทะเบียน', en:'Registration', floor:1, bounds:[48,82,151,96], icon:'clipboard', tint:'sand',
    detail:'เคาน์เตอร์ฝั่งซ้ายของโถงทางเข้า รับภารกิจรายวันและยืนยันรับรางวัลการฝึกที่นี่', route:'missions', action:'เปิดจุดลงทะเบียน' },
  Pharmacy: { th:'ห้องจ่ายยา', en:'Pharmacy', floor:1, bounds:[447,82,151,96], icon:'pill', tint:'mint',
    detail:'อยู่ฝั่งขวาของโถงทางเข้า เปิดแฟ้มเคสและฝึกตัดสินใจ หรือเข้าคิวฝึกจัดกล่องตามใบงาน', route:'practice', action:'เปิดโจทย์เภสัชกรรม' },
  Treatment: { th:'ห้องหัตถการ', en:'Treatment', floor:1, bounds:[432,3,165,74], icon:'shield', tint:'aqua',
    detail:'อยู่ปีกขวาด้านใน ถัดจากห้องจ่ายยา' },
  Information: { th:'ประชาสัมพันธ์', en:'Information', floor:1, bounds:[224,85,198,93], icon:'location', tint:'aqua',
    detail:'เคาน์เตอร์กลางโถงใกล้ประตูหลัก มีคู่มือและสถานะจุดบริการสำหรับผู้เริ่มฝึก', route:'info', action:'เปิดประชาสัมพันธ์' },
  Entrance: { th:'ทางเข้าหลัก', en:'Main entrance', floor:1, bounds:[266,180,112,58], icon:'building', tint:'plain',
    detail:'ทางเข้าอยู่ด้านหน้าอาคาร ตรงเข้ามาจะพบเคาน์เตอร์ประชาสัมพันธ์' },
  Core1: { th:'บันไดและลิฟต์', en:'Stairs & lift', floor:1, bounds:[224,1,198,70], icon:'layers', tint:'core',
    detail:'โถงด้านในมีบันไดสองข้างและลิฟต์ตรงกลาง เชื่อมไปคลังยาและห้องต่าง ๆ ชั้น 2', next:2 },
  OPD: { th:'ห้องตรวจโรค', en:'Outpatient', floor:2, bounds:[39,2,162,71], icon:'bag', tint:'aqua',
    detail:'ห้องตรวจผู้ป่วยนอกอยู่ปีกซ้าย ใกล้บันไดด้านใน' },
  Storage: { th:'คลังยา', en:'Drug storage', floor:2, bounds:[31,79,159,83], icon:'box', tint:'mint',
    detail:'อยู่กึ่งกลางปีกซ้าย ยื่นใบเบิกและตรวจรับสี่ช่องก่อนเพิ่มยอดกล่องเข้าคลังส่วนตัว', route:'warehouse', action:'เปิดคลังและใบเบิก' },
  Dental: { th:'ห้องทันตกรรม', en:'Dental clinic', floor:2, bounds:[32,165,157,68], icon:'shield', tint:'rose',
    detail:'อยู่ปีกซ้ายใกล้หน้าต่างด้านหน้า ถัดจากคลังยา' },
  Ward: { th:'หอผู้ป่วย', en:'Inpatient ward', floor:2, bounds:[438,1,173,71], icon:'bag', tint:'rose',
    detail:'อยู่ปีกขวาด้านใน ใกล้บันได ตรงข้ามห้องตรวจโรค' },
  Meeting: { th:'ห้องประชุม', en:'Meeting room', floor:2, bounds:[448,80,165,81], icon:'user', tint:'sand',
    detail:'อยู่กึ่งกลางปีกขวา ตรงข้ามคลังยา' },
  Lab: { th:'ห้องปฏิบัติการ', en:'Laboratory', floor:2, bounds:[449,164,164,69], icon:'flask', tint:'aqua',
    detail:'อยู่ปีกขวาด้านหน้า ตรงข้ามห้องทันตกรรม' },
  Lounge: { th:'โซนพักคอย', en:'Waiting lounge', floor:2, bounds:[207,82,228,110], icon:'clock', tint:'sand',
    detail:'พื้นที่พักคอยอยู่กลางชั้น ระหว่างคลังยาและห้องประชุม' },
  Core2: { th:'บันไดและลิฟต์', en:'Stairs & lift', floor:2, bounds:[213,1,202,71], icon:'layers', tint:'core',
    detail:'อยู่กลางโถงด้านใน เชื่อมกลับไปยังประชาสัมพันธ์และห้องจ่ายยาชั้น 1', next:1 }
};
const missions = {
  information:['แวะประชาสัมพันธ์','เปิดคู่มือที่จุดประชาสัมพันธ์ชั้น 1','info','location'],
  pharmacy:['แวะห้องจ่ายยา','เปิดคลังโจทย์เภสัชกรรมที่ห้องจ่ายยาชั้น 1','practice','pill'],
  storage:['แวะคลังยา','ตรวจยอดกล่องที่คลังยาชั้น 2','warehouse','box'],
  restock:['ตรวจรับของจากคลัง','ยืนยันตรวจรับใบเบิกสำเร็จ 1 ใบ','warehouse','check'],
  dispense:['ส่งใบงาน 3 ครั้ง','ตรวจทานและยืนยันส่งใบงานครบ 3 ครั้ง','queue','clipboard'],
};
const badges = {
  first_visit:['รู้จักโรงพยาบาล','แวะจุดบริการครั้งแรก','location'],
  first_case:['ใบงานแรก','ยืนยันส่งใบงานครั้งแรก','clipboard'],
  case_10:['ฝึกครบสิบใบงาน','ยืนยันส่งใบงานสะสม 10 ครั้ง','book'],
  resupply:['รับของเข้าคลัง','ตรวจรับใบเบิกสำเร็จครั้งแรก','box'],
  daily_hero:['ครบทุกภารกิจ','ทำภารกิจประจำวันครบชุด','target'],
};
const esc=v=>String(v??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const num=v=>Number(v||0).toLocaleString('th-TH');
const pageHeading=(h,p)=>`<header class="mc-page-head"><h1>${esc(h)}</h1><p>${esc(p)}</p></header>`;
const button=(label,action,id='',tone='primary',disabled=false)=>`<button type="button" class="mc-btn mc-btn--${tone}" data-do="${action}" data-id="${esc(id)}" ${disabled?'disabled':''}>${esc(label)}</button>`;
let floor=1, selectedRoom='Information';
const floors={1:{height:238,order:['Emergency','Core1','Treatment','Registration','Information','Pharmacy','Entrance']},
  2:{height:234,order:['OPD','Core2','Ward','Storage','Lounge','Meeting','Dental','Lab']}};
function setFloor(value) {
  if(!floors[value] || value===floor)return;
  floor=value;selectedRoom=value===1?'Information':'Storage';
}
function roomDetail() {
  const room=rooms[selectedRoom];
  const go=(target,label,primary)=>`<a href="#${target}" data-map-exit class="mc-btn ${primary?'mc-btn--primary':'mc-btn--secondary'}">${label}</a>`;
  let actions='';
  if(room.route)actions=go(room.route,room.action,true);
  if(selectedRoom==='Pharmacy')actions+=go('queue','ฝึกจัดกล่องตามใบงาน',false);
  if(room.next)actions=button('ไปชั้น '+room.next,'floor',String(room.next),'secondary');
  return `<div class="map-room-name"><span class="map-emblem">${icon(room.icon,23)}</span><div><small lang="en">${esc(room.en)}</small><h3>${esc(room.th)}</h3></div></div>
    <p>${esc(room.detail)}</p>${actions?`<div class="map-room-actions">${actions}</div>`:''}`;
}
function floorView(embedded) {
  const {height,order}=floors[floor];
  const title=embedded?'h2':'h1';
  const hotspot=id=>{
    const room=rooms[id],[x,y,w,h]=room.bounds;
    return `<button type="button" class="map-hotspot" data-do="room" data-id="${id}" title="${room.th}" aria-label="${room.th}" aria-pressed="${id===selectedRoom}" style="left:${100*x/646}%;top:${100*y/height}%;width:${100*w/646}%;height:${100*h/height}%"></button>`;
  };
  return `<section class="map-desk"><header class="map-heading"><div>${icon('building',24)}<${title}>แผนผังโรงพยาบาล</${title}></div><div class="mc-floor-switch" role="group" aria-label="เลือกชั้น">${[1,2].map(f=>`<button type="button" data-do="floor" data-id="${f}" aria-pressed="${floor===f}">ชั้น ${f}</button>`).join('')}</div></header>
    <div class="map-stage" role="group" aria-label="เลือกห้องบนแผนผังชั้น ${floor}">
      <img src="./assets/demo/floor-${floor}.webp" alt="แผนผังชั้น ${floor} มองจากทางเข้าด้านหน้า ลิฟต์และบันไดอยู่กลางด้านบน" width="646" height="${height}" draggable="false">
      ${order.map(hotspot).join('')}
    </div><div class="map-caption"><span>แตะห้องบนแผนที่เพื่อดูรายละเอียด</span><label>เลือกห้อง <select data-map-select>${order.map(id=>`<option value="${id}" ${id===selectedRoom?'selected':''}>${rooms[id].th}</option>`).join('')}</select></label></div>
    <div class="map-room-detail">${roomDetail()}</div></section>`;
}
// Directional keys follow the geometry of the artwork. Tab visits rooms in reading order.
function adjacentRoom(id,key){
  const vectors={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  const vector=vectors[key];if(!vector)return null;
  const center=([x,y,w,h])=>[x+w/2,y+h/2];
  const [x,y]=center(rooms[id].bounds),[dx,dy]=vector;
  let next=null,distance=Infinity;
  for(const candidate of floors[floor].order){
    const [cx,cy]=center(rooms[candidate].bounds),forward=(cx-x)*dx+(cy-y)*dy,side=Math.abs((cx-x)*dy-(cy-y)*dx);
    if(forward<=0 || side>forward)continue;
    const rank=forward+side*2;
    if(rank<distance){next=candidate;distance=rank;}
  }
  return next;
}
function missionView(p) {
  const allAccepted=p.missions.every(m=>m.accepted);
  const claimable=p.missions.some(m=>m.claimable);
  return pageHeading('จุดลงทะเบียน','รับภารกิจประจำวัน ติดตามผลงาน และรับรางวัลการฝึกที่ทำสำเร็จ')+`
    <section class="mc-panel"><div class="mc-section-head"><div><h2>ภารกิจรายวัน</h2><p>กิจกรรมตั้งแต่เที่ยงคืนตามเวลาไทยนับรวมได้ แม้เพิ่งกดรับภารกิจ</p></div><div class="mc-actions">
    ${!allAccepted?button('รับภารกิจทั้งหมด','register','all','secondary'):''}
    ${claimable?button('รับรางวัลที่พร้อมทั้งหมด','claim','all'):''}</div></div>
    <ul class="mc-missions">${p.missions.map(m=>{
      const [title,desc,route,glyph]=missions[m.id];
      const done=m.claimed&&!(m.carried>0);
      const tag=done?'รับรางวัลแล้ว':m.claimable?'พร้อมรับรางวัล':m.accepted?'รับภารกิจแล้ว':'ยังไม่ได้รับภารกิจ';
      return `<li><span class="mc-symbol">${icon(glyph,21)}</span><div class="mc-mission-main">
      <h3>${esc(title)}</h3><p>${esc(desc)}</p><div class="mc-count"><progress value="${Math.min(m.target,m.count)}" max="${m.target}" aria-label="ความคืบหน้า ${esc(title)}"></progress><span>${num(m.count)} / ${num(m.target)}</span></div>
      ${m.carried?`<small>รางวัลค้างรับจากวันก่อน ${num(m.carried)} ครั้ง</small>`:''}</div><div class="mc-mission-action">
      <span class="mc-status">${tag}</span><small class="mc-reward">${num(m.xp)} XP · ${num(m.rp)} RP</small>
      <div class="mc-actions">${!m.accepted?button('รับภารกิจ','register',m.id,'secondary'):''}${m.claimable?button('รับรางวัล','claim',m.id):m.accepted&&!done?button('ไปทำภารกิจ','nav',route,'secondary'):''}</div></div></li>`;
    }).join('')}</ul></section>
    <section class="mc-panel"><div class="mc-section-head"><div><h2>ตราความสำเร็จ</h2><p>สะสมจากกิจกรรมที่ทำในโปรไฟล์บนเครื่องนี้</p></div></div>
    <div class="mc-badges">${p.badges.map(b=>{
      const [label,detail,glyph]=badges[b.id];return `<article class="mc-badge ${b.unlocked?'mc-badge--earned':''}"><span class="mc-medal">${icon(glyph,23)}</span><div><h3>${label}</h3><p>${detail}</p><small>${b.unlocked?'ได้รับแล้ว':`${num(b.count)} / ${num(b.target)}`}</small></div></article>`;
    }).join('')}</div></section>`;
}
function infoView(s) {
  const ongoing=s.requests.filter(r=>!['received','rejected'].includes(r.status)).length;
  return pageHeading('ประชาสัมพันธ์','เริ่มฝึก ค้นหาห้อง และติดตามสถานะจุดบริการของคุณ')+`
    <section class="mc-panel"><div class="mc-section-head"><div><h2>ขั้นตอนสำหรับผู้เริ่มใช้</h2></div></div>
    <ol class="mc-steps">
      <li><div><h3>ลงทะเบียนภารกิจวันนี้</h3><p>เลือกภารกิจที่ต้องการฝึกก่อน หรือกลับมารับภายหลังในวันเดียวกัน</p></div>${button('จุดลงทะเบียน','nav','missions','secondary')}</li>
      <li><div><h3>เข้าเวรห้องจ่ายยา</h3><p>อ่านข้อมูลเคส ตัดสินใจทีละข้อ แล้วทบทวนเฉลยพร้อมแหล่งอ้างอิง</p></div>${button('เปิดโจทย์เภสัชกรรม','nav','practice','secondary')}</li>
      <li><div><h3>ฝึกจัดกล่องตามใบงาน</h3><p>เปิดคิว เทียบข้อมูลกล่องจำลองกับใบงานต้นฉบับ แล้วตรวจทานก่อนส่ง</p></div>${button('เข้าคิวฝึกจัดกล่อง','nav','queue','secondary')}</li>
      <li><div><h3>เบิกของเมื่อสต็อกไม่พอ</h3><p>พักใบงาน ยื่นใบเบิก ตรวจกล่องที่ส่งมา แล้วกลับไปทำใบงานเดิมต่อ</p></div>${button('คลังและใบเบิก','nav','warehouse','secondary')}</li>
    </ol></section>
    <div class="mc-info-grid"><section class="mc-panel"><div class="mc-section-head"><h2>สถานะจุดบริการ</h2></div><dl class="mc-stats">
      <div><dt>คิวรอรับบริการ</dt><dd>${num(s.queue.length)} คิว</dd></div><div><dt>ใบงานปัจจุบัน</dt><dd>${s.active?(s.active.paused?'พักไว้':'กำลังทำ'):'ว่าง'}</dd></div><div><dt>ใบเบิกระหว่างดำเนินการ</dt><dd>${num(ongoing)} ใบ</dd></div></dl>${button('ดูแผนผังทั้งสองชั้น','nav','map','secondary')}</section>
    <section class="mc-panel"><div class="mc-section-head"><h2>คำถามที่พบบ่อย</h2></div>
      <details class="mc-faq"><summary>ใบงานกับสต็อกเกี่ยวข้องกันอย่างไร</summary><p>การตรวจทานจะเช็กยอดคงเหลือ เมื่อยืนยันส่ง ระบบจึงตัดกล่องออกจากคลังตามจำนวนที่จ่าย</p></details>
      <details class="mc-faq"><summary>ต้องทำอย่างไรถ้ากล่องที่ได้รับผิด</summary><p>เปรียบเทียบป้าย ความแรงจำลอง จำนวน และวันหมดอายุ จากนั้นกดขอให้เจ้าหน้าที่แก้ของ แล้วตรวจรับอีกครั้ง</p></details>
      <details class="mc-faq"><summary>กลับมาเปิดดูผลภายหลังได้ที่ไหน</summary><p>เปิดประวัติการฝึกแล้วเลือกรายการเพื่อดูคะแนนและผลรายช่อง บันทึกนี้อยู่ในเบราว์เซอร์ที่ใช้ฝึก</p>${button('เปิดประวัติการฝึก','nav','history','secondary')}</details>
    </section></div>`;
}
export function renderCampus(root,route,ctx) {
  if(route==='map'){
    const saved=history.state?.mcsMapReturn;
    if(saved && saved.embedded===Boolean(ctx.embedded) && Object.hasOwn(rooms,saved.room)){
      selectedRoom=saved.room;floor=rooms[selectedRoom].floor;
    }
    root.innerHTML='<div class="mc-campus mc-campus-map"><div data-map-content></div><span class="map-announcement" role="status"></span></div>';
    const host=root.firstElementChild,content=host.querySelector('[data-map-content]'),status=host.querySelector('[role=status]');
    const draw=()=>{content.innerHTML=floorView(ctx.embedded)};
    const spot=id=>content.querySelector(`.map-hotspot[data-id="${id}"]`);
    const choose=id=>{
      if(!Object.hasOwn(rooms,id)||rooms[id].floor!==floor)return;
      selectedRoom=id;
      content.querySelectorAll('.map-hotspot').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===id)));
      content.querySelector('[data-map-select]').value=id;
      content.querySelector('.map-room-detail').innerHTML=roomDetail();
      status.textContent=rooms[id].th+' · '+rooms[id].detail;
    };
    draw();
    if(saved && saved.embedded===Boolean(ctx.embedded) && Object.hasOwn(rooms,saved.room)){
      const state={...history.state};delete state.mcsMapReturn;history.replaceState(state,'');
      requestAnimationFrame(()=>{if(host.isConnected)spot(selectedRoom)?.focus()});
    }
    host.addEventListener('click',event=>{
      const go=event.target.closest('[data-map-exit]');
      if(go && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey){
        history.replaceState({...history.state,mcsMapReturn:{room:selectedRoom,embedded:Boolean(ctx.embedded)}},'');
        return;
      }
      const control=event.target.closest('button[data-do]');
      if(!control)return;
      if(control.dataset.do==='room')choose(control.dataset.id);
      if(control.dataset.do==='floor'){
        setFloor(Number(control.dataset.id));draw();
        content.querySelector(`.mc-floor-switch [data-id="${floor}"]`).focus({preventScroll:true});
        status.textContent='แผนผังชั้น '+floor+' เลือก '+rooms[selectedRoom].th;
      }
    });
    host.addEventListener('change',event=>{if(event.target.matches('[data-map-select]'))choose(event.target.value)});
    host.addEventListener('keydown',event=>{
      const current=event.target.closest('.map-hotspot');
      if(!current || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key))return;
      event.preventDefault();const next=adjacentRoom(current.dataset.id,event.key);
      if(next){choose(next);spot(next).focus({preventScroll:true});}
    });
    return;
  }
  if(route==='info')act('visit',{id:'Information'});
  if(route==='missions')act('visit',{id:'Registration'});
  const s=getState();
  const content=route==='missions'?missionView(campusProgress(s)):infoView(s);
  root.innerHTML=`<div class="mc-campus">${content}<div class="mc-error" role="alert" tabindex="-1" hidden></div></div>`;
  root.firstElementChild.addEventListener('click',e=>{
    const control=e.target.closest('button[data-do]');if(!control || control.disabled)return;
    const {do:op,id}=control.dataset;
    try{
      if(op==='nav')return ctx.navigate(id);
      if(op==='register'||op==='claim') {
        act(op==='register'?'registerMission':'claimMission',{id});
        ctx.notify(op==='register'?'รับภารกิจแล้ว':'บันทึกรางวัลการฝึกแล้ว');
      }
      ctx.refresh();
    }catch(err){
      const msg=root.querySelector('.mc-error');msg.hidden=false;msg.textContent=err.message;msg.focus();
    }
  });
}
