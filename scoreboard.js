import { getState, campusProgress } from './engine.js';
import { getProfile, validateBackup } from './profile.js?v=2';
import { icon } from './icons.js';

const key='mcs-hospital-classroom-scores-v1';
const fileLimit=1024*1024;
const sortName=new Intl.Collator('th',{numeric:true,sensitivity:'base'});
const formatNumber=n=>n.toLocaleString('th-TH');
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=ms=>new Intl.DateTimeFormat('th-TH',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(ms));
const bangkokDay=(t=Date.now())=>new Date(t+7*60*60*1000).toISOString().slice(0,10);
let period='daily';

function rowFor(profile,state,exportedAt) {
  const p=campusProgress(state);
  return {
    // createdAt is retained across a rename and export/restore.
    id:profile.createdAt==null?'device':String(profile.createdAt), name:profile.name, exportedAt,
    date:state.daily.date, todayWork:state.daily.completed, todayUnits:state.daily.received,
    xp:p.xp, rp:p.rp, totalWork:p.stats.dispenses,
  };
}
const validNumber=v=>Number.isSafeInteger(v)&&v>=0;
function readRows() {
  const raw=localStorage.getItem(key);
  if(!raw)return [];
  const rows=JSON.parse(raw);
  if(!Array.isArray(rows))throw new Error('อ่านตารางที่เก็บบนเครื่องนี้ไม่ได้');
  return rows.filter(r=>r&&typeof r.id==='string'&&/^\d{1,16}$/.test(r.id)&&typeof r.name==='string'&&r.name.length<=100&&
    typeof r.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(r.date)&&validNumber(r.exportedAt)&&r.exportedAt<=253402300799999&&
    [r.todayWork,r.todayUnits,r.xp,r.rp,r.totalWork].every(validNumber));
}
function save(rows) {
  try{localStorage.setItem(key,JSON.stringify(rows));}
  catch{throw new Error('บันทึกตารางบนเครื่องไม่ได้ กรุณาตรวจพื้นที่จัดเก็บของเบราว์เซอร์');}
}
function sortRows(rows,fields) {
  const cmp=(a,b)=>{
    for(const f of fields)if(a[f]!==b[f])return b[f]-a[f];
    return sortName.compare(a.name,b.name)||a.id.localeCompare(b.id);
  };
  const sorted=[...rows].sort(cmp);
  let rank=0;
  return sorted.map((r,i)=>{
    if(i===0||fields.some(f=>sorted[i-1][f]!==r[f]))rank=i+1;
    return {...r,rank};
  });
}
function table(rows,fields) {
  if(!rows.length)return '<p class="sc-empty">ยังไม่มีผลของวันนี้ในไฟล์ที่นำเข้า</p>';
  const labels={todayWork:'ใบงานที่ส่ง',todayUnits:'กล่องที่รับ',rp:'RP',xp:'XP',totalWork:'ใบงานสะสม'};
  return `<div class="sc-table-wrap"><table class="sc-table">
    <thead><tr><th scope="col">อันดับ</th><th scope="col">ผู้ฝึก</th>${fields.map(f=>`<th class="sc-num" scope="col">${labels[f]}</th>`).join('')}</tr></thead>
    <tbody>${sortRows(rows,fields).map(r=>`<tr class="${r.own?'sc-own':''}"><td><span class="sc-rank">${formatNumber(r.rank)}</span></td>
    <th scope="row"><strong>${html(r.name)}</strong><small>${r.own?'โปรไฟล์บนเครื่องนี้':'จากไฟล์ผู้เรียน'}</small></th>
    ${fields.map(f=>`<td class="sc-num">${formatNumber(r[f])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function renderScoreboard(root,ctx) {
  const profile=getProfile();
  const head='<header class="sc-head"><h1>ตารางคะแนนชั้นเรียน</h1><p>เปรียบเทียบผลบนเครื่องนี้กับไฟล์สำรองที่ผู้เรียนเลือกส่งให้</p></header>';
  if(profile.mode==='guest'){
    root.innerHTML=`<section class="sc-board">${head}<div class="sc-card"><h2>โหมดผู้เยี่ยมชม</h2><p>เปลี่ยนเป็นโปรไฟล์ประจำเครื่องเพื่อดูผลการฝึกและนำเข้าไฟล์ผู้เรียน</p><button type="button" class="sc-btn" data-profile>เปิดโปรไฟล์</button></div></section>`;
    root.querySelector('[data-profile]').onclick=()=>ctx.navigate('profile');return;
  }
  let imported=[],storageError='';
  try{imported=readRows();}catch{storageError='อ่านตารางที่เก็บไว้ไม่ได้ ตรวจการอนุญาตพื้นที่จัดเก็บของเบราว์เซอร์';}
  const own=rowFor(profile,getState(),Date.now());
  const other=imported.filter(r=>r.id!==own.id);
  const today=bangkokDay();
  const all=[{...own,own:true},...other];
  const daily=period==='daily';
  const rows=daily?all.filter(r=>r.date===today):all;
  const fields=daily?['todayWork','todayUnits']:['rp','xp','totalWork'];
  root.innerHTML=`<section class="sc-board">${head}
    <section class="sc-card"><div class="sc-bar"><div><h2>ผลการฝึก</h2><p>${daily?'เรียงตามใบงานที่ส่งวันนี้ แล้วตามจำนวนกล่องที่รับ · เวลาไทย':'เรียงตาม RP, XP และจำนวนใบงานที่ส่งสะสม'}</p></div>
    <div class="sc-period" role="group" aria-label="เลือกช่วงเวลา">${[['daily','วันนี้'],['total','สะสม']].map(([k,label])=>`<button type="button" data-period="${k}" aria-pressed="${period===k}">${label}</button>`).join('')}</div></div>
    ${table(rows,fields)}
    ${daily&&all.length>rows.length?`<p class="sc-note">มี ${formatNumber(all.length-rows.length)} โปรไฟล์ที่ไฟล์ล่าสุดเป็นข้อมูลวันอื่น ดูได้ในตารางสะสม</p>`:''}
    </section>
    <section class="sc-card"><div class="sc-bar"><div><h2>ไฟล์ผู้เรียน</h2><p>เลือกไฟล์สำรอง MCS ที่มีชื่อโปรไฟล์หลายไฟล์พร้อมกันได้ เครื่องนี้เก็บเฉพาะชื่อ ตัวเลขผลการฝึก และวันที่ของไฟล์</p></div>
    <button type="button" class="sc-btn" data-import ${storageError?'disabled':''}>${icon('user',18)} นำเข้าไฟล์ผู้เรียน</button><input type="file" accept=".json,application/json" multiple data-files hidden></div>
    <p>ผู้เรียนสร้างไฟล์ได้จาก <button type="button" class="sc-link" data-profile>โปรไฟล์ของฉัน</button> ผลจากไฟล์เป็นข้อมูลที่ผู้เรียนนำส่งเอง</p>
    ${other.length?`<ul class="sc-import-list">${other.map(r=>`<li><div><strong>${html(r.name)}</strong><small>สำรองเมื่อ ${html(stamp(r.exportedAt))} น.</small></div><button type="button" data-remove="${html(r.id)}" aria-label="นำ ${html(r.name)} ออกจากตาราง">นำออก</button></li>`).join('')}</ul>`:'<p class="sc-empty">ยังไม่มีไฟล์ผู้เรียนในตารางนี้</p>'}
    <p class="sc-feedback" role="status" aria-live="polite">${html(storageError)}</p>
    </section></section>`;
  const wrapper=root.firstElementChild, feedback=wrapper.querySelector('.sc-feedback'),fileInput=wrapper.querySelector('[data-files]');
  function report(message){feedback.textContent=message;}
  function redraw(message=''){
    renderScoreboard(root,ctx);
    if(message){root.querySelector('.sc-feedback').textContent=message;ctx.notify(message);}
  }
  wrapper.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.period){period=b.dataset.period;redraw();root.querySelector(`[data-period="${period}"]`).focus({preventScroll:true});return;}
    if(b.hasAttribute('data-profile'))return ctx.navigate('profile');
    if(b.hasAttribute('data-import')){fileInput.click();return;}
    if(b.dataset.remove)try{
      save(readRows().filter(r=>r.id!==b.dataset.remove));redraw('นำผู้เรียนออกจากตารางบนเครื่องนี้แล้ว');
    }catch(error){report(error.message);}
  });
  fileInput.addEventListener('change',async()=>{
    const files=[...fileInput.files];fileInput.value='';if(!files.length)return;
    wrapper.querySelector('[data-import]').disabled=true;
    const parsed=[],errors=[];
    for(const file of files) {
      try {
        if(!file.size||file.size>fileLimit)throw new Error('ต้องเป็น JSON ขนาดไม่เกิน 1 MB');
        let raw;try{raw=JSON.parse(await file.text());}catch{throw new Error('อ่าน JSON ไม่ได้');}
        if(raw?.mode==='guest'||raw?.profile?.mode==='guest'||raw?.workspace?.mode==='guest')throw new Error('ไฟล์ผู้เยี่ยมชม');
        const backup=validateBackup(raw);
        if(!backup.profile)throw new Error('ไฟล์ไม่มีชื่อโปรไฟล์ผู้ฝึก');
        const entry=rowFor(backup.profile,backup.workspace,backup.exportedAt);
        if(entry.id===own.id)throw new Error('โปรไฟล์นี้มีผลจากเครื่องปัจจุบันอยู่แล้ว');
        parsed.push(entry);
      }catch(error){errors.push(file.name+' ('+error.message+')');}
    }
    if(!wrapper.isConnected)return;
    try{
      const current=new Map(readRows().map(r=>[r.id,r]));
      let changed=0,older=0;
      for(const entry of parsed){
        const old=current.get(entry.id);
        if(old && old.exportedAt>=entry.exportedAt){older++;continue;}
        current.set(entry.id,entry);changed++;
      }
      if(changed)save([...current.values()]);
      const msg=[changed&&`นำเข้า ${formatNumber(changed)} ไฟล์`,older&&`ข้ามไฟล์เดิมหรือเก่ากว่า ${formatNumber(older)} ไฟล์`,errors.length&&`ข้าม ${formatNumber(errors.length)} ไฟล์ · ${errors.slice(0,3).join(' · ')}`].filter(Boolean).join(' / ');
      redraw(msg);
    }catch(error){report(error.message);wrapper.querySelector('[data-import]').disabled=false;}
  });
}
