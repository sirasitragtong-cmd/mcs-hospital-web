import {validateShift} from './shift.js';
import { act, getState, getMode, setMode, restoreState, CASES, CATALOG, OPTIONS, LIMITS } from './engine.js';
import { icon } from './icons.js';
import {CLINICAL_KEY,cleanClinical,clinicalForExport,clinicalForRestore} from './clinical-backup.js';
import {PRACTICE_STORAGE_KEY,validatePracticeProgress,exportPracticeProgress,restorePracticeProgress} from './practice.js';

const PROFILE_KEY = 'mcs-hospital-profile-v1';
const WORKSPACE_KEY = 'mcs-hospital-workspace-v1';
const BACKUP_KIND = 'mcs-hospital-training-backup';
const MAX_FILE_SIZE = 4 * 1024 * 1024;
const groups = {
  all: ['ทุกกลุ่ม', CASES.map(c => c.id)],
  labels: ['การตรวจป้าย', ['label']],
  inventory: ['จำนวนและคลัง', ['quantity']],
  combined: ['หลายรายการ', ['mixed']],
};
const modes = {
  cycle: ['ตามลำดับ', 'สลับใบงานที่อยู่ในกลุ่มทีละแบบ'],
  adaptive: ['ตามผลการฝึก', 'เน้นแบบฝึกที่ยังต้องทบทวน'],
  random: ['สุ่ม', 'สุ่มหนึ่งใบงานจากกลุ่มที่เลือก'],
};
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const invalid = () => { throw new Error('ข้อมูลในไฟล์ไม่ตรงกับรูปแบบสำรองของ MCS รุ่นนี้'); };
const requireValue = (condition, value) => { if (!condition) invalid(); return value; };
const obj = value => requireValue(value && Object.getPrototypeOf(value) === Object.prototype, value);
const own = (parent, key) => Object.hasOwn(parent, key);
const list = (value, max, map) => requireValue(Array.isArray(value) && value.length <= max, value).map(map);
const unique = (rows, getId) => requireValue(new Set(rows.map(getId)).size === rows.length, rows);
const int = (value, low, high) => requireValue(Number.isSafeInteger(value) && value >= low && value <= high, value);
const text = (value, max) => requireValue(typeof value === 'string' && value.length <= max && !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(value), value);
const oneOf = (value, values) => requireValue(values.includes(value), value);
const bool = value => requireValue(typeof value === 'boolean', value);
const time = value => int(value, 0, 253402300799999);
const date = value => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid();
  const parsed = Date.parse(value+'T00:00:00Z');
  return requireValue(Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0,10) === value, value);
};
const ids = CASES.map(c => c.id);
const itemIds = CATALOG.map(c => c.id);
const id = value => requireValue(typeof value === 'string' && /^[\w-]{1,96}$/.test(value), value);
function cleanName(name) {
  const trimmed = typeof name === 'string' ? name.normalize('NFC').trim() : '';
  if (!trimmed || [...trimmed].length > 48 || /[<>\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(trimmed)) {
    throw new Error('กรุณาใช้ชื่อเล่น 1–48 ตัวอักษร');
  }
  return trimmed;
}
function readIdentity() {
  try {
    const raw=JSON.parse(localStorage.getItem(PROFILE_KEY));
    if (raw?.version === 1) return { name: cleanName(raw.name), createdAt:time(raw.createdAt) };
  } catch { /* A new device has no identity yet. */ }
  return null;
}
function writeIdentity(identity) {
  try {
    if (identity) localStorage.setItem(PROFILE_KEY, JSON.stringify({version:1, ...identity}));
    else localStorage.removeItem(PROFILE_KEY);
  } catch { throw new Error('เบราว์เซอร์บันทึกโปรไฟล์ไม่ได้ กรุณาตรวจพื้นที่จัดเก็บและสิทธิ์การบันทึก'); }
}
export function getProfile() {
  const mode=getMode(), identity=mode === 'device' ? readIdentity() : null;
  return {mode, name:identity?.name || (mode === 'guest' ? 'ผู้เยี่ยมชม' : 'ผู้ฝึกประจำเครื่อง'), registered:!!identity,
    group:getState().group || 'all', createdAt:identity?.createdAt ?? null};
}
export function saveDeviceNickname(value) {
  if (getMode()!=='device') throw new Error('ใช้โปรไฟล์บนเครื่องเพื่อบันทึกชื่อเล่น');
  const current=readIdentity();
  writeIdentity({name:cleanName(value),createdAt:current?.createdAt??Date.now()});
}

function queueEntry(input, serial) {
  const r=obj(input), number=int(r.number,1,serial);
  return { id:requireValue(r.id === 'Q'+number, r.id), number, caseId:oneOf(r.caseId, ids) };
}
function draftRow(input) {
  const r=obj(input);
  return {item:oneOf(r.item,itemIds), strength:oneOf(r.strength,OPTIONS.strength), units:oneOf(r.units,OPTIONS.units),
    sig:oneOf(r.sig,OPTIONS.sig), qty:int(r.qty,1,999)};
}
function activeEntry(input, serial) {
  const r=obj(input), result={...queueEntry(r,serial), draft:list(r.draft,8,draftRow), checked:bool(r.checked),
    feedback:text(r.feedback,150), review:bool(r.review), paused:bool(r.paused), startedAt:time(r.startedAt)};
  return requireValue(!(result.paused && result.review),result);
}
function historyEntry(input, serial) {
  const r=obj(input), base=queueEntry(r,serial), worksheet=CASES.find(c=>c.id===base.caseId);
  const score=int(r.score,0,100);
  return {...base, at:time(r.at), title:worksheet.title, score, passed:requireValue(r.passed === (score >= 80),r.passed),
    details:list(r.details,64,raw=>{
      const d=obj(raw);
      return {line:int(d.line,1,8),field:oneOf(d.field,['item','strength','units','sig','qty','extra']),
        fieldName:text(d.fieldName,70),expected:text(d.expected,150),actual:text(d.actual,150),match:bool(d.match),reason:text(d.reason,400)};
    })};
}
function supplyRequest(input) {
  const r=obj(input), status=oneOf(r.status,['pending','approved','partial','rejected','inspection','received']);
  const result={id:id(r.id), at:time(r.at), readyAt:time(r.readyAt), status};
  result.lines=unique(list(r.lines,CATALOG.length,raw=>{
    const l=obj(raw), catalog=CATALOG.find(c=>c.id===l.item);
    if (!catalog) invalid();
    const line={item:catalog.id,requested:int(l.requested,1,999),approved:int(l.approved,0,Math.min(l.requested,LIMITS.perRequest)),
      label:requireValue(l.label===catalog.name,catalog.name),strength:requireValue(l.strength===catalog.strength,catalog.strength),
      expiry:date(l.expiry),lot:text(l.lot,110),delivered:null};
    if (l.delivered != null) {
      const d=obj(l.delivered);
      line.delivered={label:text(d.label,80),strength:text(d.strength,48),qty:int(d.qty,1,LIMITS.perRequest+1),expiry:date(d.expiry)};
    }
    if (line.approved && ['inspection','received'].includes(status) && !line.delivered) invalid();
    return line;
  }),l=>l.item);
  const sum=result.lines.reduce((n,l)=>n+l.approved,0);
  if (!result.lines.length || result.readyAt<result.at || sum>LIMITS.perRequest ||
      ((status==='rejected'||status==='pending') && sum!==0) || (!['rejected','pending'].includes(status)&&!sum)) invalid();
  if (own(r,'decision')) result.decision=oneOf(r.decision,['approved','partial','rejected']);
  if (own(r,'receivedAt')) result.receivedAt=time(r.receivedAt);
  return result;
}
function ledgerEntry(input) {
  const r=obj(input), delta=int(r.delta,-LIMITS.stockCap,LIMITS.stockCap);
  return {at:time(r.at), item:oneOf(r.item,itemIds), delta:requireValue(delta!==0,delta),
    balance:int(r.balance,0,LIMITS.stockCap), ref:id(r.ref), lot:text(r.lot,110), expiry:r.expiry ? date(r.expiry) : ''};
}
const roomIds=['Information','Registration','Pharmacy','Emergency','Treatment','OPD','Storage','Dental','Ward','Meeting','Lab','Entrance','Lounge','Core1','Core2'];
const missionIds=['information','pharmacy','storage','restock','dispense'];
const badgeIds=['first_visit','first_case','case_10','resupply','daily_hero'];
const gradeFields=['item','strength','units','sig','qty','extra'];
function knownEntries(input,keys,validate) {
  const entries=obj(input);
  return Object.fromEntries(keys.filter(k=>own(entries,k)).map(k=>[k,validate(entries[k],k)]));
}
const count=value=>int(value,0,Number.MAX_SAFE_INTEGER);
const enabled=value=>requireValue(value===true,true);
function cleanCampus(input) {
  const c=obj(input), stats=obj(c.stats);
  return {date:date(c.date),visits:knownEntries(c.visits,roomIds,enabled),visitsToday:knownEntries(c.visitsToday,roomIds,enabled),
    missions:knownEntries(c.missions,missionIds,v=>oneOf(v,['registered','claimed'])),
    counts:knownEntries(c.counts,missionIds,(v,k)=>int(v,0,k==='dispense'?3:1)),carry:knownEntries(c.carry,missionIds,count),
    badges:knownEntries(c.badges,badgeIds,enabled),stats:Object.fromEntries(['visits','dispenses','receipts','completedDays'].map(k=>[k,count(stats[k])])),
    dayComplete:bool(c.dayComplete),xp:count(c.xp),rp:count(c.rp)};
}
function cleanLearning(input) {
  return knownEntries(input,ids,v=>{
    const r=obj(v),attempts=count(r.attempts);
    return {attempts,passes:int(r.passes,0,attempts),errors:knownEntries(r.errors,gradeFields,count)};
  });
}
function cleanState(input) {
  const s=obj(input);
  if (s.version!==1) invalid();
  const serial=int(s.serial,CASES.length,Number.MAX_SAFE_INTEGER-31), daily=obj(s.daily), stock=obj(s.stock);
  const result={version:1, serial, stock:Object.fromEntries(itemIds.map(k=>[k,int(stock[k],0,LIMITS.stockCap)])),
    queue:list(s.queue,30,q=>queueEntry(q,serial)), active:s.active==null ? null : activeEntry(s.active,serial),
    history:list(s.history,10,r=>historyEntry(r,serial)), requests:unique(list(s.requests,40,supplyRequest),r=>r.id),
    ledger:list(s.ledger,100,ledgerEntry), daily:{date:date(daily.date),completed:int(daily.completed,0,serial),received:int(daily.received,0,LIMITS.perDay)},
    nextAllowed:time(s.nextAllowed), learningMode:oneOf(s.learningMode??'cycle',Object.keys(modes)),group:oneOf(s.group??'all',Object.keys(groups))};
  unique([...result.queue,...result.history,...(result.active?[result.active]:[])],q=>q.id);
  if (result.requests.slice(1).some(r=>!['received','rejected'].includes(r.status))) invalid();
  if (s.campus!=null) result.campus=cleanCampus(s.campus);
  if (s.learning!=null) result.learning=cleanLearning(s.learning);
  if (s.shift!=null) result.shift=validateShift(s.shift);
  return result;
}
export function validateBackup(input) {
  const backup=obj(input);
  if (backup.format!==BACKUP_KIND || backup.version!==1) invalid();
  const identity=backup.profile==null?null:{name:cleanName(obj(backup.profile).name),createdAt:time(backup.profile.createdAt)};
  const checked={format:BACKUP_KIND,version:1,exportedAt:time(backup.exportedAt),profile:identity,workspace:cleanState(backup.workspace)};
  if(own(backup,'clinical'))checked.clinical=cleanClinical(backup.clinical);
  if(own(backup,'practice'))checked.practice=validatePracticeProgress(backup.practice);
  return checked;
}
export function makeBackup() {
  if (getMode()!=='device') throw new Error('กลับไปโปรไฟล์ประจำเครื่องก่อนสำรองข้อมูล');
  return validateBackup({format:BACKUP_KIND,version:1,exportedAt:Date.now(),profile:readIdentity(),
    workspace:getState(),clinical:clinicalForExport(),practice:exportPracticeProgress()});
}
function downloadBackup() {
  const backup=makeBackup();
  const blob=new Blob([JSON.stringify(backup)],{type:'application/json'});
  if(blob.size>MAX_FILE_SIZE)throw new Error('ข้อมูลสำรองมีขนาดเกิน 4 MB');
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;link.download='mcs-training-'+new Date(backup.exportedAt).toISOString().slice(0,10)+'.json';
  document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),15000);
  return backup.clinical.skippedAttempt?'สร้างไฟล์สำรองแล้ว ใบงานคลินิกที่กรอกไม่ครบถูกข้าม':'สร้างไฟล์สำรองแล้ว';
}
export function applyBackup(backup,clinicalPlan) {
  if (getMode()!=='device') throw new Error('กลับไปโปรไฟล์ประจำเครื่องก่อนนำเข้าข้อมูล');
  const checked=validateBackup(backup), previousState=getState();
  if(Boolean(checked.clinical)!==Boolean(clinicalPlan))invalid();
  const writes=[
    [WORKSPACE_KEY,JSON.stringify(checked.workspace)],
    [PROFILE_KEY,checked.profile ? JSON.stringify({version:1,...checked.profile}) : null],
  ];
  if(clinicalPlan)writes.push([CLINICAL_KEY,JSON.stringify(clinicalPlan.state)]);
  if(checked.practice)writes.push([PRACTICE_STORAGE_KEY,JSON.stringify(checked.practice)]);
  const applied=[];
  let engineChanged=false;
  function store(key,raw) {
    if(raw===null)localStorage.removeItem(key);
    else localStorage.setItem(key,raw);
  }
  try {
    // Ordinary practice and workspace writes can fall back to memory. Imports must fit on disk.
    for(const [key,value] of writes){
      const before=localStorage.getItem(key);
      store(key,value);
      applied.push([key,before]);
    }
    const restored=restoreState(checked.workspace);engineChanged=true;
    const encoded=JSON.stringify(restored);
    if (localStorage.getItem(WORKSPACE_KEY)!==encoded) localStorage.setItem(WORKSPACE_KEY,encoded);
    if(checked.practice)restorePracticeProgress(checked.practice);
  } catch {
    if (engineChanged) restoreState(previousState);
    for(const [key,before] of applied.reverse())store(key,before);
    throw new Error('บันทึกไฟล์สำรองลงเครื่องไม่ได้ กรุณาตรวจพื้นที่จัดเก็บแล้วลองอีกครั้ง');
  }
}

