import { icon } from './icons.js';
import { getPracticeSummary, loadPracticeCases } from './practice.js';
import { renderCampus } from './campus.js?v=2';

const art = name => './assets/demo/' + name + '.webp';
const safe = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[ch]));
const link = (hash, name, cls='demo-link') => '<a class="'+cls+'" href="#'+hash+'">'+name+'</a>';

export function welcome(root) {
  root.innerHTML = `<section class="demo-intro"><h1 class="visually-hidden">MCS Micro Care Simulation โรงพยาบาลจำลอง</h1>
    <div class="demo-splash"><img class="splash-art" src="${art('welcome')}" width="646" height="364" fetchpriority="high" alt="ทีมโรงพยาบาล MCS หน้าอาคารท่ามกลางดอกซากุระ">
    <a class="splash-start" href="#entry"><span class="visually-hidden">เริ่มเกม</span></a></div>
    <div class="splash-tools">${link('practice','เข้าโจทย์เภสัชกรรมโดยตรง')}<button data-guide>${icon('book',17)} คู่มือการฝึก</button></div></section>`;
}

export function entry(root) {
  root.innerHTML = `<section class="demo-intro"><div class="entry-stage"><img class="entry-art" src="${art('entry')}" width="647" height="364" alt="">
    <div class="entry-card"><h1>เข้าสู่โรงพยาบาล</h1><button class="demo-gold" data-enter="device">${icon('user',20)} ใช้โปรไฟล์บนเครื่องนี้</button>
    <button class="demo-secondary" data-enter="guest">ทดลองแบบผู้เยี่ยมชม</button><p>โปรไฟล์เก็บผลไว้ฝึกต่อได้ ส่วนผู้เยี่ยมชมจะเริ่มใหม่เมื่อรีเฟรช</p></div>
    <div class="splash-tools entry-footer">${link('welcome','กลับหน้าเริ่ม')}<button data-guide>วิธีบันทึกผลการฝึก</button></div></div></section>`;
}

const roles = [['pharmacist','เภสัชกร'],['doctor','แพทย์'],['nurse','พยาบาล'],['dentist','ทันตแพทย์'],['lab-technologist','นักเทคนิคการแพทย์']];
export function rolesPage(root,profile) {
  root.innerHTML = `<section class="role-board"><header class="role-banner"><h1><img src="${art('role-heading')}" width="249" height="73" alt="เลือกบทบาท"></h1></header>
    <div class="role-layout"><section class="role-choices"><h2>เลือกวิชาชีพ</h2><ul class="role-roster">${roles.map(([id,title],i)=>`<li class="${i?'locked-role':'selected-role'}">
    <img src="${art(id)}" alt=""><span><b>${title}</b><small>${i?'ยังไม่เปิดฝึก':'เปิดฝึกแล้ว'}</small></span></li>`).join('')}</ul></section>
    <article class="role-feature"><div class="role-portrait"><img src="${art('pharmacist')}" alt="ตัวละครเภสัชกรจากเดโม MCS" width="135" height="113"></div><div class="role-detail">
    <p lang="en">PHARMACIST</p><h2>เภสัชกร</h2><ul class="role-skills"><li>ตรวจใบสั่งและฉลากยา</li><li>ค้นหาความเสี่ยงก่อนจ่าย</li><li>อธิบายวิธีใช้ยาให้ผู้ป่วย</li></ul></div></article></div>
    <form class="role-actions" id="begin-shift">${link('entry','‹ ย้อนกลับ')}${profile.mode==='device'?`<label>ชื่อผู้เล่น <input name="nickname" autocomplete="nickname" placeholder="ชื่อเล่น (ไม่บังคับ)" maxlength="96" value="${profile.registered?safe(profile.name):''}"></label>`:'<span>ผู้เยี่ยมชม</span>'}
    <button class="demo-gold" type="submit">เข้าเวรเภสัชกร ▸</button></form></section>`;
}

export function home(root,ctx) {
  const summary=getPracticeSummary();
  const resume=summary.activeCount && summary.lastCaseId;
  root.innerHTML=`<section class="shift-home"><header class="shift-heading"><div><p lang="en">MICRO CARE SIMULATION</p><h1>โรงพยาบาล MCS</h1></div>
    <a class="demo-gold" href="#practice${resume?'/'+encodeURIComponent(summary.lastCaseId):''}">${icon('pill',21)} ${resume?'ทำโจทย์ต่อ':'เข้าเวรห้องจ่ายยา'}</a></header>
    <div data-campus-map></div><section class="shift-cases"><header class="demo-heading"><h2>โจทย์ประจำห้องจ่ายยา</h2>${link('practice','ดูโจทย์ทั้งหมด ›')}</header>
    <div class="shift-case-list"></div></section></section>`;
  const map=root.querySelector('[data-campus-map]');
  const redraw=()=>renderCampus(map,'map',{...ctx,embedded:true,refresh:redraw});
  redraw();
  const list=root.querySelector('.shift-case-list');
  loadPracticeCases().then(cases=>{
    if(!list.isConnected)return;
    list.innerHTML=cases.slice(0,3).map(c=>`<a class="shift-case" href="#practice/${encodeURIComponent(c.id)}"><small>${safe(c.category)}</small>
      <strong>${safe(c.title)}</strong><span>${safe(c.minutes)} นาที · ${safe(c.steps.length)} การตัดสินใจ ›</span></a>`).join('');
  }).catch(()=>{if(list.isConnected)list.textContent='โหลดรายการโจทย์ไม่ได้ กรุณาลองอีกครั้ง';});
}

export function addPracticeEntry(root,history) {
  const summary=getPracticeSummary();
  const panel=document.createElement('section');
  panel.className='practice-crosslink';
  panel.innerHTML=history?`<div><h2>ผลโจทย์เภสัชกรรม</h2><p>ทำจบ ${summary.completed} เคส · ฝึกทั้งหมด ${summary.attempts} ครั้ง</p></div>${link('practice/history','ดูผลรายข้อ','demo-secondary')}`
    :`<div><h2>โจทย์เภสัชกรรมพร้อมเฉลย</h2><p>ฝึกตัดสินใจจากเหตุการณ์ที่มีรายงานและสถานการณ์ประยุกต์ พร้อมอ่านแหล่งอ้างอิง</p></div>${link('practice','เลือกโจทย์','demo-gold')}`;
  const heading=root.querySelector('header');
  if(heading)heading.after(panel);else root.prepend(panel);
}
