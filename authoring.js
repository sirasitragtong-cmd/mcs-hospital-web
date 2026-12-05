import { fields, names, checkCase, sampleDraft, markCase } from './clinical-rules.js';
import { getMode } from './engine.js';

const STORAGE='mcs-author-workspace-v1';
const PREVIEW='mcs-author-preview-v1';
const MAX_IMPORT=1024*1024;
const choiceFields=fields.filter(k=>k!=='qty');
const E=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const copy=value=>JSON.parse(JSON.stringify(value));
const key=c=>c.id+'@'+c.version;
const uid=()=>globalThis.crypto?.randomUUID?.()||'draft-'+Date.now()+'-'+Math.random().toString(36).slice(2);
const unique=arr=>[...new Set(arr)];
const opt=(value,selected,label=value)=>'<option value="'+E(value)+'"'+(String(value)===String(selected)?' selected':'')+'>'+E(label)+'</option>';
const cmd=(op,title,attrs='')=>'<button type="button" class="ma-btn" data-cmd="'+op+'" '+attrs+'>'+E(title)+'</button>';
let volatile=null;

function blank(){
  return {id:'',version:1,status:'draft',reviewer:'',title:'',group:'',profile:'',choices:{item:[],strength:[],units:[],sig:[]},
    order:[],seed:[],answers:[[]],weights:{item:1,strength:1,units:1,sig:1,qty:1},rationale:{},critical:[],xp:0,rp:0};
}
function editableCopy(raw){
  const s=blank();
  const val=(v,limit=180)=>{if(v==null)return '';if(typeof v!=='string'||v.length>limit)throw Error('ข้อความในสำเนาร่างไม่ถูกต้อง');return v;};
  const num=(v,max)=>{if(!Number.isInteger(v)||v<0||v>max)throw Error('จำนวนในสำเนาร่างไม่ถูกต้อง');return v;};
  const rows=list=>{
    if(!Array.isArray(list)||list.length>8)throw Error('จำนวนรายการในสำเนาร่างไม่ถูกต้อง');
    return list.map(r=>Object.fromEntries(fields.map(k=>[k,k==='qty'?num(r?.[k],999):val(r?.[k],100)])));
  };
  if(raw?.status!=='draft'||!Array.isArray(raw.answers)||!raw.answers.length||raw.answers.length>12||!Array.isArray(raw.critical)||raw.critical.length>20)throw Error('รูปแบบสำเนาร่างไม่ถูกต้อง');
  for(const k of ['title','id','group','reviewer','profile'])s[k]=val(raw[k],k==='profile'?1200:k==='id'?48:180);
  for(const k of ['version','xp','rp'])s[k]=num(raw[k],k==='version'?99999:10000);
  for(const k of fields){
    if(k!=='qty'){
      if(!Array.isArray(raw.choices?.[k])||raw.choices[k].length>50)throw Error('จำนวนตัวเลือกในสำเนาร่างไม่ถูกต้อง');
      s.choices[k]=raw.choices[k].map(v=>val(v,100));
    }
    s.weights[k]=num(raw.weights?.[k],100);
    if(raw.rationale?.[k])s.rationale[k]=val(raw.rationale[k],600);
  }
  s.order=rows(raw.order);s.seed=rows(raw.seed);s.answers=raw.answers.map(rows);
  s.critical=raw.critical.map(r=>{
    if(!fields.includes(r?.field)||!['equals','missing-item'].includes(r.when)||!['warn','deduct','fail'].includes(r.effect))throw Error('รูปแบบกฎในสำเนาร่างไม่ถูกต้อง');
    const n={field:r.field,when:r.when,effect:r.effect,reason:val(r.reason,600),value:r.field==='qty'&&r.when==='equals'?num(r.value,999):val(r.value,100)};
    if(r.effect==='deduct')n.points=num(r.points,100);
    return n;
  });
  return s;
}
function wrap(c){return {uid:uid(),c:copy(c),archived:false,at:Date.now()};}
function loadWorkspace(){
  let raw;try{raw=globalThis.localStorage?.getItem(STORAGE);}catch{}
  try{
    const a=raw?JSON.parse(raw):volatile;
    if(a?.version===1&&Array.isArray(a.items)&&a.items.every(x=>typeof x.uid==='string'&&x.c?.choices&&x.c?.weights&&Array.isArray(x.c.answers)))return a;
  }catch{}
  return {version:1,selected:null,items:[]};
}
function saveWorkspace(state){
  volatile=state;
  try{localStorage.setItem(STORAGE,JSON.stringify(state));return true;}catch{return false;}
}
function fileDownload(name,value){
  const blob=new Blob([JSON.stringify(value,null,2)+'\n'],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function section(title,html,open=false){
  return '<details class="ma-section"'+(open?' open':'')+'><summary>'+E(title)+'</summary><div class="ma-section-body">'+html+'</div></details>';
}
function input(label,name,value,{type='text',long=false,min='',limit=180}={}){
  const attr=' data-field="'+E(name)+'" maxlength="'+limit+'"';
  return '<label>'+E(label)+(long?'<textarea'+attr+' rows="3">'+E(value)+'</textarea>':
    '<input type="'+type+'"'+attr+' value="'+E(value)+'"'+(min!==''?' min="'+min+'"':'')+'>')+'</label>';
}
function getRows(c,source,index){return source==='answer'?c.answers[index]:c[source];}
function rowsEditor(c,source,index=0){
  const rows=getRows(c,source,index),attrs='data-source="'+source+'" data-set="'+index+'"';
  return '<div class="ma-rows" '+attrs+'>'+rows.map((r,i)=>'<fieldset class="ma-line"><legend>รายการ '+(i+1)+'</legend><div class="ma-fields">'+fields.map(f=>{
    const a='data-row="'+i+'" data-key="'+f+'"';
    const choices=unique([...(r[f]?[r[f]]:[]),...(c.choices[f]||[])]);
    return '<label>'+E(names[f])+(f==='qty'?'<input type="number" min="1" max="999" '+a+' value="'+E(r[f])+'">':
      '<select '+a+'>'+opt('',r[f],'เลือก')+choices.map(v=>opt(v,r[f])).join('')+'</select>')+'</label>';
  }).join('')+'</div>'+cmd('remove-row','ลบรายการนี้','data-at="'+i+'"')+'</fieldset>').join('')+
    cmd('add-row','เพิ่มรายการ',rows.length>=8?'disabled':'')+'</div>';
}
function ruleEditor(c){
  return c.critical.map((r,i)=>{
    const attr=k=>'data-rule="'+i+'" data-rkey="'+k+'"';
    const choose=(label,k,items)=>'<label>'+label+'<select '+attr(k)+'>'+items.map(([v,t])=>opt(v,r[k],t)).join('')+'</select></label>';
    const values=r.when==='missing-item'?c.choices.item:c.choices[r.field]||[];
    return '<fieldset class="ma-line"><legend>กฎ '+(i+1)+'</legend><div class="ma-fields">'+
      choose('เงื่อนไข','when',[['equals','มีค่าตรงกับ'],['missing-item','ขาดผลิตภัณฑ์']])+
      (r.when==='missing-item'?'':choose('ช่องที่ตรวจ','field',fields.map(f=>[f,names[f]])))+
      (r.field==='qty'&&r.when!=='missing-item'?'<label>ค่า<input type="number" min="1" max="999" '+attr('value')+' value="'+E(r.value)+'"></label>':choose('ค่า','value',unique([...(r.value?[r.value]:[]),...values]).map(v=>[v,v])))+
      choose('ผลจากกฎ','effect',[['warn','เตือน'],['deduct','หักคะแนน'],['fail','ไม่ผ่านทันที']])+
      (r.effect==='deduct'?'<label>คะแนนที่หัก<input type="number" min="1" max="100" '+attr('points')+' value="'+E(r.points??1)+'"></label>':'')+
      '</div><label>เหตุผลที่ผู้เรียนจะเห็น<input maxlength="600" '+attr('reason')+' value="'+E(r.reason)+'"></label>'+
      cmd('remove-rule','ลบกฎนี้','data-at="'+i+'"')+'</fieldset>';
  }).join('')+cmd('add-rule','เพิ่มกฎ',c.critical.length>=20?'disabled':'');
}
function readCatalog(value){
  if(value?.schema!==1||!Array.isArray(value.cases))throw Error('คลังต้นทางมีรูปแบบไม่ถูกต้อง');
  const seen=new Set();
  for(const c of value.cases){checkCase(c,true);if(seen.has(key(c)))throw Error('คลังต้นทางมีรหัสและรุ่นซ้ำ');seen.add(key(c));}
  if(value.archived!==undefined&&(!Array.isArray(value.archived)||value.archived.some(id=>typeof id!=='string'||!seen.has(id))))throw Error('รายการพักเผยแพร่ในคลังต้นทางไม่ถูกต้อง');
  return value;
}

export function reviewedCatalog(catalog,draft,reviewer){
  readCatalog(catalog);
  const c=copy(draft);c.reviewer=String(reviewer||'').trim();c.status='published';checkCase(c,true);
  if(catalog.cases.some(x=>key(x)===key(c)))throw Error('รหัสและรุ่นนี้อยู่ในคลังแล้ว กรุณาสร้างรุ่นใหม่');
  return {...copy(catalog),cases:[...copy(catalog.cases),c]};
}
export function retireCatalog(catalog,id){
  readCatalog(catalog);
  if(!catalog.cases.some(c=>key(c)===id))throw Error('ไม่พบรุ่นในคลังต้นทาง');
  return {...copy(catalog),archived:unique([...(catalog.archived||[]),id])};
}

export async function renderAuthoring(root,ctx){
  if(getMode()==='guest'){
    root.innerHTML='<section class="ma-author"><h1>โต๊ะผู้จัดทำใบงาน</h1><p>เปิดโปรไฟล์อุปกรณ์เพื่อจัดเก็บร่างส่วนตัวและเตรียมไฟล์สำหรับผู้ตรวจ</p>'+cmd('profile','ไปที่โปรไฟล์')+'</section>';
    root.querySelector('[data-cmd]').onclick=()=>ctx.navigate('profile');return;
  }
  const state=loadWorkspace(),host=document.createElement('div');
  host.className='ma-author';root.replaceChildren(host);
  let catalog=null,catalogNotice='กำลังอ่านคลังต้นทาง',note='',bad=false,retireId='',attested=false;
  const openSections=new Set();
  const current=()=>state.items.find(x=>x.uid===state.selected);
  const selected=()=>current()?.c;
  const remember=()=>{const ok=saveWorkspace(state);if(!ok){note='เบราว์เซอร์เก็บร่างไม่ได้ กรุณาดาวน์โหลดสำเนาร่าง';bad=true;}};
  function setNote(text,error=false){note=text;bad=error;const box=host.querySelector('[data-note]');if(box){box.hidden=!note;box.textContent=note;box.classList.toggle('ma-error',bad);}}
  function selectDraft(entry){state.selected=entry?.uid||null;attested=false;openSections.clear();remember();}
  function addDraft(c){const e=wrap(c);state.items.unshift(e);selectDraft(e);}
  function setVersion(c){
    const max=Math.max(0,c.version,...state.items.filter(x=>x.c.id===c.id).map(x=>Number(x.c.version)||0),
      ...(catalog?.cases||[]).filter(x=>x.id===c.id).map(x=>x.version));
    if(max>=99999)throw Error('ถึงเลขรุ่นสูงสุด');
    c.version=max+1;c.status='draft';c.reviewer='';return c;
  }
  function validate(){
    const c=copy(selected());if(!c)throw Error('เลือกต้นฉบับก่อน');
    c.status='draft';checkCase(c);return c;
  }
  function redraw(){
    const e=current(),c=e?.c;
    const active=state.items.filter(x=>!x.archived),archive=state.items.filter(x=>x.archived);
    const chooser=active.length?'<label>ร่างที่กำลังแก้ไข<select data-select>'+opt('',state.selected,'เลือกต้นฉบับ')+
      active.map(x=>opt(x.uid,state.selected,(x.c.title||'ใบงานยังไม่ตั้งชื่อ')+' · v'+x.c.version)).join('')+'</select></label>':'';
    const importButton='<label class="ma-btn ma-file">นำเข้าร่าง JSON<input type="file" data-import accept=".json,application/json"></label>';
    const saved=archive.length?section('ร่างที่จัดเก็บ ('+archive.length+')',archive.map(x=>'<div class="ma-saved"><span>'+E(x.c.title||x.c.id||'ร่าง')+' · v'+E(x.c.version)+'</span>'+cmd('restore','นำกลับมาแก้ไข','data-uid="'+E(x.uid)+'"')+'</div>').join('')):'';
    let body='';
    if(c&&!e.archived){
      const answers=c.answers.map((_,i)=>'<div class="ma-set"><h3>ชุดคำตอบ '+(i+1)+'</h3>'+rowsEditor(c,'answer',i)+(c.answers.length>1?cmd('remove-answer','ลบชุดคำตอบนี้','data-at="'+i+'"'):'')+'</div>').join('');
      body='<article class="ma-card"><div class="ma-head"><h2>รายละเอียดใบงาน</h2>'+cmd('version','สร้างร่างรุ่นถัดไป')+'</div>'+
        '<div class="ma-grid">'+input('ชื่อใบงาน','title',c.title)+input('กลุ่ม','group',c.group)+input('รหัสแม่แบบ','id',c.id,{limit:48})+input('รุ่น','version',c.version,{type:'number',min:1})+'</div>'+
        input('ข้อมูลผู้รับบริการสมมติ','profile',c.profile,{long:true,limit:1200})+'</article>'+
        section('ตัวเลือกในใบงาน', '<p>กรอกหนึ่งตัวเลือกต่อบรรทัด แล้วคลิกนอกช่องเพื่ออัปเดตรายการ</p><div class="ma-grid">'+choiceFields.map(f=>input(names[f],'choices.'+f,c.choices[f].join('\n'),{long:true,limit:5000})).join('')+'</div>')+
        section('ใบงานต้นฉบับ',rowsEditor(c,'order'))+
        section('รายการตั้งต้นของผู้เรียน',cmd('copy-seed','คัดลอกจากใบงานต้นฉบับ')+rowsEditor(c,'seed'))+
        section('ชุดคำตอบที่ยอมรับ',answers+'<div class="ma-actions">'+cmd('add-answer','เพิ่มชุดคำตอบจากต้นฉบับ',c.answers.length>=12?'disabled':'')+
            cmd('copy-answer','ใช้ต้นฉบับเป็นชุดคำตอบแรก')+'</div>')+
        section('น้ำหนักคะแนนและเหตุผล',fields.map(f=>'<div class="ma-rubric">'+input('น้ำหนัก · '+names[f],'weights.'+f,c.weights[f],{type:'number',min:1})+
          input('เหตุผลสำหรับผู้เรียน','rationale.'+f,c.rationale?.[f]||'',{limit:600})+'</div>').join(''))+
        section('ข้อผิดพลาดร้ายแรงและเงื่อนไข',ruleEditor(c))+
        section('ผู้ตรวจและรางวัล','<div class="ma-grid">'+input('ชื่อผู้ตรวจเนื้อหา','reviewer',c.reviewer||'')+
          input('XP ครั้งแรก','xp',c.xp,{type:'number',min:0})+input('RP ครั้งแรก','rp',c.rp,{type:'number',min:0})+'</div>')+
        '<div class="ma-card"><div class="ma-actions">'+cmd('check','ตรวจความครบถ้วน')+cmd('preview','ลองทำร่างนี้')+cmd('draft-file','ดาวน์โหลดร่าง')+cmd('archive','จัดเก็บร่าง')+'</div>'+
        '<h3>เตรียมไฟล์เสนอเผยแพร่</h3><p>ต้องมีผู้ตรวจเนื้อหาบันทึกชื่อก่อนส่งไฟล์ให้ผู้ดูแลคลังบน GitHub</p><label class="ma-check"><input type="checkbox" data-attest '+(attested?'checked':'')+'>ผู้ตรวจที่ระบุได้ตรวจและอนุมัติเนื้อหาในรุ่นนี้แล้ว</label>'+
        cmd('review-file','ดาวน์โหลดคลังสำหรับเสนอเผยแพร่',!catalog||!attested?'disabled':'')+'</div>';
    }
    const published=catalog?.cases||[];
    const official=published.length?section('รุ่นในคลังต้นทาง',published.map(x=>{
      const id=key(x),archived=catalog.archived?.includes(id);
      return '<div class="ma-saved"><span>'+E(x.title)+' · '+E(id)+(archived?' · พักเผยแพร่':'')+'</span>'+
        cmd('fork','ทำร่างรุ่นใหม่','data-uid="'+E(id)+'"')+(archived?'':cmd('retire','เตรียมพักเผยแพร่','data-uid="'+E(id)+'"'))+'</div>';
    }).join('')+(retireId?'<p>รวมรายการพักเผยแพร่ '+E(retireId)+' ในไฟล์สำหรับผู้ดูแลคลัง</p>'+cmd('retire-file','ดาวน์โหลดไฟล์เสนอพักเผยแพร่'):'\n')):'';
    host.innerHTML='<header><h1>โต๊ะผู้จัดทำใบงาน</h1><p>ออกแบบใบงาน ทดลองเฉลย และเตรียมไฟล์ให้ผู้ดูแลคลังบน GitHub</p></header>'+
      '<p data-note role="status" class="ma-notice '+(bad?'ma-error':'')+'" '+(note?'':'hidden')+'>'+E(note)+'</p>'+
      '<section class="ma-card"><div class="ma-head"><h2>ต้นฉบับในเครื่อง</h2>'+cmd('library','กลับไปคลังใบงาน')+'</div>'+
      chooser+'<div class="ma-actions">'+cmd('new','สร้างร่างเปล่า')+cmd('sample','ใช้ตัวอย่างกล่องฝึก')+importButton+'</div><small>'+E(catalogNotice)+'</small></section>'+body+saved+official;
    for(const d of host.querySelectorAll('details')) d.open=openSections.has(d.querySelector('summary').textContent);
  }
  function stashOpen(){for(const d of host.querySelectorAll('details')){const k=d.querySelector('summary').textContent;if(d.open)openSections.add(k);else openSections.delete(k);}}
  function editInput(el){
    const c=selected();if(!c)return;
    if(el.dataset.field){
      const [a,b]=el.dataset.field.split('.');
      if(a==='choices')c.choices[b]=unique(el.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean));
      else if(a==='weights')c.weights[b]=Number(el.value);
      else if(a==='rationale'){c.rationale||={};if(el.value.trim())c.rationale[b]=el.value;else delete c.rationale[b];}
      else c[a]=el.type==='number'?Number(el.value):el.value;
    } else if(el.dataset.row!==undefined){
      const box=el.closest('[data-source]');
      const row=getRows(c,box.dataset.source,Number(box.dataset.set))[Number(el.dataset.row)];
      row[el.dataset.key]=el.dataset.key==='qty'?Number(el.value):el.value;
    } else if(el.dataset.rule!==undefined){
      const rule=c.critical[Number(el.dataset.rule)],k=el.dataset.rkey;
      rule[k]=(k==='points'||(k==='value'&&rule.field==='qty'&&rule.when!=='missing-item'))?Number(el.value):el.value;
      if(k==='when'&&rule.when==='missing-item')rule.field='item';
      if(k==='field'||k==='when')rule.value=rule.field==='qty'?1:(c.choices[rule.field]?.[0]||'');
      if(k==='effect'){if(rule.effect==='deduct')rule.points=rule.points||1;else delete rule.points;}
    }else return;
    attested=false;
    const gate=host.querySelector('[data-attest]');if(gate)gate.checked=false;
    const release=host.querySelector('[data-cmd="review-file"]');if(release)release.disabled=true;
    current().at=Date.now();remember();
  }
  host.addEventListener('input',event=>editInput(event.target));
  host.addEventListener('change',async event=>{
    const el=event.target;
    try{
      if(el.matches('[data-attest]')){attested=el.checked;host.querySelector('[data-cmd="review-file"]').disabled=!attested||!catalog;return;}
      if(el.matches('[data-select]')){selectDraft(state.items.find(x=>x.uid===el.value));redraw();return;}
      if(el.matches('[data-import]')){
        const file=el.files[0];if(!file)return;if(file.size>MAX_IMPORT)throw Error('ไฟล์ต้องมีขนาดไม่เกิน 1 MB');
        const source=JSON.parse(await file.text());
        if(!host.isConnected)return;
        const scratch=source?.format==='mcs-private-draft-v1';
        const cases=scratch?[editableCopy(source.draft)]:source?.schema===1?readCatalog(source).cases:[source];
        if(!cases.length)throw Error('ไฟล์ไม่มีต้นฉบับให้แก้ไข');
        const drafts=cases.map(x=>{const c=copy(x);if(!scratch)checkCase(c);c.status='draft';return c;});
        drafts.reverse().forEach(addDraft);
        setNote('นำเข้าต้นฉบับแล้ว');redraw();return;
      }
      if(el.dataset.field?.startsWith('choices.')){
        const c=selected(),field=el.dataset.field.split('.')[1];
        for(const select of host.querySelectorAll('select[data-key="'+field+'"]')){
          const v=select.value;
          select.innerHTML=opt('',v,'เลือก')+unique([...(v?[v]:[]),...c.choices[field]]).map(x=>opt(x,v)).join('');
        }
        for(const select of host.querySelectorAll('select[data-rkey="value"]')){
          const r=c.critical[Number(select.dataset.rule)];
          if((r.when==='missing-item'?'item':r.field)!==field)continue;
          select.innerHTML=unique([...(r.value?[r.value]:[]),...c.choices[field]]).map(x=>opt(x,r.value)).join('');
        }
      }else if(el.dataset.rule!==undefined&&['when','field','effect'].includes(el.dataset.rkey)){stashOpen();redraw();}
    }catch(err){setNote(err.message,true);}
  });
  host.addEventListener('click',event=>{
    const b=event.target.closest('[data-cmd]');if(!b||b.disabled)return;
    const op=b.dataset.cmd,c=selected(),e=current();stashOpen();
    try{
      if(op==='library'){ctx.navigate('library');return;}
      if(op==='new'||op==='sample'){addDraft(op==='sample'?sampleDraft():blank());setNote('สร้างต้นฉบับแล้ว');}
      else if(op==='restore'){const entry=state.items.find(x=>x.uid===b.dataset.uid);entry.archived=false;selectDraft(entry);setNote('นำร่างกลับมาแล้ว');}
      else if(op==='fork'){addDraft(setVersion(copy(catalog.cases.find(x=>key(x)===b.dataset.uid))));setNote('สร้างร่างรุ่นใหม่แล้ว');}
      else if(op==='retire'){retireId=b.dataset.uid;setNote('ตรวจรายการพักเผยแพร่ก่อนดาวน์โหลด');}
      else if(op==='retire-file'){fileDownload('clinical.json',retireCatalog(catalog,retireId));setNote('เตรียมไฟล์เสนอพักเผยแพร่แล้ว');}
      else if(op==='archive'){e.archived=true;selectDraft(state.items.find(x=>!x.archived));setNote('จัดเก็บร่างแล้ว สามารถนำกลับมาแก้ไขได้');}
      else if(op==='version'){addDraft(setVersion(copy(c)));setNote('สร้างร่างรุ่นใหม่แล้ว');}
      else if(op==='check'){const model=validate(),result=markCase(model,model.seed);setNote('ตรวจรูปแบบผ่าน · ผลจากรายการตั้งต้น '+result.score+'%');}
      else if(op==='preview'){const model=validate();localStorage.setItem(PREVIEW,JSON.stringify(model));try{sessionStorage.setItem('mcs-author-preview-open','1');}catch{}ctx.navigate('library');return;}
      else if(op==='draft-file'){
        let value;try{value=validate();}catch{value={format:'mcs-private-draft-v1',draft:editableCopy(c)};}
        fileDownload((/^[a-z0-9._-]+$/i.test(c.id)?c.id:'worksheet')+'-v'+c.version+'-draft.json',value);setNote('ดาวน์โหลดสำเนาร่างแล้ว');
      }
      else if(op==='review-file'){if(!attested||!catalog)throw Error('กรุณาตรวจการอนุมัติเนื้อหาก่อน');fileDownload('clinical.json',reviewedCatalog(catalog,validate(),c.reviewer));setNote('เตรียมไฟล์แล้ว ส่งให้ผู้ดูแลตรวจและนำเข้า repository');}
      else {
        if(op==='copy-seed')c.seed=copy(c.order);
        else if(op==='copy-answer')c.answers[0]=copy(c.order);
        else if(op==='add-answer'&&c.answers.length<12)c.answers.push(copy(c.order));
        else if(op==='remove-answer'&&c.answers.length>1)c.answers.splice(Number(b.dataset.at),1);
        else if(op==='add-rule'&&c.critical.length<20)c.critical.push({when:'equals',field:'item',value:c.choices.item[0]||'',effect:'warn',reason:''});
        else if(op==='remove-rule')c.critical.splice(Number(b.dataset.at),1);
        else {
          const box=b.closest('[data-source]');if(!box)return;
          const rows=getRows(c,box.dataset.source,Number(box.dataset.set));
          if(op==='add-row'&&rows.length<8)rows.push(Object.fromEntries(fields.map(k=>[k,k==='qty'?1:c.choices[k]?.[0]||''])));
          if(op==='remove-row')rows.splice(Number(b.dataset.at),1);
        }
        e.at=Date.now();attested=false;remember();setNote('');
      }
      redraw();
    }catch(err){setNote(err.message||'ตรวจข้อมูลแล้วลองอีกครั้ง',true);}
  });
  redraw();
  try{
    const res=await fetch(new URL('./data/clinical.json',import.meta.url),{cache:'no-cache'});if(!res.ok)throw Error();
    catalog=readCatalog(await res.json());catalogNotice='คลังต้นทางมี '+catalog.cases.length+' รุ่น';
  }catch{catalogNotice='อ่านคลังต้นทางไม่ได้ เก็บร่างในเครื่องได้ และต้องเชื่อมต่อก่อนเตรียมไฟล์คลัง';}
  // Do not interrupt a form that the writer already started editing while the catalogue loaded.
  if(host.isConnected&&!host.contains(document.activeElement)){stashOpen();redraw();}
  else if(host.isConnected){const label=host.querySelector('.ma-card small');if(label)label.textContent=catalogNotice;}
}