const head=(title,desc)=>'<header class="pf-head"><h1>'+escape(title)+'</h1><p>'+escape(desc)+'</p></header>';
const card=(title,body)=>'<section class="pf-card"><h2>'+escape(title)+'</h2>'+body+'</section>';
const action=(name,caption,secondary=false)=>'<button type="button" class="pf-btn'+(secondary?' pf-light':'')+'" data-pf="'+escape(name)+'">'+escape(caption)+'</button>';
const message='<p class="pf-message" data-pf-message role="status" aria-live="polite"></p>';
const readableDay=stamp=>new Intl.DateTimeFormat('th-TH',{day:'numeric',month:'short',year:'numeric',timeZone:'Asia/Bangkok'}).format(new Date(stamp));
function identityView(p,s) {
  const mode=p.mode==='guest'?'ผู้เยี่ยมชม':'โปรไฟล์ประจำเครื่อง';
  const identity='<div class="pf-identity"><span class="pf-avatar">'+icon('user',28)+'</span><div><p>'+escape(mode)+'</p><h2>'+escape(p.name)+'</h2></div></div>';
  const active=s.active ? 'กำลังทำใบงาน Q-'+String(s.active.number).padStart(3,'0') : 'คิวที่รอ '+s.queue.length+' ใบงาน';
  const stats='<div class="pf-stats"><div><span>สถานะปัจจุบัน</span><strong>'+escape(active)+'</strong></div><div><span>งานที่บันทึกในประวัติ</span><strong>'+s.history.length+' ใบงาน</strong></div></div>';
  let body=head('โปรไฟล์ผู้ฝึก','จัดการชื่อที่แสดงและความคืบหน้าของคุณ')+'<section class="pf-card pf-overview">'+identity+stats+'</section>';
  if (p.mode==='guest') {
    return body+card('กำลังฝึกแบบผู้เยี่ยมชม','<p>คิวและผลฝึกรอบนี้จะหายเมื่อรีเฟรช ปิดหน้า หรือเปลี่ยนโหมด โปรไฟล์ประจำเครื่องจะเก็บความคืบหน้าเดิมของคุณไว้</p><div class="pf-actions">'+action('return-device','กลับไปโปรไฟล์ประจำเครื่อง')+'</div>');
  }
  body+=card(p.registered?'ชื่อที่แสดง':'ลงทะเบียนบนเครื่องนี้',
    '<p>'+(p.registered?'ลงทะเบียนเมื่อ '+escape(readableDay(p.createdAt)):'ตั้งชื่อเล่นเพื่อใช้ในพื้นที่ฝึกของเบราว์เซอร์นี้ คิวและผลฝึกที่ทำไว้จะอยู่ในโปรไฟล์เดียวกัน')+'</p>'+
    '<form class="pf-form-line" data-pf-form="identity"><label>ชื่อเล่น<input name="nickname" type="text" autocomplete="nickname" required maxlength="96" value="'+escape(p.registered?p.name:'')+'"></label><button class="pf-btn">'+(p.registered?'บันทึกชื่อ':'ลงทะเบียน')+'</button></form>');
  body+=card('ใช้ความคืบหน้าบนอุปกรณ์อื่น','<p>ไฟล์สำรองเก็บคิว คลัง ภารกิจ ใบงานคลินิก รวมถึงคำตอบที่ทำค้าง ผลล่าสุด และสถิติโจทย์เภสัชกรรม หากต้องการฝึกต่อบนเครื่องใหม่ ให้เปิด MCS แล้วนำเข้าไฟล์ JSON ที่ส่งออกจากที่นี่</p>'+
    '<div class="pf-actions">'+action('export','ส่งออกไฟล์สำรอง')+action('pick-file','นำเข้าไฟล์สำรอง',true)+'</div><input type="file" data-pf-file accept=".json,application/json" hidden>');
  return body+card('ทดลองแบบผู้เยี่ยมชม','<p>เปิดพื้นที่ฝึกชั่วคราว แล้วกลับมาเล่นต่อด้วยโปรไฟล์นี้ได้</p><div class="pf-actions">'+action('guest','เข้าโหมดผู้เยี่ยมชม',true)+'</div>');
}
function settingsView(s) {
  const currentGroup=own(groups,s.group)?s.group:'all', currentMode=own(modes,s.learningMode)?s.learningMode:'cycle';
  const groupOptions=Object.entries(groups).map(([key,[label]])=>'<option value="'+key+'"'+(key===currentGroup?' selected':'')+'>'+escape(label)+'</option>').join('');
  const radios=Object.entries(modes).map(([key,[label,desc]])=>'<label class="pf-radio"><input type="radio" name="learningMode" value="'+key+'"'+(key===currentMode?' checked':'')+'><span><strong>'+escape(label)+'</strong><small>'+escape(desc)+'</small></span></label>').join('');
  const cases=CASES.filter(c=>groups[currentGroup][1].includes(c.id));
  const library=cases.map(c=>'<li><div><strong>'+escape(c.title)+'</strong><span>'+c.order.length+' รายการฝึก</span></div>'+action('enqueue:'+c.id,'เพิ่มเข้าคิว',true)+'</li>').join('');
  return head('ตั้งค่าการฝึก','เลือกกลุ่มและวิธีเพิ่มใบงานถัดไปของคุณ')+
    card('วิธีเลือกใบงาน','<form data-pf-form="settings"><label class="pf-select">กลุ่มแบบฝึก<select name="group">'+groupOptions+'</select></label><fieldset class="pf-fieldset"><legend>การเรียงใบงาน</legend><div class="pf-radios">'+radios+'</div></fieldset><div class="pf-actions"><button class="pf-btn">บันทึกการตั้งค่า</button></div></form>')+
    card('แบบฝึกที่เพิ่มเข้าคิวได้','<p>กลุ่ม'+escape(groups[currentGroup][0])+' · การเลือกแบบ'+escape(modes[currentMode][0])+' ใช้กับใบงานใหม่</p><div class="pf-actions">'+action('enqueue-auto','เพิ่มตามการตั้งค่า')+'</div><ul class="pf-library">'+library+'</ul><div class="pf-actions">'+action('queue','ไปห้องจ่ายยา',true)+'</div>');
}

