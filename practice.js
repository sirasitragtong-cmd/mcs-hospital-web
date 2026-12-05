import {getMode} from './engine.js';
import {icon} from './icons.js';

const STORAGE = 'mcs-practice-progress-v1';
export {STORAGE as PRACTICE_STORAGE_KEY};
const HISTORY_LIMIT = 10;
const allowedId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/i.test(value) && !['constructor','prototype'].includes(value);
const isText = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
const integer = (value, min, max) => Number.isSafeInteger(value) && value >= min && value <= max;
const copy = obj => JSON.parse(JSON.stringify(obj));
const empty = () => ({version:1, drafts:{}, history:[], stats:{}});
const requireState = (ok, message) => { if (!ok) throw Error(message); };
const h = text => String(text ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const thaiDate = time => new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(time);
const kindLabel = kind => kind === 'incident' ? 'จากรายงานเหตุการณ์จริง' : 'สถานการณ์ฝึกอิงหลักฐาน';
const choices = ['ก','ข','ค','ง','จ','ฉ','ช','ซ'];
let catalogPromise;

export function parseQuantity(raw){
  if(typeof raw!=='string'||raw.length>22)return null;
  const ascii=raw.trim().replace(/[๐-๙]/g,ch=>String(ch.charCodeAt(0)-0x0e50));
  return /^(?:\d{1,8}(?:\.\d{0,6})?|\.\d{1,6})$/.test(ascii)?Number(ascii):null;
}
const optionQuantity=(q,text)=>text.endsWith(' '+q.inputUnit)?parseQuantity(text.slice(0,-q.inputUnit.length).trim()):null;
function numericChoice(q,raw){
  const n=parseQuantity(raw);
  if(n===null)return null;
  const match=q.options.findIndex(value=>optionQuantity(q,value)===n);
  // Historical records use option indices for scoring. Preserve the actual entry separately for review.
  return match>=0?match:q.options.findIndex((_,i)=>i!==q.answer);
}
function recordedAnswer(q,record,index){
  const raw=record.quantities?.[index];
  return q.inputUnit&&raw!=null?raw+' '+q.inputUnit:q.options[record.answers[index]];
}

function syringeControl(){
  const marks=Array.from({length:21},(_,i)=>'<i class="'+(i%2?'minor':'major')+'" style="left:'+i*5+'%">'+(i%4===0?'<b>'+i/2+'</b>':'')+'</i>').join('');
  return '<section class="oral-instrument" aria-label="กระบอกตวงยาทางปาก">'
    +'<header><strong>กระบอกตวงยาทางปาก</strong><span data-measurement>— mL</span></header>'
    +'<div class="oral-model"><div class="oral-scale"><div class="oral-tip" aria-hidden="true"></div><div class="oral-rod" aria-hidden="true"><i class="oral-handle"></i></div>'
    +'<div class="oral-tube" aria-hidden="true"><i class="oral-fluid"></i><i class="oral-gasket"></i></div><div class="oral-marks" aria-hidden="true">'+marks+'</div>'
    +'<input class="oral-slider" type="range" min="0" max="10" step="0.1" value="0" aria-label="ตวงปริมาตรยา 0 ถึง 10 มิลลิลิตร"></div></div>'
    +'<small data-scale-note>ลากลูกสูบหรือใช้ปุ่มลูกศรเพื่อปรับทีละ 0.1 mL</small></section>';
}
function showMeasurement(field){
  const widget=field.form.querySelector('.oral-instrument');
  if(!widget)return;
  const raw=field.value.trim(),n=parseQuantity(raw),valid=n!==null&&n<=10;
  const range=widget.querySelector('.oral-slider');
  widget.style.setProperty('--dose-level',valid?n*10+'%':'0%');
  widget.dataset.state=valid?'filled':n===null?'empty':'outside';
  range.value=String(valid?n:0);
  range.setAttribute('aria-valuetext',valid?raw+' มิลลิลิตร':n===null?'ยังไม่ได้ตวง':'ค่าที่พิมพ์อยู่นอกสเกล');
  widget.querySelector('[data-measurement]').textContent=(n===null?'—':raw)+' mL';
  widget.querySelector('[data-scale-note]').textContent=n!==null&&!valid?'ค่าที่พิมพ์อยู่นอกสเกล 0–10 mL คำตอบยังคงตามที่พิมพ์':'ลากลูกสูบหรือใช้ปุ่มลูกศรเพื่อปรับทีละ 0.1 mL';
}

export function checkPracticeCase(c) {
  const ok = valid => requireState(valid,'รายละเอียดโจทย์ไม่ตรงกับรูปแบบของคลัง');
  ok(c && allowedId(c.id) && isText(c.title,240) && ['incident','simulation'].includes(c.kind));
  ok(isText(c.setting,550) && isText(c.brief,3500) && isText(c.category,150) && isText(c.level,80) && integer(c.minutes,1,180));
  ok(Array.isArray(c.context) && c.context.length<=18 && c.context.every(x=>isText(x?.label,200) && isText(x.value,1500)));
  ok(Array.isArray(c.sources) && c.sources.length>0 && c.sources.length<=18 && c.sources.every(s=>{
    if(!isText(s?.title,500) || !isText(s.url,1800) || (s.section!=null && !isText(s.section,1000)))return false;
    try {const url=new URL(s.url);return url.protocol==='https:' && !url.username && !url.password;} catch {return false;}
  }));
  ok(Array.isArray(c.steps) && c.steps.length>0 && c.steps.length<=12 && c.steps.every(s=>isText(s?.prompt,1800) &&
    Array.isArray(s.options) && s.options.length>=2 && s.options.length<=8 && s.options.every(v=>isText(v,1200)) &&
    s.options.length===new Set(s.options).size && integer(s.answer,0,s.options.length-1) && isText(s.rationale,4000) &&
    (s.inputUnit==null || (isText(s.inputUnit,12) && s.options.every(v=>optionQuantity(s,v)!==null) &&
      new Set(s.options.map(v=>optionQuantity(s,v))).size===s.options.length)) &&
    (s.sourceIndices==null || (Array.isArray(s.sourceIndices) && s.sourceIndices.length>0 && s.sourceIndices.every(i=>integer(i,0,c.sources.length-1))))));
  return c;
}
export function loadPracticeCases(){
  if(!catalogPromise)catalogPromise=fetch(new URL('./data/practice-cases.json',import.meta.url),{cache:'no-cache'}).then(async response=>{
    if(!response.ok)throw Error('โหลดคลังโจทย์ไม่สำเร็จ');
    const list=await response.json();
    requireState(Array.isArray(list) && list.length>0 && list.length<=120,'ไม่พบโจทย์ในคลัง');
    list.forEach(checkPracticeCase);
    requireState(new Set(list.map(c=>c.id)).size===list.length,'พบรหัสโจทย์ซ้ำ');
    return list;
  }).catch(e=>{catalogPromise=null;throw e});
  return catalogPromise;
}

// Fingerprint is used only to prevent applying a saved answer to a changed question.
function revision(c){
  // The input widget can change while all prompts, options and grading remain identical.
  const steps=c.steps.map(({inputUnit,...step})=>step);
  const text=JSON.stringify([c.title,c.setting,c.brief,c.context,steps,c.sources]);let hash=2166136261;
  for(let i=0;i<text.length;i++){hash^=text.charCodeAt(i);hash=Math.imul(hash,16777619);}
  return (hash>>>0).toString(16).padStart(8,'0');
}
function quantitiesMatch(record,c){
  return Object.entries(record.quantities||{}).every(([i,raw])=>c.steps[i]?.inputUnit && numericChoice(c.steps[i],raw)===record.answers[i]);
}
function matchesDraft(a,c,rev=revision(c)){
  return a?.revision===rev && a.answers.length===c.steps.length && integer(a.index,0,c.steps.length-1) &&
    a.answers.every((n,i)=>n===null||integer(n,0,c.steps[i].options.length-1)) && quantitiesMatch(a,c);
}
function validateSnapshot(data){
  const valid=condition=>requireState(condition,'ไฟล์ความคืบหน้าโจทย์เภสัชกรรมไม่ถูกต้อง');
  valid(data?.version===1 && data.drafts && data.stats && Array.isArray(data.history) && data.history.length<=HISTORY_LIMIT);
  const out=empty();
  valid(!Array.isArray(data.drafts) && !Array.isArray(data.stats) && typeof data.drafts==='object' && typeof data.stats==='object');
  valid(Object.keys(data.drafts).length<=120 && Object.keys(data.stats).length<=120);
  function common(r){
    valid(r && allowedId(r.caseId) && allowedId(r.id) && typeof r.revision==='string' && /^[0-9a-f]{8}$/.test(r.revision));
    valid(Array.isArray(r.answers) && r.answers.length>=1 && r.answers.length<=12 && r.answers.every(n=>n===null||integer(n,0,7)));
    const record={id:r.id,caseId:r.caseId,revision:r.revision,answers:[...r.answers]};
    if(r.quantities!=null){
      valid(typeof r.quantities==='object'&&!Array.isArray(r.quantities));
      record.quantities={};
      for(const [i,raw] of Object.entries(r.quantities)){
        valid(/^(0|[1-9]\d?)$/.test(i)&&Number(i)<r.answers.length&&r.answers[i]!==null&&parseQuantity(raw)!==null);
        record.quantities[i]=raw;
      }
    }
    return record;
  }
  for(const [id,r] of Object.entries(data.drafts)){
    const a=common(r);valid(id===a.caseId && integer(r.index,0,a.answers.length-1) && ['answer','review'].includes(r.phase) && integer(r.updated,0,8640000000000000));
    valid(r.phase!=='review'||!a.answers.includes(null));
    out.drafts[id]={...a,index:r.index,phase:r.phase,updated:r.updated};
  }
  for(const r of data.history){
    const result=common(r);valid(!result.answers.includes(null) && integer(r.correct,0,result.answers.length) && integer(r.at,0,8640000000000000) && isText(r.title,240));
    out.history.push({...result,title:r.title,correct:r.correct,at:r.at});
  }
  valid(new Set(out.history.map(r=>r.id)).size===out.history.length);
  for(const [id,s] of Object.entries(data.stats)){
    valid(allowedId(id) && s && integer(s.attempts,1,1000000) && integer(s.best,0,100) && integer(s.sum,0,100*s.attempts));
    out.stats[id]={attempts:s.attempts,best:s.best,sum:s.sum};
  }
  return out;
}
export const validatePracticeProgress=validateSnapshot;
export const cleanPracticeProgress=data=>data==null?empty():validateSnapshot(data);
export function createPracticeModel({storage,now=Date.now,makeId=()=>globalThis.crypto?.randomUUID?.() || 'r'+Date.now().toString(36)+Math.random().toString(36).slice(2)}={}) {
  let fallback=empty(), volatile=!storage;
  function read(){
    if(!volatile){
      try {const raw=storage.getItem(STORAGE);if(raw)return validateSnapshot(JSON.parse(raw));}catch{volatile=true}
    }
    return copy(fallback);
  }
  function write(s){
    fallback=copy(s);
    if(!volatile){try{storage.setItem(STORAGE,JSON.stringify(s))}catch{volatile=true}}
  }
  function act(type,c,arg={}){
    const s=read(),rev=revision(c),a=s.drafts[c.id];
    if(type==='start'){
      if(matchesDraft(a,c,rev))return s;
      s.drafts[c.id]={id:makeId(),caseId:c.id,revision:rev,phase:'answer',index:0,answers:c.steps.map(()=>null),updated:now()};
    }else{
      if(type==='submit'&&s.history.some(r=>r.id===arg.id && r.caseId===c.id))return s;
      requireState(a?.id===arg.id && matchesDraft(a,c,rev),'ใบงานมีการเปลี่ยนแปลง กรุณาเปิดโจทย์อีกครั้ง');
      if(type==='quantity'){
        const q=c.steps[a.index];
        requireState(a.phase==='answer' && arg.index===a.index && q.inputUnit && (arg.raw===''||parseQuantity(arg.raw)!==null),'กรอกปริมาตรเป็นตัวเลข');
        a.answers[a.index]=numericChoice(q,arg.raw);
        a.quantities??={};
        if(arg.raw==='')delete a.quantities[a.index];else a.quantities[a.index]=arg.raw.trim();
      }else if(type==='answer'){
        requireState(a.phase==='answer' && arg.index===a.index && integer(arg.choice,0,c.steps[a.index].options.length-1),'เลือกคำตอบที่แสดงในข้อนี้');
        a.answers[a.index]=arg.choice;
        if(a.quantities)delete a.quantities[a.index];
      }else if(type==='move'){
        requireState(integer(arg.index,0,c.steps.length-1),'ไม่พบข้อนี้');a.index=arg.index;a.phase='answer';
      }else if(type==='review'||type==='submit'){
        requireState(a.answers.length===c.steps.length && a.answers.every((n,i)=>integer(n,0,c.steps[i].options.length-1)),'กรุณาเลือกคำตอบให้ครบทุกข้อ');
        if(type==='review')a.phase='review';
        else{
          requireState(a.phase==='review','กรุณาทบทวนก่อนยืนยันส่ง');
          const correct=c.steps.filter((q,i)=>q.answer===a.answers[i]).length,score=Math.round(100*correct/c.steps.length);
          const entry={id:a.id,caseId:c.id,revision:rev,title:c.title,at:now(),answers:[...a.answers],correct};
          if(a.quantities)entry.quantities={...a.quantities};
          s.history=[entry,...s.history].slice(0,HISTORY_LIMIT);
          const old=s.stats[c.id]||{attempts:0,best:0,sum:0};
          s.stats[c.id]={attempts:old.attempts+1,best:Math.max(old.best,score),sum:old.sum+score};
          delete s.drafts[c.id];
        }
      }else{throw Error('ไม่พบคำสั่งนี้')}
      if(s.drafts[c.id])s.drafts[c.id].updated=now();
    }
    write(s);return s;
  }
  return {read,act,restore(data){const s=validateSnapshot(data);write(s);return s}};
}
let storage;
try{storage=globalThis.localStorage}catch{}
const device=createPracticeModel({storage});
let guest=createPracticeModel();
const filterKey='mcs-practice-filters-v1';
let deviceFilters={},guestFilters={};
function readFilters(){
  if(getMode()==='guest')return guestFilters;
  try{
    const raw=storage?.getItem(filterKey);
    if(raw)return JSON.parse(raw)||{};
  }catch{}
  return deviceFilters;
}
function saveFilters(category,kind){
  if(getMode()==='guest'){guestFilters={category,kind};return;}
  deviceFilters={category,kind};
  try{storage?.setItem(filterKey,JSON.stringify(deviceFilters))}catch{}
}
if(typeof window!=='undefined')window.addEventListener('mcs-mode-change',()=>{guest=createPracticeModel();guestFilters={};});
const current=()=>getMode()==='guest'?guest:device;
export const exportPracticeProgress=()=>current().read();
export const restorePracticeProgress=data=>current().restore(cleanPracticeProgress(data));
export const getPracticeHistory=()=>current().read().history.map(r=>({...r,score:Math.round(100*r.correct/r.answers.length)}));
export function getPracticeSummary(){
  const s=current().read(),stats=Object.values(s.stats),attempts=stats.reduce((n,x)=>n+x.attempts,0);
  const recent=Object.values(s.drafts).sort((a,b)=>b.updated-a.updated)[0];
  return {completed:stats.length,attempts,averageScore:attempts?Math.round(stats.reduce((n,x)=>n+x.sum,0)/attempts):null,bestScore:attempts?Math.max(...stats.map(x=>x.best)):null,activeCount:Object.keys(s.drafts).length,lastCaseId:recent?.caseId||s.history[0]?.caseId||null};
}

const link=id=>'#practice/'+encodeURIComponent(id);
const resultLink=id=>link('result-'+id);
const caseTiming=c=>'<span>'+icon('clock',15)+h(c.minutes)+' นาที</span><span>'+icon('clipboard',15)+c.steps.length+' ข้อ</span>';
const actButton=(op,text,primary=false,attrs='')=>'<button type="button" class="rx-btn '+(primary?'rx-primary':'')+'" data-rx="'+op+'" '+attrs+'>'+text+'</button>';
const counterArt='<div class="rx-counter-art" aria-hidden="true"><i class="rx-art-chart"><i></i></i><i class="rx-art-bottle"><i></i></i><i class="rx-art-blister"></i><i class="rx-art-capsule"></i></div>';
const sourceLinks=(c,indices)=>'<ul class="rx-source-list">'+(indices??c.sources.map((_,i)=>i)).map(i=>{
  const src=c.sources[i];return '<li><a target="_blank" rel="noopener noreferrer" href="'+h(src.url)+'">'+h(src.title)+'</a>'+(src.section?'<span>'+h(src.section)+'</span>':'')+'</li>';
}).join('')+'</ul>';
function workstation(c,work,{compact=false,score=''}={}){
  const recordTitle=icon('clipboard',20)+' ข้อมูลประกอบการตัดสินใจ';
  const facts=c.context.map(f=>'<div><dt>'+h(f.label)+'</dt><dd>'+h(f.value)+'</dd></div>').join('');
  return '<a class="rx-back" href="#practice">‹ กลับไปเลือกโจทย์</a><section class="rx-clipboard"><header class="rx-work-head"><span class="rx-work-mark">'+icon('clipboard',30)+'</span><div><span class="rx-type">'+h(kindLabel(c.kind))+'</span><h1>'+h(c.title)+'</h1></div>'+score+'</header>'+
    '<div class="rx-work-area"><section class="rx-record" data-folded="'+compact+'"><h2><span class="rx-record-wide">'+recordTitle+'</span><button type="button" class="rx-record-toggle" data-rx="record" aria-controls="rx-record-content" aria-expanded="'+!compact+'">'+recordTitle+'</button></h2>'+
    '<div class="rx-record-content" id="rx-record-content"><p class="rx-setting">'+icon('location',16)+h(c.setting)+'</p><p class="rx-brief">'+h(c.brief)+'</p><dl class="rx-facts">'+facts+'</dl></div></section><div class="rx-decisions">'+work+'</div></div></section>';
}
export async function renderPractice(root,ctx={}){
  const go=hash=>{if(ctx.openPractice)ctx.openPractice(hash.replace(/^#?practice\/?/,''));else location.hash=hash;};
  const page=document.createElement('section');page.className='rx-practice';root.replaceChildren(page);
  page.innerHTML='<h1>โจทย์เภสัชกรรม</h1><p role="status">กำลังเปิดแฟ้มโจทย์…</p>';
  let bank;
  try{bank=await loadPracticeCases()}catch{
    if(page.isConnected){page.innerHTML='<div class="rx-paper"><h1>เปิดคลังโจทย์ไม่สำเร็จ</h1><p>กรุณาตรวจการเชื่อมต่อ แล้วลองโหลดอีกครั้ง</p>'+actButton('retry','ลองโหลดอีกครั้ง',true)+'</div>';page.onclick=()=>{if(page.isConnected)renderPractice(root,ctx)}}
    return;
  }
  if(!page.isConnected)return;
  const byId=new Map(bank.map(c=>[c.id,c]));
  const c=ctx.caseId?byId.get(ctx.caseId):null;
  const historyRoute=ctx.caseId==='history';
  const categories=[...new Set(bank.map(item=>item.category))],saved=readFilters();
  let category=categories.includes(saved.category)?saved.category:'',kind=['incident','simulation'].includes(saved.kind)?saved.kind:'';
  let tab=historyRoute?'history':'catalog',resultId=ctx.caseId?.startsWith('result-')?ctx.caseId.slice(7):null,notice='',busy=false;
  let quantityWrites=Promise.resolve();

  const filtered=()=>bank.filter(item=>(!category||item.category===category)&&(!kind||item.kind===kind));
  function nextChoice(list,s){
    const pending=list.filter(item=>matchesDraft(s.drafts[item.id],item)).sort((a,b)=>s.drafts[b.id].updated-s.drafts[a.id].updated);
    if(pending.length)return {label:'ทำเคสที่ค้างไว้ล่าสุดต่อ',items:pending.slice(0,1)};
    const fresh=list.filter(item=>!s.stats[item.id]);
    if(fresh.length)return {label:'สุ่มเริ่มเคสที่ยังไม่เคยทำจบ',items:fresh};
    return {label:'สุ่มเคสที่ทำจบแล้วมาฝึกซ้ำ',items:list};
  }

  function caseCard(c,i,s){
    const a=s.drafts[c.id],stats=s.stats[c.id],pending=matchesDraft(a,c);
    const status=pending?'ทำค้างไว้':stats?'ฝึกแล้ว':'';
    return '<article class="rx-case-card rx-tone-'+(i%4)+'"><div class="rx-card-top"><span class="rx-category">'+icon(['pill','bag','flask','clipboard'][i%4],17)+h(c.category)+'</span>'+(status?'<small class="rx-state">'+h(status)+'</small>':'')+'</div><h2><a href="'+link(c.id)+'">'+h(c.title)+'</a></h2><div class="rx-kind">'+h(kindLabel(c.kind))+'</div><div class="rx-card-bottom"><span class="rx-meta">'+caseTiming(c)+'</span><a class="rx-open" href="'+link(c.id)+'">'+(pending?'ทำต่อ':stats?'เปิดโจทย์อีกครั้ง':'เปิดโจทย์')+'</a></div></article>';
  }
  function history(s){
    if(!s.history.length)return '<div class="rx-paper rx-empty">'+icon('history',30)+'<h2>ยังไม่มีผลการฝึก</h2><p>เมื่อยืนยันส่งโจทย์ ผลและเฉลยจะอยู่ที่นี่</p>'+actButton('catalog','เลือกโจทย์',true)+'</div>';
    return '<section class="rx-paper"><h2>ผล 10 ครั้งล่าสุด</h2><div class="rx-records">'+s.history.map(r=>'<button class="rx-history-row" data-rx="result" data-id="'+h(r.id)+'"><span><b>'+h(byId.get(r.caseId)?.title||r.title)+'</b><small>'+h(thaiDate(r.at))+'</small></span><strong>'+r.correct+' / '+r.answers.length+'</strong></button>').join('')+'</div></section>';
  }
  function catalogue(s){
    const completed=Object.keys(s.stats).filter(id=>byId.has(id)).length;
    const bar='<div class="rx-heading rx-desk-heading"><div class="rx-desk-copy"><span class="rx-type">'+icon('pill',16)+' ห้องจ่ายยา</span><h1>โจทย์เภสัชกรรม</h1><p>ฝึกตัดสินใจจากข้อมูลหน้างาน แล้วเปิดเฉลยพร้อมเอกสารต้นทาง</p></div>'+counterArt+'<div class="rx-progress"><strong>'+completed+' / '+bank.length+'</strong><small>แฟ้มที่ทำแล้ว</small></div></div>';
    const nav='<div class="rx-tabs" aria-label="หน้าโจทย์"><button type="button" data-rx="catalog" aria-pressed="'+(tab==='catalog')+'">'+icon('clipboard',17)+' เลือกโจทย์</button><button type="button" data-rx="history" aria-pressed="'+(tab==='history')+'">'+icon('history',17)+' ประวัติของฉัน</button></div>';
    if(tab==='history')return bar+nav+history(s);
    const list=filtered();
    const drop=(name,label,current,opts)=>'<label>'+label+'<select data-filter="'+name+'">'+opts.map(([v,l])=>'<option value="'+h(v)+'" '+(current===v?'selected':'')+'>'+h(l)+'</option>').join('')+'</select></label>';
    const quick=list.length?actButton('pick',icon('queue',18)+nextChoice(list,s).label,true):'';
    return bar+nav+'<div class="rx-filters">'+drop('category','หัวข้อ',category,[['','ทุกหัวข้อ'],...categories.map(x=>[x,x])])+drop('kind','ที่มาของโจทย์',kind,[['','ทุกประเภท'],['incident',kindLabel('incident')],['simulation',kindLabel('simulation')]])+quick+'</div>'+
      (list.length?'<div class="rx-grid">'+list.map((item,i)=>caseCard(item,i,s)).join('')+'</div>':'<div class="rx-paper rx-empty"><p>ยังไม่มีโจทย์ตามตัวกรองนี้</p>'+actButton('clear','ล้างตัวกรอง')+'</div>');
  }
  function brief(c,s){
    const stale=s.drafts[c.id]&&!matchesDraft(s.drafts[c.id],c);
    const last=s.history.find(r=>r.caseId===c.id);
    const status=stale?'โจทย์ได้รับการปรับรุ่น เริ่มใหม่เพื่อใช้ข้อมูลล่าสุด':last?'คุณเคยทำโจทย์นี้แล้ว':'';
    const footer=(last?'<a class="rx-btn" href="'+resultLink(last.id)+'">ดูผลครั้งล่าสุด</a>':'')+actButton('start',last?'ฝึกอีกครั้ง':'เริ่มทำโจทย์',true);
    return workstation(c,'<section class="rx-paper rx-start"><h2>'+icon('bag',20)+' งานที่ได้รับ</h2><p class="rx-first-question">'+h(c.steps[0].prompt)+'</p><div class="rx-meta"><span>'+icon('layers',15)+h(c.level)+'</span>'+caseTiming(c)+'</div>'+(status?'<p>'+h(status)+'</p>':'')+'<div class="rx-actions">'+footer+'</div></section>');
  }
  function answer(c,a){
    const i=a.index,q=c.steps[i],num=i+1,count=a.answers.filter(v=>v!==null).length;
    const nav='<div class="rx-step-nav"><div><b>คำถาม '+num+' / '+c.steps.length+'</b><span>ตอบแล้ว '+count+' ข้อ</span></div><progress max="'+c.steps.length+'" value="'+count+'" aria-label="จำนวนข้อที่ตอบแล้ว"></progress></div>';
    let input;
    if(q.inputUnit){
      const raw=a.quantities?.[i]??(a.answers[i]===null?'':String(optionQuantity(q,q.options[a.answers[i]])));
      input='<label class="rx-quantity"><span>คำตอบของคุณ ('+h(q.inputUnit)+')</span><span class="rx-quantity-entry"><input name="rx-quantity" type="text" inputmode="decimal" maxlength="22" autocomplete="off" required value="'+h(raw)+'"><strong aria-hidden="true">'+h(q.inputUnit)+'</strong></span></label><p class="rx-number-error" role="status"></p>';
      if(c.id==='amoxicillin-volume'&&q.inputUnit==='mL')input=syringeControl()+input;
    }else{
      input='<div class="rx-options">'+q.options.map((v,j)=>'<label class="rx-option"><input type="radio" name="rx-choice" value="'+j+'" '+(a.answers[i]===j?'checked':'')+' required><span class="rx-letter">'+choices[j]+'</span><span>'+h(v)+'</span></label>').join('')+'</div>';
    }
    const actions='<div class="rx-actions"><a class="rx-pause" href="#practice">พักโจทย์</a>'+(i>0?actButton('previous','ข้อก่อนหน้า'):'')+'<button type="submit" class="rx-btn rx-primary" '+(a.answers[i]===null?'disabled':'')+'>'+(num===c.steps.length?'ทบทวนคำตอบ':'ข้อต่อไป')+'</button></div>';
    return workstation(c,'<form class="rx-paper rx-question" data-form="answer">'+nav+'<fieldset><legend tabindex="-1">'+h(q.prompt)+'</legend>'+input+'</fieldset>'+actions+'</form>',{compact:true});
  }
  function review(c,a){
    const rows=c.steps.map((q,i)=>'<li><div><strong>'+h(q.prompt)+'</strong><p>คำตอบที่เลือก · '+h(recordedAnswer(q,a,i))+'</p></div>'+actButton('edit','แก้ไข',false,'data-index="'+i+'" aria-label="แก้ไขข้อ '+(i+1)+'"')+'</li>').join('');
    return workstation(c,'<section class="rx-paper rx-check"><h2 tabindex="-1">'+icon('clipboard',22)+' ทบทวนก่อนส่ง</h2><ol class="rx-review">'+rows+'</ol><div class="rx-actions"><a class="rx-pause" href="#practice">พักโจทย์</a>'+actButton('submit','ยืนยันส่งคำตอบ',true)+'</div></section>',{compact:true});
  }
  function result(r){
    const item=byId.get(r.caseId),canShow=item&&revision(item)===r.revision&&r.answers.length===item.steps.length&&r.answers.every((n,i)=>integer(n,0,item.steps[i].options.length-1))&&quantitiesMatch(r,item);
    const achieved=canShow?item.steps.filter((q,i)=>q.answer===r.answers[i]).length:r.correct;
    const score='<div class="rx-progress"><strong>'+achieved+' / '+r.answers.length+'</strong><small>ข้อที่ตอบถูก</small></div>';
    const actions='<div class="rx-actions rx-footer"><a class="rx-btn" href="#practice/history">ประวัติของฉัน</a>'+actButton('back','เลือกโจทย์อื่น')+(item?'<button class="rx-btn rx-primary" data-rx="again" data-id="'+h(item.id)+'">ฝึกซ้ำ</button>':'')+'</div>';
    if(!canShow)return '<a href="#practice" class="rx-back">‹ กลับไปเลือกโจทย์</a><div class="rx-heading"><h1>'+h(r.title)+'</h1>'+score+'</div><div class="rx-paper"><p>เนื้อหาโจทย์ได้รับการปรับรุ่นแล้ว คะแนนนี้บันทึกจากรุ่นที่คุณทำ</p></div>'+actions;
    const details=item.steps.map((q,i)=>{
      const right=q.answer===r.answers[i];
      return '<section class="rx-paper rx-result '+(right?'rx-correct':'rx-revisit')+'"><div class="rx-result-status">'+icon(right?'check':'book',18)+' ข้อ '+(i+1)+' · '+(right?'ตอบถูก':'ทบทวน')+'</div><h3>'+h(q.prompt)+'</h3><p><b>คุณเลือก</b> '+h(recordedAnswer(q,r,i))+'</p>'+(!right?'<p><b>คำตอบที่ถูก</b> '+h(q.options[q.answer])+'</p>':'')+'<div class="rx-rationale"><b>เหตุผล</b><p>'+h(q.rationale)+'</p></div><details class="rx-sources"><summary>เอกสารอ้างอิงของข้อนี้</summary>'+sourceLinks(item,q.sourceIndices)+'</details></section>';
    }).join('');
    return workstation(item,'<header class="rx-result-heading"><h2>'+icon('check',20)+' ผลการฝึก</h2><span>'+h(thaiDate(r.at))+'</span></header>'+details+actions,{compact:true,score});
  }
  function paint(){
    const s=current().read();const r=resultId&&s.history.find(r=>r.id===resultId);
    if(r)page.innerHTML=result(r);
    else if(resultId)page.innerHTML='<div class="rx-paper"><h1>ไม่พบผลครั้งนี้ในโปรไฟล์ปัจจุบัน</h1><p>โปรไฟล์บนอุปกรณ์นี้เก็บผล 10 ครั้งล่าสุด</p><a href="#practice/history">ดูประวัติของฉัน</a></div>';
    else if(ctx.caseId&&!c&&!historyRoute)page.innerHTML='<div class="rx-paper"><h1>ไม่พบโจทย์ที่เลือก</h1><a href="#practice">กลับไปเลือกโจทย์</a></div>';
    else if(!c)page.innerHTML=catalogue(s);
    else{const a=s.drafts[c.id];page.innerHTML=matchesDraft(a,c)?a.phase==='review'?review(c,a):answer(c,a):brief(c,s);}
    const field=page.querySelector('[name="rx-quantity"]');
    if(field)showMeasurement(field);
    if(notice){const alert=document.createElement('p');alert.className='rx-alert';alert.setAttribute('role','alert');alert.textContent=notice;page.prepend(alert);}
  }
  function returnToCatalog(){
    resultId=null;tab='catalog';notice='';
    if(ctx.caseId){go('practice');return}paint();
  }
  async function apply(type,selected,arg={}){
    if(busy)return;
    busy=true;notice='';
    try{
      const model=current(),run=()=>model.act(type,selected,arg);
      const s=getMode()==='device'&&globalThis.navigator?.locks?await navigator.locks.request(STORAGE,run):run();
      if(!page.isConnected||model!==current())return;
      if(type==='start' && selected.id!==ctx.caseId){go(link(selected.id));return;}
      if(type==='submit'){
        const saved=s.history.find(r=>r.id===arg.id);
        if(saved){ctx.onPracticeComplete?.(saved);go(resultLink(saved.id));return;}
      }
      if(type==='answer'){
        const form=page.querySelector('[data-form="answer"]');if(form)form.querySelector('[type="submit"]').disabled=false;
        const count=s.drafts[selected.id].answers.filter(v=>v!==null).length;
        const progress=page.querySelector('.rx-step-nav progress');if(progress){progress.value=count;page.querySelector('.rx-step-nav span').textContent='ตอบแล้ว '+count+' ข้อ'}
      }else{paint();page.querySelector('.rx-question legend,.rx-check h2')?.focus({preventScroll:true});}
    }catch(e){notice=e.message;paint()}finally{busy=false}
  }
  function applyMeasuredValue(range){
    const field=range.form.elements['rx-quantity'];
    field.value=range.value;
    field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  // A zero setting is a response only when the learner explicitly selects it.
  page.addEventListener('pointerup',e=>{
    if(e.target.matches('.oral-slider')&&e.target.form.elements['rx-quantity'].value==='')applyMeasuredValue(e.target);
  });
  page.addEventListener('keydown',e=>{
    if(e.key==='Home'&&e.target.matches('.oral-slider')&&e.target.form.elements['rx-quantity'].value===''){
      e.target.value='0';applyMeasuredValue(e.target);
    }
  });
  let handleDrag=null;
  page.onpointerdown=e=>{
    const handle=e.target.closest('.oral-handle');
    if(!handle||!e.isPrimary||e.button!==0)return;
    const scale=handle.closest('.oral-scale'),range=scale.querySelector('.oral-slider');
    handle.setPointerCapture(e.pointerId);
    handleDrag={handle,range,start:e.clientX,initial:Number(range.value),width:scale.getBoundingClientRect().width};
    e.preventDefault();range.focus({preventScroll:true});
  };
  page.onpointermove=e=>{
    if(!handleDrag||!handleDrag.handle.hasPointerCapture(e.pointerId))return;
    const {range,initial,start,width}=handleDrag;
    const next=Math.max(0,Math.min(10,Math.round(10*(initial+(e.clientX-start)*10/width))/10));
    if(Number(range.value)!==next){range.value=String(next);applyMeasuredValue(range);}
  };
  page.addEventListener('lostpointercapture',()=>{handleDrag=null;});
  page.oninput=e=>{
    const el=e.target;
    if(el.matches('.oral-slider')){applyMeasuredValue(el);return;}
    if(el.name!=='rx-quantity'||!c)return;
    const a=current().read().drafts[c.id];if(!a)return;
    const numeric=parseQuantity(el.value)!==null,raw=numeric?el.value.trim():'',invalid=!numeric&&el.value!=='';
    el.setAttribute('aria-invalid',String(invalid));
    showMeasurement(el);
    el.form.querySelector('.rx-number-error').textContent=invalid?'กรอกเป็นจำนวน เช่น 2 หรือ 2.5':'';
    el.form.querySelector('[type="submit"]').disabled=!numeric;
    const count=a.answers.filter((n,i)=>n!==null&&i!==a.index).length+Number(numeric);
    el.form.querySelector('progress').value=count;
    el.form.querySelector('.rx-step-nav span').textContent='ตอบแล้ว '+count+' ข้อ';
    const model=current(),run=()=>model.act('quantity',c,{id:a.id,index:a.index,raw});
    quantityWrites=quantityWrites.then(()=>getMode()==='device'&&globalThis.navigator?.locks?navigator.locks.request(STORAGE,run):run()).catch(e=>{if(page.isConnected){notice=e.message;paint()}});
  };
  page.onchange=async e=>{
    const el=e.target;
    if(el.dataset.filter){if(el.dataset.filter==='category')category=el.value;else kind=el.value;saveFilters(category,kind);const focus=el.dataset.filter;paint();page.querySelector('[data-filter="'+focus+'"]')?.focus();return}
    if(el.name==='rx-choice'&&c){const a=current().read().drafts[c.id];if(a)await apply('answer',c,{id:a.id,index:a.index,choice:Number(el.value)})}
  };
  page.onsubmit=async e=>{
    e.preventDefault();if(e.target.dataset.form!=='answer'||!c)return;
    await quantityWrites;
    const a=current().read().drafts[c.id];if(!a)return;
    await apply(a.index+1<c.steps.length?'move':'review',c,{id:a.id,index:a.index+1});
  };
  page.onclick=async e=>{
    const btn=e.target.closest('[data-rx]');if(!btn || busy)return;
    const op=btn.dataset.rx, s=current().read(),a=c&&s.drafts[c.id];
    if(op==='record'){
      const record=btn.closest('.rx-record'),expanded=record.dataset.folded==='true';
      record.dataset.folded=String(!expanded);btn.setAttribute('aria-expanded',String(expanded));return;
    }
    if(op==='back'){e.preventDefault();returnToCatalog();return}
    if(op==='history'||op==='catalog'){const target=op==='history'?'#practice/history':'#practice';if(ctx.openPractice||location.hash!==target)go(target);else{tab=op;resultId=null;paint()}return}
    if(op==='clear'){kind='';category='';saveFilters(category,kind);paint();return}
    if(op==='pick'){
      const {items}=nextChoice(filtered(),s);
      if(items.length)await apply('start',items[Math.floor(Math.random()*items.length)]);
      return;
    }
    if(op==='result'){go(resultLink(btn.dataset.id));return}
    if(op==='again'){
      const item=byId.get(btn.dataset.id);if(!item)return;
      resultId=null;await apply('start',item);
      return;
    }
    if(!c)return;
    if(op==='start')await apply('start',c);
    else if(a&&op==='submit')await apply('submit',c,{id:a.id});
    else if(a&&(op==='previous'||op==='edit'))await apply('move',c,{id:a.id,index:op==='previous'?a.index-1:Number(btn.dataset.index)});
  };
  paint();
}
