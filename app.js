import { getState, act, getMode, setMode, campusProgress } from './engine.js';
import { renderStation } from './stations.js';
import { renderCampus } from './campus.js?v=2';
import { renderProfile, getProfile, saveDeviceNickname } from './profile.js?v=2';
import { renderLibrary } from './library.js';
import { renderPractice } from './practice.js';
import { welcome, entry, rolesPage, addPracticeEntry } from './hospital.js';
import { renderGame } from './game.js';
import { currentShift } from './shift.js';
import { icon } from './icons.js';

const routes = {
  welcome:['หน้าเริ่ม','home'],entry:['เลือกโปรไฟล์','user'],roles:['เลือกบทบาท','user'],
  home:['โรงพยาบาล MCS','home'],practice:['โจทย์เภสัชกรรม','pill'],map:['แผนผังโรงพยาบาล','building'],
  missions:['ลงทะเบียนและภารกิจ','target'],history:['ประวัติการฝึก','history'],queue:['ฝึกจ่ายกล่องตามใบงาน','clipboard'],
  warehouse:['คลังและใบเบิก','box'],library:['คลังใบงานผู้สอน','book'],info:['ประชาสัมพันธ์','location'],
  rankings:['อันดับกลุ่มฝึก','layers'],profile:['โปรไฟล์ของฉัน','user'],settings:['ตั้งค่าการฝึก','sliders'],
  assessment:['ส่งและตรวจใบประเมิน','shield'],author:['พื้นที่ผู้จัดทำเคส','clipboard']
};
const main=document.getElementById('main'), nav=document.getElementById('nav'), side=document.getElementById('side');
const guide=document.getElementById('guide'), menu=document.getElementById('menu'), scrim=document.getElementById('scrim');
function currentPath() {
  const hash=location.hash.slice(1);
  return Object.hasOwn(routes,hash)||/^practice\/[a-zA-Z0-9_-]+$/.test(hash)?hash:'welcome';
}
function navigate(route) {
  if(currentPath()===route)refresh();
  else location.hash=route;
}
let toastTimer,activeView;
function pauseView(){activeView?.pause?.(document.body.classList.contains('menu-open')||guide.open);}
function notify(message) {
  const node=document.getElementById('notice');
  node.textContent=message;node.classList.add('show');
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove('show'),3500);
}
function setMenu(open) {
  document.body.classList.toggle('menu-open',open);
  menu.setAttribute('aria-expanded',String(open));
  scrim.hidden=!open;side.inert=!open;
  document.querySelector('.workspace').inert=open;
  pauseView();
  if(open)(nav.querySelector('[aria-current]')||document.getElementById('menu-close')).focus();
}
function refresh() {
  if(typeof activeView==='function')activeView();else activeView?.destroy?.();
  activeView=null;
  const path=currentPath(), [route,caseId]=path.split('/');
  document.body.dataset.screen=route;
  if(['queue','practice','warehouse'].includes(route))act('visit',{id:route==='warehouse'?'Storage':'Pharmacy'});
  const state=getState();
  document.getElementById('memberName').textContent=getProfile().name;
  document.getElementById('memberMode').textContent=getMode()==='guest'?'โหมดผู้เยี่ยมชม':'โปรไฟล์บนอุปกรณ์นี้';
  document.getElementById('crumb').textContent=routes[route][0];
  document.getElementById('xp').textContent=campusProgress(state).xp+' XP';
  document.title=routes[route][0]+' · MCS Micro Care Simulation';
  const navLink=key=>`<a class="nav-link" href="#${key}"${key===route?' aria-current="page"':''}>${icon(routes[key][1],20)}<span>${routes[key][0]}</span></a>`;
  nav.innerHTML=['home','practice','map','missions','history'].map(navLink).join('')+'<div class="nav-caption section-name">สถานีและเครื่องมือ</div>'+['queue','warehouse','library','rankings','info','profile','settings'].map(navLink).join('');
  document.querySelectorAll('.hud-links a').forEach(a=>{if(a.hash==='#'+route)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  const ctx={navigate,refresh,notify,caseId,menu:()=>setMenu(true),guide:()=>openGuide(0),onPracticeComplete:r=>{
    const shift=currentShift(getState());
    if(shift.phase==='consult')act('hospitalShift',{number:shift.number,action:'review',caseId:r.caseId,at:r.at,resultId:r.id});
  }};
  if(route==='welcome')activeView=welcome(main);
  else if(route==='entry')activeView=entry(main);
  else if(route==='roles')activeView=rolesPage(main,getProfile());
  else if(route==='home'||route==='map')activeView=renderGame(main,ctx,route==='map');
  else if(route==='practice')renderPractice(main,ctx);
  else if(['profile','settings'].includes(route))renderProfile(main,route,ctx);
  else if(['missions','info'].includes(route))renderCampus(main,route,ctx);
  else if(route==='library'){renderLibrary(main,ctx);addPracticeEntry(main,false);}
  else if(['author','rankings','assessment'].includes(route)){
    main.innerHTML='<p role="status">กำลังโหลด…</p>';
    const lazy=route==='author'?import('./authoring.js'):route==='rankings'?import('./scoreboard.js?v=2'):import('./assessment.js');
    lazy.then(m=>{if(currentPath()===path)(m.renderAuthoring||m.renderScoreboard||m.renderAssessment)(main,ctx);}).catch(()=>{if(currentPath()===path)main.innerHTML='<p role="alert">โหลดหน้านี้ไม่สำเร็จ กรุณารีเฟรช</p>';});
  } else {renderStation(main,route,ctx);if(route==='history')addPracticeEntry(main,true);}
}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
main.addEventListener('submit',e=>{
  if(e.target.id!=='begin-shift')return;
  e.preventDefault();
  const nickname=e.target.elements.nickname;
  try{
    if(nickname?.value.trim())saveDeviceNickname(nickname.value);
    navigate('home');
  }catch(err){notify(err.message);nickname?.focus();}
});
const tutorial=[
  ['เดินและคุยกับเจ้าหน้าที่','เดินด้วย WASD หรือปุ่มลูกศร แล้วกด E เมื่อถึงเคาน์เตอร์ บนมือถือแตะพื้นเพื่อเดิน หรือแตะห้องให้ตัวละครเดินไปคุยได้เอง','location'],
  ['รับเวรและค้นแฟ้ม','เริ่มที่จุดลงทะเบียน รับรหัสแฟ้ม แล้วใช้ลิฟต์ไปคลังยาชั้น 2 ตรวจหมายเลขบนสันแฟ้มก่อนหยิบกลับไปที่ห้องจ่ายยา','clipboard'],
  ['ตรวจเคสแล้วส่งเวร','อ่านโจทย์ ตัดสินใจ และทบทวนเฉลยที่โต๊ะเภสัชกร ปิดแฟ้มแล้วกลับไปลงชื่อส่งผลที่จุดลงทะเบียน เวรที่รับไว้จะเล่นต่อได้บนโปรไฟล์เดิม','pill']
];
let tourIndex=0;
function drawTour() {
  const [title,copy,asset]=tutorial[tourIndex];
  document.getElementById('tour-page').innerHTML=`<div class="tour-steps" aria-hidden="true">${tutorial.map((_,i)=>`<span class="${i<=tourIndex?'active':''}"></span>`).join('')}</div><small>บทที่ ${tourIndex+1} / ${tutorial.length}</small><h2 id="guide-title">${icon(asset,24)} ${title}</h2><p class="tour-body">${copy}</p>`;
  document.getElementById('tour-prev').disabled=tourIndex===0;
  document.getElementById('tour-next').textContent=tourIndex===tutorial.length-1?'จบคู่มือ':'ถัดไป ›';
}
document.getElementById('tour-prev').onclick=()=>{if(tourIndex>0){tourIndex--;drawTour();}};
document.getElementById('tour-next').onclick=()=>{if(tourIndex===tutorial.length-1)guide.close();else{tourIndex++;drawTour();}};
function openGuide(index){setMenu(false);tourIndex=index;drawTour();guide.showModal();pauseView();}
guide.addEventListener('close',pauseView);
document.addEventListener('click',e=>{
  if(e.target.closest('[data-guide]'))openGuide(0);
  const button=e.target.closest('[data-enter]');
  if(button){setMode(button.dataset.enter);navigate('roles');}
});
document.getElementById('guide-close').onclick=()=>guide.close();
menu.onclick=()=>setMenu(true);
const dismiss=()=>{setMenu(false);if(activeView?.focus)activeView.focus();else menu.focus();};
document.getElementById('menu-close').onclick=dismiss;
scrim.onclick=dismiss;
document.addEventListener('keydown',e=>{
  if(!document.body.classList.contains('menu-open'))return;
  if(e.key==='Escape'){dismiss();return;}
  if(e.key!=='Tab')return;
  const focusable=[...side.querySelectorAll('a[href],button:not(:disabled)')];
  const target=e.shiftKey?focusable.at(-1):focusable[0];
  if(document.activeElement===(e.shiftKey?focusable[0]:focusable.at(-1))){e.preventDefault();target.focus();}
});
side.addEventListener('click',e=>{if(e.target.closest('a')){setMenu(false);main.focus();}});
document.querySelector('.skip').onclick=e=>{e.preventDefault();main.focus();};
window.addEventListener('hashchange',()=>{setMenu(false);refresh();window.scrollTo(0,0);if(activeView?.focus)activeView.focus();else main.focus({preventScroll:true});});
window.addEventListener('storage',e=>{if(getMode()==='device'&&['mcs-hospital-workspace-v1','mcs-practice-progress-v1'].includes(e.key)){if(activeView?.sync)activeView.sync();else refresh();}});
setMenu(false);
refresh();