export function renderProfile(root,route,ctx) {
  const wrapper=document.createElement('div');
  wrapper.className='pf-page';
  wrapper.innerHTML=(route==='settings'?settingsView(getState()):identityView(getProfile(),getState()))+
    '<div class="pf-confirm" data-pf-confirm tabindex="-1" hidden></div>'+message;
  root.replaceChildren(wrapper);
  const notice=wrapper.querySelector('[data-pf-message]');
  const confirmBox=wrapper.querySelector('[data-pf-confirm]');
  let pendingAction=null, fileRevision=0;
  function report(value, isError=false) {
    notice.textContent=value;notice.classList.toggle('pf-error',isError);
  }
  function rerender(msg) {
    if(ctx.refresh) ctx.refresh();else renderProfile(root,route,ctx);
    ctx.notify?.(msg);
  }
  function dismiss() { pendingAction=null;confirmBox.hidden=true;confirmBox.replaceChildren(); }
  function ask(title,copy,confirmText,run) {
    const trigger=document.activeElement;
    pendingAction=run;
    confirmBox.innerHTML='<h2>'+escape(title)+'</h2><p>'+escape(copy)+'</p><div class="pf-actions">'+action('cancel','ยกเลิก',true)+action('confirm',confirmText)+'</div>';
    confirmBox.hidden=false;confirmBox.focus();
    confirmBox.querySelector('[data-pf="cancel"]').onclick=()=>{dismiss();if(trigger?.isConnected)trigger.focus();};
  }
  wrapper.addEventListener('submit',event=>{
    const form=event.target.closest('[data-pf-form]'); if (!form) return;
    event.preventDefault(); const data=new FormData(form);
    try {
      if (form.dataset.pfForm==='identity') {
        saveDeviceNickname(data.get('nickname'));
        rerender(current?'บันทึกชื่อแล้ว':'สร้างโปรไฟล์ประจำเครื่องแล้ว');
      } else {
        const group=oneOf(data.get('group'),Object.keys(groups)), mode=oneOf(data.get('learningMode'),Object.keys(modes));
        act('setGroup',{group});act('setLearningMode',{mode});rerender('บันทึกวิธีเลือกใบงานแล้ว');
      }
    } catch(error) {report(error.message,true);}
  });
  wrapper.addEventListener('click',event=>{
    const target=event.target.closest('button[data-pf]');if (!target) return;
    const op=target.dataset.pf;
    try {
      if (op==='confirm') {const run=pendingAction;dismiss();run?.();}
      else if (op==='guest') {setMode('guest');rerender('เข้าโหมดผู้เยี่ยมชมแล้ว');}
      else if (op==='return-device') ask('กลับไปโปรไฟล์ประจำเครื่องหรือไม่','การออกจากโหมดผู้เยี่ยมชมจะล้างคิวและผลฝึกเฉพาะรอบผู้เยี่ยมชมนี้','กลับโปรไฟล์ประจำเครื่อง',()=>{setMode('device');rerender('เปิดโปรไฟล์ประจำเครื่องแล้ว');});
      else if (op==='export') {report(downloadBackup());}
      else if (op==='pick-file') {fileRevision++;dismiss();wrapper.querySelector('[data-pf-file]').click();}
      else if (op==='queue') ctx.navigate('queue');
      else if (op==='enqueue-auto'||op.startsWith('enqueue:')) {
        const state=act('enqueue',op==='enqueue-auto'?{}:{caseId:op.slice(8)});
        const last=state.queue.at(-1);report('เพิ่มใบงาน '+CASES.find(c=>c.id===last.caseId).title+' เข้าคิวแล้ว');
      }
    } catch(error) {report(error.message,true);}
  });
  wrapper.querySelector('[data-pf-file]')?.addEventListener('change',async event=>{
    const field=event.target,file=field.files[0];field.value='';if (!file) return;
    const revision=++fileRevision;
    try {
      if (!file.size || file.size>MAX_FILE_SIZE) throw new Error('กรุณาเลือกไฟล์สำรอง MCS ขนาดไม่เกิน 4 MB');
      const raw=await file.text();let record;
      try { record=JSON.parse(raw); } catch { throw new Error('ไฟล์นี้อ่านเป็น JSON ไม่ได้'); }
      const backup=validateBackup(record);
      const plan=backup.clinical ? await clinicalForRestore(backup.clinical) : null;
      if(!wrapper.isConnected || revision!==fileRevision)return;
      const s=backup.workspace,who=backup.profile?.name||'ผู้ฝึกประจำเครื่อง';
      const clinical=plan?' · ผลคลินิก '+plan.state.results.length+' ครั้ง'+(plan.state.attempt?' · มีใบงานพักไว้ 1 ใบ':'')+
        (plan.messages.length?' · '+plan.messages.join(' · '):''):' · ไฟล์รุ่นเดิมนี้เก็บข้อมูลคลินิกบนเครื่องไว้ตามเดิม';
      const practice=backup.practice ? ' · โจทย์เภสัชกรรมที่ทำค้าง '+Object.keys(backup.practice.drafts).length+' แฟ้ม · ผลล่าสุด '+backup.practice.history.length+' ครั้ง'
        : ' · โจทย์เภสัชกรรมบนเครื่องจะคงเดิม';
      ask('แทนที่ข้อมูลบนเครื่องนี้หรือไม่',who+' · สำรองเมื่อ '+readableDay(backup.exportedAt)+' · คิวรอ '+s.queue.length+' · ประวัติ '+s.history.length+' ใบงาน'+clinical+practice+' การยืนยันจะแทนที่ข้อมูลที่ระบุของโปรไฟล์ประจำเครื่อง','ยืนยันนำเข้า',()=>{applyBackup(backup,plan);rerender('นำเข้าความคืบหน้าแล้ว');});
    } catch(error) {if(wrapper.isConnected&&revision===fileRevision)report(error.message,true);}
  });
}
