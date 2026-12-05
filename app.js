import { getState, act, getMode, setMode, CASES, CATALOG, LIMITS } from './engine.js';
import { renderStation } from './stations.js';
import { renderCampus } from './campus.js';
import { renderProfile, getProfile } from './profile.js';
import { renderLibrary } from './library.js';
import { icon } from './icons.js';

const routes = {
  home: {label:'ภาพรวม',icon:'home'},
  queue: {label:'ห้องจ่ายยา',icon:'pill'},
  warehouse: {label:'คลังและใบเบิก',icon:'box'},
  history: {label:'ประวัติการฝึก',icon:'history'},
  library:{label:'คลังเคสและใบงาน',icon:'book'},
  missions:{label:'ลงทะเบียนและภารกิจ',icon:'target'},
  map:{label:'แผนผังโรงพยาบาล',icon:'building'},
  info:{label:'ประชาสัมพันธ์',icon:'location'},
  rankings:{label:'อันดับกลุ่มฝึก',icon:'layers'},
  profile:{label:'โปรไฟล์ของฉัน',icon:'user'},
  settings:{label:'ตั้งค่าการฝึก',icon:'sliders'},
  welcome:{label:'ยินดีต้อนรับ',icon:'home'},
  roles:{label:'เลือกบทบาท',icon:'user'},
  assessment:{label:'ส่งและตรวจใบประเมิน',icon:'shield'},
  author:{label:'พื้นที่ผู้จัดทำเคส',icon:'clipboard'}
};
const main = document.getElementById('main');
const nav = document.getElementById('nav');
const guide = document.getElementById('guide');
const menu = document.getElementById('menu');
const scrim = document.getElementById('scrim');
const worksheets = new Map(CASES.map(c=>[c.id,c]));
const code = number=>'Q-'+String(number).padStart(3,'0');
const escape = value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const getRoute = ()=>Object.hasOwn(routes,location.hash.slice(1))?location.hash.slice(1):'home';
const navigate = route=>{ if(Object.hasOwn(routes,route)) { if(getRoute()===route) refresh(); else location.hash=route; } };
let toastTimer;
function notify(message) {
  const node=document.getElementById('notice');
  node.textContent=message; node.classList.add('show');
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>node.classList.remove('show'),3500);
}
function closeMenu() {
  document.body.classList.remove('menu-open');menu.setAttribute('aria-expanded','false');scrim.hidden=true;
}
function welcome(){
  main.innerHTML='<section class="onboarding"><div class="welcome-art"><img src="./assets/welcome.webp" alt="ภาพต้นแบบ MCS ทีมเภสัชกรหน้าโรงพยาบาล" width="500" height="290"></div><div class="welcome-copy"><span class="hero-category">'+icon('building',17)+' Micro Care Simulation</span><h1>ยินดีต้อนรับสู่<br>โรงพยาบาลจำลอง MCS</h1><p>เข้าประจำห้องจ่ายยาในบทบาทเภสัชกร รับคิว ตรวจใบงาน และส่งมอบของให้ผู้รับบริการจำลอง</p><div class="welcome-choices"><button data-enter="device">'+icon('user')+' ฝึกด้วยโปรไฟล์บนเครื่องนี้</button><button data-enter="guest">'+icon('pill')+' ทดลองแบบผู้เยี่ยมชม</button></div><small>โปรไฟล์บนเครื่องนี้เก็บความคืบหน้าให้กลับมาฝึกต่อได้ โหมดผู้เยี่ยมชมเริ่มใหม่เมื่อรีเฟรช</small></div></section>';
}
function rolesPage(){
  main.innerHTML='<section class="role-page"><div class="page-heading"><h1>เลือกบทบาทของคุณ</h1><p class="subtitle">โรงพยาบาล MCS เปิดสถานีฝึกเภสัชกรรมสำหรับรอบนี้</p></div><div class="role-card"><img src="./assets/pharmacy.webp" alt="เคาน์เตอร์ห้องจ่ายยา" width="1100" height="733"><div><span class="hero-category">'+icon('pill',18)+' แผนกเภสัชกรรม</span><h2>เภสัชกรฝึกปฏิบัติ</h2><p>รับใบงาน ตรวจรายการ และบริหารคลังให้พร้อมส่งมอบ</p><a class="primary" href="#home">เข้าเวรเภสัชกร</a></div></div><a class="role-back" href="#welcome">กลับไปเลือกโปรไฟล์</a></section>';
}
function dashboard(s) {
  const finished=s.history.length;
  const average=finished?Math.round(s.history.reduce((total,r)=>total+r.score,0)/finished):null;
  const queue=s.active?[s.active,...s.queue]:s.queue;
  const metrics=[
    ['queue','mint','คิวรอฝึก',s.queue.length,'ใบงาน','queue'],
    ['check','peach','งานที่เสร็จวันนี้',s.daily.completed,'ใบงาน','history'],
    ['target','blue','คะแนนเฉลี่ย',average===null?'—':average,average===null?'ยังไม่มีผล':'%','history']
  ];
  const rows=queue.slice(0,3).map((q,i)=>{
    const c=worksheets.get(q.caseId); if(!c)return '';
    const active=s.active?.id===q.id;
    const open=active||!s.active;
    return '<div class="queue-row"><span class="queue-icon q-'+i+'">'+icon(['clipboard','flask','bag'][i],23)+'</span><div class="queue-text"><strong>'+escape(c.title)+'</strong><small>'+escape(code(q.number))+'<i></i>'+c.order.length+' รายการ</small></div><span class="state-tag '+(active?'active':'')+'">'+(active?(q.paused?'พักงาน':'กำลังฝึก'):'รอรับคิว')+'</span>'+(open?'<button class="open-job" data-start="'+escape(q.id)+'" aria-label="เปิดใบงาน '+escape(c.title)+'">'+(active?'ทำต่อ':'เปิด')+'</button>':'')+'</div>';
  }).join('');
  const stock=CATALOG.map(item=>{
    const amount=s.stock[item.id]??0;
    return '<div class="stock-line"><div><span class="stock-symbol '+(item.id==='A'?'a':'b')+'">'+icon('box',18)+'</span><strong>'+escape(item.name)+'</strong><span class="stock-count">'+amount+' <small>กล่อง</small></span></div><div class="meter" aria-hidden="true"><span style="width:'+Math.max(0,Math.min(100,amount/LIMITS.stockCap*100))+'%"></span></div></div>';
  }).join('');
  return '<div class="home"><div class="page-heading"><div><h1>ภาพรวมการฝึก</h1><p class="subtitle">ติดตามคิวฝึก ใบงาน และคลังส่วนตัวของคุณ</p></div></div>'+
    '<section class="hero" aria-labelledby="hero-title"><div class="hero-copy"><span class="hero-category">'+icon('location',16)+' สถานีฝึกเภสัชกรรม</span><h2 id="hero-title">ฝึกปฏิบัติงาน<br>ห้องจ่ายยา</h2><p>รับใบงาน ตรวจฉลาก และฝึกจ่ายกล่องจำลอง<br class="desktop-break">ตั้งแต่รับคิวจนถึงส่งมอบ</p><a class="primary" href="#queue">'+icon('pill',19)+(s.active?'ทำใบงานต่อ':'เข้าห้องจ่ายยา')+'</a></div><div class="hero-art"><img src="./assets/pharmacy.webp" alt="ภาพจำลองเภสัชกรส่งมอบของที่เคาน์เตอร์ห้องจ่ายยา" width="1100" height="733" fetchpriority="high"></div></section>'+
    '<div class="metrics">'+metrics.map(([glyph,tint,label,value,unit,to])=>'<a class="metric" href="#'+to+'"><span class="metric-ico '+tint+'">'+icon(glyph,23)+'</span><div><span class="metric-label">'+label+'</span><div class="metric-number">'+value+' <small>'+unit+'</small></div></div></a>').join('')+'</div>'+
    '<div class="home-lower"><section class="dash-panel"><div class="panel-title"><h2>คิวใบงาน</h2><a href="#queue">ดูคิวทั้งหมด</a></div>'+(rows||'<p class="empty">ทำทุกใบงานในคิวแล้ว <a href="#queue">เพิ่มแบบฝึกอีกครั้ง</a></p>')+'</section><section class="dash-panel"><div class="panel-title"><h2>คลังส่วนตัว</h2><a href="#warehouse">เปิดคลัง</a></div>'+stock+'</section></div></div>';
}
function refresh() {
  const route=getRoute();
  if(route==='queue'||route==='warehouse')act('visit',{id:route==='queue'?'Pharmacy':'Storage'});
  const s=getState(),profile=getProfile();
  document.getElementById('memberName').textContent=profile.name;
  document.getElementById('memberMode').textContent=getMode()==='guest'?'โหมดผู้เยี่ยมชม':'โปรไฟล์บนอุปกรณ์นี้';
  document.getElementById('crumb').textContent=routes[route].label;
  document.title=routes[route].label+' · MCS Micro Care Simulation';
  const navLink=key=>{const r=routes[key];return '<a class="nav-link" href="#'+key+'"'+(key===route?' aria-current="page"':'')+'>'+icon(r.icon,20)+'<span>'+r.label+'</span>'+(key==='queue'&&s.queue.length?'<small class="nav-count">'+s.queue.length+'</small>':'')+'</a>'};
  nav.innerHTML=['home','queue','warehouse','history','library'].map(navLink).join('')+'<div class="nav-caption section-name">โรงพยาบาล</div>'+['missions','map','info','rankings','settings'].map(navLink).join('');
  if(route==='home') main.innerHTML=dashboard(s);
  else if(route==='welcome')welcome();
  else if(route==='roles')rolesPage();
  else if(['profile','settings'].includes(route))renderProfile(main,route,{navigate,refresh,notify});
  else if(['map','missions','info'].includes(route))renderCampus(main,route,{navigate,refresh,notify});
  else if(route==='library')renderLibrary(main,{navigate,refresh,notify});
  else if(route==='author'||route==='rankings'||route==='assessment') {
    main.innerHTML='<p role="status">กำลังโหลด…</p>';
    const mod=route==='author'?import('./authoring.js'):route==='rankings'?import('./scoreboard.js'):import('./assessment.js');
    mod.then(m=>{if(getRoute()===route)return (m.renderAuthoring||m.renderScoreboard||m.renderAssessment)(main,{navigate,refresh,notify})}).catch(()=>{if(getRoute()===route)main.innerHTML='<p role="alert">โหลดหน้านี้ไม่สำเร็จ กรุณารีเฟรชหน้าเว็บ</p>'});
  } else renderStation(main,route,{navigate,refresh,notify});
}
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon));
document.getElementById('today').textContent=new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Bangkok'}).format(new Date());
document.querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>{closeMenu();guide.showModal()});
document.getElementById('guide-close').onclick=()=>guide.close();
guide.addEventListener('click',e=>{if(e.target===guide){const rect=guide.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)guide.close()}});
menu.addEventListener('click',()=>{const open=!document.body.classList.contains('menu-open');if(!open){closeMenu();return}document.body.classList.add('menu-open');scrim.hidden=false;menu.setAttribute('aria-expanded','true');nav.querySelector('[aria-current]')?.focus()});
scrim.addEventListener('click',()=>{closeMenu();menu.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('menu-open')){closeMenu();menu.focus()}});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();main.focus()});
nav.addEventListener('click',closeMenu);
main.addEventListener('click',e=>{
  const entry=e.target.closest('[data-enter]');
  if(entry){setMode(entry.dataset.enter);navigate('roles');return}
  const button=e.target.closest('[data-start]');if(!button)return;
  try {if(getState().active?.id!==button.dataset.start)act('start',{id:button.dataset.start});navigate('queue')} catch(error){notify(error.message)}
});
window.addEventListener('hashchange',()=>{closeMenu();refresh();window.scrollTo(0,0);main.focus({preventScroll:true})});
window.addEventListener('storage',e=>{if(e.key==='mcs-hospital-workspace-v1')refresh()});
refresh();
