import {checkCase,checkRows,markCase,sampleDraft,fields,names} from './clinical-rules.js';
import {getMode} from './engine.js';
const key='mcs-clinical-work-v1';
const blank=()=>({attempt:null,results:[],awards:{}});
let guest=blank(),memory=blank(),bankPromise;
if(typeof window!=='undefined')window.addEventListener('mcs-mode-change',()=>{ guest=blank() });
const clone=x=>JSON.parse(JSON.stringify(x));
const h=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=ts=>new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeZone:'Asia/Bangkok'}).format(ts);
function stored(){
  if(getMode()==='guest')return guest;
  try{
    const raw=localStorage.getItem(key);
    if(raw){const s=JSON.parse(raw);if(s&&Array.isArray(s.results)&&s.awards&&typeof s.awards==='object') return s}
  }catch{}
  return memory;
}
function save(s){if(getMode()==='guest')guest=s;else{memory=s;try{localStorage.setItem(key,JSON.stringify(s))}catch{}}}
async function catalog(){
  if(!bankPromise)bankPromise=fetch('./data/clinical.json',{cache:'no-cache'}).then(async res=>{
    if(!res.ok)throw Error('โหลดคลังเคสไม่สำเร็จ');
    const data=await res.json();
    if(data.schema!==1||!Array.isArray(data.cases))throw Error('รูปแบบคลังเคสไม่ถูกต้อง');
    const latest=new Map(),ids=new Set(),archived=new Set(data.archived||[]);
    for(const c of data.cases){checkCase(c,true);const version=c.id+'@'+c.version;if(ids.has(version))throw Error('รหัสเวอร์ชันซ้ำในคลัง');ids.add(version);if(!archived.has(version)&&(latest.get(c.id)?.version||0)<c.version)latest.set(c.id,c)}
    return [...latest.values()];
  }).catch(e=>{bankPromise=undefined;throw e});
  return bankPromise;
}
export const getPublishedCases=catalog;
const button=(action,title,primary=false)=>'<button type="button" class="lib-btn '+(primary?'strong':'')+'" data-do="'+action+'">'+title+'</button>';
const rowDesc=r=>fields.map(k=>h(r[k])).join(' · ');
function initialRow(c){return Object.fromEntries(fields.map(k=>[k,k==='qty'?1:c.choices[k][0]]))}
export async function renderLibrary(root,ctx){
  const holder=document.createElement('section');holder.className='lib';root.replaceChildren(holder);
  holder.innerHTML='<h1>คลังเคสและใบงาน</h1><p role="status">กำลังโหลดคลังเคส…</p>';
  let options=[],loadError='',localDraft,detail=null,selectedGroup='*';
  try{options=await catalog()}catch(e){loadError=e.message}
  if(!holder.isConnected)return;
  try{const raw=getMode()==='device'&&localStorage.getItem('mcs-author-preview-v1');if(raw)localDraft=checkCase(JSON.parse(raw))}catch{}
  let s=stored(),err='';
  function begin(c,source){
    if(s.attempt)return;
    s.attempt={id:crypto.randomUUID(),source,case:clone(c),rows:clone(c.seed),checked:false,phase:'edit',feedback:''};
    save(s);paint();
  }
  function optionsCard(c,i,source){
    return '<article class="lib-case"><div><small>'+h(c.group)+'</small><h3>'+h(c.title)+'</h3><p>'+h(c.profile)+'</p></div>'+button('start-'+source+'-'+i,'เปิดใบงาน',true)+'</article>';
  }
  function recent(){
    if(!s.results.length)return '<p class="lib-empty">ยังไม่มีผลในคลังเคสนี้</p>';
    return s.results.map((r,i)=>'<button class="lib-record" data-do="result-'+i+'"><span><b>'+h(r.title)+'</b><small>'+h(stamp(r.at))+' · '+h(r.group)+'</small></span><strong>'+h(r.score)+'% · '+(r.passed?'ผ่าน':'ทบทวน')+'</strong></button>').join('');
  }
  function startPage(){
    const groups=[...new Set(options.map(c=>c.group))].sort((a,b)=>a.localeCompare(b,'th'));
    const filter=groups.length?'<label class="lib-filter">กลุ่มใบงาน<select data-group><option value="*">ทุกกลุ่ม</option>'+groups.map(g=>'<option '+(selectedGroup===g?'selected ':'')+'value="'+h(g)+'">'+h(g)+'</option>').join('')+'</select></label>':'';
    return '<div class="lib-head"><div><h1>คลังเคสและใบงาน</h1><p>เปิดใบงาน ตรวจทานคำตอบ และอ่านผลรายช่อง</p></div><a class="lib-btn" href="#author">พื้นที่ผู้จัดทำเคส</a></div>'+
      '<section class="lib-card"><h2>เคสที่ผู้ดูแลเผยแพร่</h2>'+filter+(loadError?'<p role="alert">'+h(loadError)+'</p>':options.length?options.map((c,i)=>selectedGroup==='*'||c.group===selectedGroup?optionsCard(c,i,'official'):'').join(''):'<p class="lib-empty">ยังไม่มีชุดเคสคลินิกที่ผู้ตรวจอนุมัติให้เผยแพร่</p>')+'</section>'+
      '<section class="lib-card"><h2>แบบฝึกใช้หน้าจอ</h2>'+optionsCard(sampleDraft(),0,'demo')+(localDraft?'<h3>ตัวอย่างจากร่างบนเครื่องนี้</h3>'+optionsCard(localDraft,0,'local'):'')+'</section>'+
      '<section class="lib-card"><h2>ใบประเมินจากผู้สอน</h2><p>ผู้เรียนเปิดไฟล์ใบงานและส่งคำตอบกลับ ผู้สอนตรวจด้วยเกณฑ์ที่เก็บบนเครื่องของตน</p><a class="lib-btn" href="#assessment">ส่งและตรวจใบประเมิน</a></section>'+
      '<section class="lib-card"><h2>ผลล่าสุดของคลังเคส</h2>'+recent()+'</section>';
  }
  function resultPage(r){
    return '<div class="lib-head"><div><h1>ผลการตรวจใบงาน</h1><p>'+h(r.title)+' · '+h(r.group)+' · '+h(stamp(r.at))+'</p></div>'+button('back','กลับคลังเคส')+'</div><section class="lib-card"><h2>'+h(r.score)+'% · '+(r.passed?'ผ่าน':'ควรทบทวน')+'</h2><p>'+h(r.source==='official'?'เคสที่ผู้ดูแลเผยแพร่':r.source==='imported'?'บันทึกผลจากไฟล์สำรอง':'แบบฝึกสมมติ / ร่างในเครื่อง')+'</p>'+
      (r.xp||r.rp?'<p>ผ่านแม่แบบครั้งแรก · '+h(r.xp)+' XP · '+h(r.rp)+' RP</p>':'')+
      (r.source==='imported'&&r.recordedReward?'<p>รางวัลที่ระบุในบันทึกเดิม · '+h(r.recordedReward.xp)+' XP · '+h(r.recordedReward.rp)+' RP</p>':'')+
      r.flags.map(f=>'<p class="lib-flag">'+h(({warn:'ข้อสังเกต',deduct:'หัก '+f.points+' คะแนน',fail:'เงื่อนไขไม่ผ่าน'})[f.effect])+' · '+h(f.reason)+'</p>').join('')+
      r.details.map(d=>'<div class="lib-detail"><b>'+h(d.line)+' · '+h(d.field)+'</b><span>'+h(d.match?'ตรงกับเฉลย':'ต้องทบทวน')+'</span><p>คุณเลือก '+h(d.actual)+' · เฉลย '+h(d.expected)+'</p>'+(d.reason?'<p>เหตุผลผู้จัดทำ · '+h(d.reason)+'</p>':'')+'</div>').join('')+'</section>';
  }
  function worksheet(a){
    const c=a.case,edit=a.phase==='edit';
    const rows=a.rows.map((r,i)=>'<fieldset><legend>รายการ '+(i+1)+'</legend><div class="lib-fields">'+fields.map(k=>'<label>'+h(names[k])+(k==='qty'?'<input type="number" min="1" max="999" data-row="'+i+'" data-field="qty" value="'+h(r.qty)+'">':'<select data-row="'+i+'" data-field="'+k+'">'+c.choices[k].map(v=>'<option '+(v===r[k]?'selected':'')+'>'+h(v)+'</option>').join('')+'</select>')+'</label>').join('')+'</div>'+button('remove-'+i,'ลบรายการ')+'</fieldset>').join('');
    const original=c.order.length?c.order.map(r=>'<li>'+rowDesc(r)+'</li>').join(''):'<li>ไม่มีรายการ</li>';
    return '<div class="lib-head"><div><h1>'+h(c.title)+'</h1><p>'+h(c.group)+' · '+h(a.source==='official'?'เคสที่ผู้ดูแลเผยแพร่':'แบบฝึกสมมติ')+'</p></div><a class="lib-btn" href="#home">พักใบงาน</a></div>'+
     '<section class="lib-card"><h2>ข้อมูลผู้รับบริการ</h2><p>'+h(c.profile)+'</p><h3>ใบสั่งต้นฉบับ</h3><ol>'+original+'</ol></section>'+
     '<section class="lib-card"><h2>'+(edit?'รายการที่คุณเตรียม':'ตรวจทานก่อนยืนยัน')+'</h2>'+
     (edit?rows+(a.rows.length<8?button('add','เพิ่มรายการ'):''):'<ul>'+(a.rows.map(r=>'<li>'+rowDesc(r)+'</li>').join('')||'<li>ไม่มีรายการจ่าย</li>')+'</ul>')+
     (a.feedback?'<p class="lib-flag">'+h(a.feedback)+'</p>':'')+'<div class="lib-actions">'+(edit?(a.checked?'':button('check','ตรวจเบื้องต้น 1 ครั้ง'))+button('review','ตรวจทานใบงาน',true):button('edit','กลับไปแก้ไข')+button('submit','ยืนยันส่งใบงาน',true))+'</div></section>';
  }
  function paint(){
    holder.innerHTML=(detail?resultPage(detail):s.attempt?worksheet(s.attempt):startPage())+(err?'<p role="alert" class="lib-flag">'+h(err)+'</p>':'');
  }
  holder.onchange=e=>{
    const t=e.target;
    if(t.matches('[data-group]')){selectedGroup=t.value;paint();return}
    if(t.hasAttribute('data-field')&&s.attempt?.phase==='edit'){const f=t.dataset.field;s.attempt.rows[+t.dataset.row][f]=f==='qty'?Number(t.value):t.value;save(s)}
  };
  holder.onclick=e=>{
    const btn=e.target.closest('[data-do]');if(!btn)return;const op=btn.dataset.do;err='';
    try{
      if(op==='back'){detail=null;paint();return}
      if(op.startsWith('result-')){detail=s.results[+op.split('-')[1]];paint();return}
      if(op.startsWith('start-')){const [,src,i]=op.split('-');begin(src==='demo'?sampleDraft():src==='local'?localDraft:options[+i],src);return}
      const a=s.attempt;if(!a)return;
      if(op==='add'&&a.phase==='edit'&&a.rows.length<8)a.rows.push(initialRow(a.case));
      if(op.startsWith('remove-')&&a.phase==='edit')a.rows.splice(+op.split('-')[1],1);
      if(op==='check'&&!a.checked&&a.phase==='edit'){
        const result=markCase(a.case,a.rows);a.checked=true;a.feedback=result.score===100&&result.passed?'รายการสอดคล้องกับต้นฉบับ':'ควรทบทวนรายการ';
      }
      if(op==='review'){checkRows(a.case,a.rows);a.phase='review'}
      if(op==='edit')a.phase='edit';
      if(op==='submit'&&a.phase==='review'){
        const result=markCase(a.case,a.rows),first=a.source==='official'&&result.passed&&!Object.hasOwn(s.awards,a.case.id);
        if(first) s.awards[a.case.id]={xp:a.case.xp,rp:a.case.rp};
        detail={...result,id:a.id,caseId:a.case.id,version:a.case.version,title:a.case.title,group:a.case.group,source:a.source,at:Date.now(),xp:first?a.case.xp:0,rp:first?a.case.rp:0};
        s.results=[detail,...s.results.filter(r=>r.id!==a.id)].slice(0,10);s.attempt=null;
      }
      save(s);
    }catch(e){err=e.message}
    paint();
  };
  paint();
}
