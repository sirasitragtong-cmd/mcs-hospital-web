import { act, getState, campusProgress } from './engine.js';
import { icon } from './icons.js';

// Positions follow the two floor plans in the hospital demo, viewed from the main entrance.
const rooms = {
  Emergency: { th:'ห้องฉุกเฉิน', en:'Emergency', floor:1, pos:'left-top', icon:'bag', tint:'rose',
    detail:'อยู่ปีกซ้ายด้านใน ถัดจากจุดลงทะเบียน', },
  Registration: { th:'จุดลงทะเบียน', en:'Registration', floor:1, pos:'left-bottom', icon:'clipboard', tint:'sand',
    detail:'เคาน์เตอร์ฝั่งซ้ายของโถงทางเข้า รับภารกิจรายวันและยืนยันรับรางวัลการฝึกที่นี่', route:'missions', action:'เปิดจุดลงทะเบียน' },
  Pharmacy: { th:'ห้องจ่ายยา', en:'Pharmacy', floor:1, pos:'right-bottom', icon:'pill', tint:'mint',
    detail:'อยู่ฝั่งขวาของโถงทางเข้า เปิดคิว อ่านใบงานต้นฉบับ และตรวจทานกล่องก่อนส่งมอบ', route:'queue', action:'เข้าห้องจ่ายยา' },
  Treatment: { th:'ห้องหัตถการ', en:'Treatment', floor:1, pos:'right-top', icon:'shield', tint:'aqua',
    detail:'อยู่ปีกขวาด้านใน ถัดจากห้องจ่ายยา' },
  Information: { th:'ประชาสัมพันธ์', en:'Information', floor:1, pos:'center-mid', icon:'location', tint:'aqua',
    detail:'เคาน์เตอร์กลางโถงใกล้ประตูหลัก มีคู่มือและสถานะจุดบริการสำหรับผู้เริ่มฝึก', route:'info', action:'เปิดประชาสัมพันธ์' },
  Entrance: { th:'ทางเข้าหลัก', en:'Main entrance', floor:1, pos:'center-entry', icon:'building', tint:'plain',
    detail:'ทางเข้าอยู่ด้านหน้าอาคาร ตรงเข้ามาจะพบเคาน์เตอร์ประชาสัมพันธ์' },
  Core1: { th:'บันไดและลิฟต์', en:'Stairs & lift', floor:1, pos:'center-top', icon:'layers', tint:'core',
    detail:'โถงด้านในมีบันไดสองข้างและลิฟต์ตรงกลาง เชื่อมไปคลังยาและห้องต่าง ๆ ชั้น 2', next:2 },
  OPD: { th:'ห้องตรวจโรค', en:'Outpatient', floor:2, pos:'left-top', icon:'bag', tint:'aqua',
    detail:'ห้องตรวจผู้ป่วยนอกอยู่ปีกซ้าย ใกล้บันไดด้านใน' },
  Storage: { th:'คลังยา', en:'Drug storage', floor:2, pos:'left-mid', icon:'box', tint:'mint',
    detail:'อยู่กึ่งกลางปีกซ้าย ยื่นใบเบิกและตรวจรับสี่ช่องก่อนเพิ่มยอดกล่องเข้าคลังส่วนตัว', route:'warehouse', action:'เปิดคลังและใบเบิก' },
  Dental: { th:'ห้องทันตกรรม', en:'Dental clinic', floor:2, pos:'left-bottom', icon:'shield', tint:'rose',
    detail:'อยู่ปีกซ้ายใกล้หน้าต่างด้านหน้า ถัดจากคลังยา' },
  Ward: { th:'หอผู้ป่วย', en:'Inpatient ward', floor:2, pos:'right-top', icon:'bag', tint:'rose',
    detail:'อยู่ปีกขวาด้านใน ใกล้บันได ตรงข้ามห้องตรวจโรค' },
  Meeting: { th:'ห้องประชุม', en:'Meeting room', floor:2, pos:'right-mid', icon:'user', tint:'sand',
    detail:'อยู่กึ่งกลางปีกขวา ตรงข้ามคลังยา' },
  Lab: { th:'ห้องปฏิบัติการ', en:'Laboratory', floor:2, pos:'right-bottom', icon:'flask', tint:'aqua',
    detail:'อยู่ปีกขวาด้านหน้า ตรงข้ามห้องทันตกรรม' },
  Lounge: { th:'โซนพักคอย', en:'Waiting lounge', floor:2, pos:'center-mid', icon:'clock', tint:'sand',
    detail:'พื้นที่พักคอยอยู่กลางชั้น ระหว่างคลังยาและห้องประชุม' },
  Core2: { th:'บันไดและลิฟต์', en:'Stairs & lift', floor:2, pos:'center-top', icon:'layers', tint:'core',
    detail:'อยู่กลางโถงด้านใน เชื่อมกลับไปยังประชาสัมพันธ์และห้องจ่ายยาชั้น 1', next:1 }
};
const missions = {
  information:['แวะประชาสัมพันธ์','เปิดคู่มือที่จุดประชาสัมพันธ์ชั้น 1','info','location'],
  pharmacy:['แวะห้องจ่ายยา','เข้าดูคิวที่ห้องจ่ายยาชั้น 1','queue','pill'],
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
function setFloor(value) { floor=value; selectedRoom=floor===1?'Information':'Storage'; }
function floorView() {
  const room=rooms[selectedRoom];
  const available=Object.entries(rooms).filter(([,r])=>r.floor===floor);
  const details=room.route?button(room.action,'nav',room.route):room.next?button('ดูแผนผังชั้น '+room.next,'floor',String(room.next),'secondary'):'';
  return pageHeading('แผนผังโรงพยาบาล','เลือกชั้นและแตะห้องเพื่อดูตำแหน่ง หรือเปิดจุดบริการ')+`
    <div class="mc-map-layout"><section class="mc-panel mc-plan-panel">
      <div class="mc-plan-head"><h2>แผนผังชั้น ${floor}</h2><div class="mc-floor-switch" role="group" aria-label="เลือกชั้น">${[1,2].map(f=>`<button type="button" data-do="floor" data-id="${f}" aria-pressed="${floor===f}">ชั้น ${f}</button>`).join('')}</div></div>
      <div class="mc-blueprint"><div class="mc-plan mc-plan--${floor}" role="group" aria-label="ห้องบนชั้น ${floor}">
        ${available.map(([id,r])=>`<button type="button" data-do="room" data-id="${id}" class="mc-room mc-room--${r.pos} mc-room--${r.tint}" aria-pressed="${id===selectedRoom}">
          <span class="mc-room-icon">${icon(r.icon,20)}</span><strong>${r.th}</strong><small lang="en">${r.en}</small></button>`).join('')}
        <span class="mc-hall" aria-hidden="true"></span></div><div class="mc-front">ด้านหน้าอาคาร</div></div>
    </section><aside class="mc-panel mc-room-detail" aria-live="polite">
      <span class="mc-symbol mc-symbol--${room.tint}">${icon(room.icon,27)}</span><p class="mc-eyeline">ชั้น ${room.floor}</p><h2>${esc(room.th)}</h2><p lang="en" class="mc-room-en">${esc(room.en)}</p><p class="mc-detail-text">${esc(room.detail)}</p>
      ${details}</aside></div>`;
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
      <li><div><h3>รับคิวและทำใบงาน</h3><p>เทียบข้อมูลกล่องจำลองกับใบงานต้นฉบับ แล้วตรวจทานก่อนส่ง</p></div>${button('ห้องจ่ายยา','nav','queue','secondary')}</li>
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
  if(route==='info')act('visit',{id:'Information'});
  if(route==='missions')act('visit',{id:'Registration'});
  const s=getState();
  const content=route==='map'?floorView():route==='missions'?missionView(campusProgress(s)):infoView(s);
  root.innerHTML=`<div class="mc-campus">${content}<div class="mc-error" role="alert" tabindex="-1" hidden></div></div>`;
  root.firstElementChild.addEventListener('click',e=>{
    const control=e.target.closest('button[data-do]');if(!control || control.disabled)return;
    const {do:op,id}=control.dataset;
    try{
      if(op==='nav')return ctx.navigate(id);
      if(op==='floor')setFloor(Number(id));
      if(op==='room')selectedRoom=id;
      if(op==='register'||op==='claim') {
        act(op==='register'?'registerMission':'claimMission',{id});
        ctx.notify(op==='register'?'รับภารกิจแล้ว':'บันทึกรางวัลการฝึกแล้ว');
      }
      ctx.refresh();
      if(op==='floor'||op==='room')root.querySelector(`button[data-do="${op}"][data-id="${id}"]`)?.focus({preventScroll:true});
    }catch(err){
      const msg=root.querySelector('.mc-error');msg.hidden=false;msg.textContent=err.message;msg.focus();
    }
  });
}
