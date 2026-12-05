import { act, getState, campusProgress } from './engine.js';
import { icon } from './icons.js';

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
