import { icon } from './icons.js';
import { getPracticeSummary } from './practice.js';
import { mountTitleScene } from './title-scene.js';
import { drawActor } from './world-actors.js';

const safe=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const logo='<span class="lettermark" role="img" aria-label="MCS · Micro Care Simulation"><span class="lettermark-type" aria-hidden="true"><b>M</b><b>C</b><b>S</b><i>+</i></span><span class="lettermark-ribbon" aria-hidden="true">MICRO CARE SIMULATION</span></span>';

export function welcome(root){
  root.innerHTML=`<section class="game-title"><canvas class="title-scenery" aria-hidden="true"></canvas>
    <header class="title-identity"><h1>${logo}</h1><p>โรงพยาบาลจำลอง</p></header>
    <div class="title-commands"><a class="game-start" href="#entry">เริ่มเกม <span aria-hidden="true">➜</span></a></div>
    <button class="title-help" data-guide aria-label="วิธีเล่น">${icon('book',20)}</button></section>`;
  return mountTitleScene(root.querySelector('canvas'));
}
export function entry(root){
  root.innerHTML=`<section class="game-title game-entry"><canvas class="title-scenery" aria-hidden="true"></canvas>
    <header class="title-identity">${logo}</header><div class="game-entry-panel">
      <div class="entry-symbol" aria-hidden="true">${icon('bag',26)}</div><h1>เข้าสู่โรงพยาบาล</h1><button class="game-start" data-enter="device">${icon('user',21)} เล่นด้วยโปรไฟล์บนเครื่อง</button>
      <button class="demo-secondary" data-enter="guest">เล่นแบบผู้เยี่ยมชม</button>
      <p>โปรไฟล์บนเครื่องเก็บเวรไว้เล่นต่อได้ ผู้เยี่ยมชมเริ่มใหม่เมื่อรีเฟรช</p></div>
    <a class="title-back" href="#welcome">‹ ย้อนกลับ</a></section>`;
  return mountTitleScene(root.querySelector('canvas'),{variant:'entry'});
}
const roles=[['player','เภสัชกร'],['doctor','แพทย์'],['nurse','พยาบาล'],['dentist','ทันตแพทย์'],['lab','นักเทคนิคการแพทย์']];
export function rolesPage(root,profile){
  root.innerHTML=`<section class="role-board"><header class="role-banner"><h1>เลือกบทบาท</h1></header>
    <div class="role-layout"><section class="role-choices"><h2>เลือกวิชาชีพ</h2><ul class="role-roster">${roles.map(([id,title],i)=>`<li class="${i?'locked-role':'selected-role'}"><canvas data-role-art="${id}" width="100" height="100" aria-hidden="true"></canvas><span><b>${title}</b><small>${i?'ยังไม่เปิดฝึก':'เปิดฝึกแล้ว'}</small></span></li>`).join('')}</ul></section>
    <article class="role-feature"><div class="role-portrait"><canvas data-role-art="player" width="220" height="220" aria-hidden="true"></canvas></div><div class="role-detail"><p lang="en">MCS &nbsp; / &nbsp; PHARMACIST</p><h2>เภสัชกร</h2><ul class="role-skills"><li>รับเวรและค้นแฟ้มที่คลังยา</li><li>ตรวจใบสั่งและฉลากยา</li><li>ตัดสินใจแล้วส่งเวร</li></ul></div></article></div>
    <form class="role-actions" id="begin-shift"><a class="demo-link" href="#entry">‹ ย้อนกลับ</a>${profile.mode==='device'?`<label>ชื่อผู้เล่น <input name="nickname" autocomplete="nickname" placeholder="ชื่อเล่น (ไม่บังคับ)" maxlength="96" value="${profile.registered?safe(profile.name):''}"></label>`:'<span>ผู้เยี่ยมชม</span>'}
    <button class="game-start" type="submit">เข้าเวรเภสัชกร ▸</button></form></section>`;
  const portraits=[...root.querySelectorAll('canvas')],featured=root.querySelector('.role-portrait canvas'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0;
  function paint(ms){
    for(const canvas of ms===0?portraits:[featured]){const ctx=canvas.getContext('2d');ctx.clearRect(0,0,canvas.width,canvas.height);drawActor(ctx,{x:canvas.width/2,y:canvas.height*.91,role:canvas.dataset.roleArt,facing:'down',walking:false,phase:1,scale:canvas.height/66,reducedMotion:reduced||canvas!==featured},ms/1000);}
    if(!reduced)frame=requestAnimationFrame(paint);
  }
  paint(0);return ()=>cancelAnimationFrame(frame);
}
export function addPracticeEntry(root,history){
  const summary=getPracticeSummary();
  const panel=document.createElement('section');
  panel.className='practice-crosslink';
  panel.innerHTML=history?`<div><h2>ผลโจทย์เภสัชกรรม</h2><p>ทำจบ ${summary.completed} เคส · ฝึกทั้งหมด ${summary.attempts} ครั้ง</p></div><a href="#practice/history" class="demo-secondary">ดูผลรายข้อ</a>`:`<div><h2>โจทย์เภสัชกรรมพร้อมเฉลย</h2><p>ฝึกตัดสินใจจากเหตุการณ์ที่มีรายงานและสถานการณ์ประยุกต์ พร้อมอ่านแหล่งอ้างอิง</p></div><a href="#practice" class="demo-gold">เลือกโจทย์</a>`;
  const heading=root.querySelector('header');if(heading)heading.after(panel);else root.prepend(panel);
}