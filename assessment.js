import { checkCase, checkRows, markCase, fields, names } from './clinical-rules.js';

const types={work:'mcs-assessment-work-v1',master:'mcs-assessment-master-v1',response:'mcs-assessment-response-v1',result:'mcs-assessment-result-v1'};
const FIELDS=fields.filter(f=>f!=='qty');
const copy=v=>JSON.parse(JSON.stringify(v));
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
const str=(s,max)=>typeof s==='string'&&s.length>0&&s.trim().length>0&&s.length<=max;
const serial=s=>typeof s==='string'&&/^[a-zA-Z0-9._-]{1,80}$/.test(s);
const digest=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const stamp=()=>new Date().toISOString();
const key=()=>globalThis.crypto.randomUUID();
const rowsOf=rows=>rows.map(r=>Object.fromEntries(fields.map(f=>[f,r[f]])));
const cleanChoices=c=>Object.fromEntries(FIELDS.map(k=>[k,[...c[k]]]));
function plain(v){return v!==null&&!Array.isArray(v)&&typeof v==='object';}
function keys(o,list){return plain(o)&&Object.keys(o).length===list.length&&list.every(k=>Object.hasOwn(o,k));}
function sorted(v){
  if(Array.isArray(v)) return v.map(sorted);
  if(plain(v))return Object.fromEntries(Object.keys(v).sort().map(k=>[k,sorted(v[k])]));
  return v;
}
async function sha(value){
  need(globalThis.crypto?.subtle,'เบราว์เซอร์นี้ต้องเปิดเว็บผ่าน HTTPS หรือ localhost จึงจะตรวจเอกสารได้');
  const buf=new TextEncoder().encode(JSON.stringify(sorted(value)));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buf)),v=>v.toString(16).padStart(2,'0')).join('');
}
function publicPart(c,assignment){
  return {assignment,id:c.id,version:c.version,title:c.title,group:c.group,profile:c.profile,
    choices:cleanChoices(c.choices),order:rowsOf(c.order),seed:rowsOf(c.seed)};
}
function cleanRows(c,rows){
  need(Array.isArray(rows)&&rows.every(r=>keys(r,fields)),'แถวคำตอบต้องมีเฉพาะห้าช่องของใบงาน');
  checkRows(c,rows);return rowsOf(rows);
}
function validatePublic(p){
  need(keys(p,['assignment','id','version','title','group','profile','choices','order','seed'])&&serial(p.assignment)&&
    typeof p.id==='string'&&/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(p.id)&&Number.isInteger(p.version)&&p.version>0&&p.version<=99999&&
    str(p.title,180)&&str(p.group,180)&&str(p.profile,1200),'ข้อมูลใบงานผู้เรียนไม่ถูกต้อง');
  need(keys(p.choices,FIELDS),'ชุดตัวเลือกไม่ถูกต้อง');
  for(const k of FIELDS){
    const l=p.choices[k];
    need(Array.isArray(l)&&l.length>0&&l.length<=50&&new Set(l).size===l.length&&l.every(x=>str(x,100)),'ตัวเลือกในใบงานไม่ถูกต้อง');
  }
  cleanRows(p,p.order);cleanRows(p,p.seed);
}
export async function makeAssessment(reviewed,assignment=key()){
  const c=copy(reviewed);checkCase(c,true);need(serial(assignment),'รหัสชุดประเมินไม่ถูกต้อง');
  const worksheet=publicPart(c,assignment);validatePublic(worksheet);
  const hash=await sha(worksheet);
  const work={format:types.work,sha256:hash,worksheet};
  const master={format:types.master,assignment,sha256:hash,caseSha256:await sha(c),case:c};
  return {work,master};
}
export async function openWork(work){
  need(keys(work,['format','sha256','worksheet'])&&work.format===types.work&&digest(work.sha256),'เลือกไฟล์โจทย์สำหรับผู้เรียน');
  validatePublic(work.worksheet);
  need(await sha(work.worksheet)===work.sha256,'ไฟล์โจทย์เปลี่ยนจากข้อมูลที่ระบุในเอกสาร');
  return copy(work);
}
async function openMaster(master){
  need(keys(master,['format','assignment','sha256','caseSha256','case'])&&master.format===types.master&&serial(master.assignment)&&
    digest(master.sha256)&&digest(master.caseSha256),'เลือกไฟล์แม่ฉบับส่วนตัวของผู้สอน');
  checkCase(master.case,true);
  need(await sha(master.case)===master.caseSha256,'แม่ฉบับหรือเกณฑ์ตรวจถูกเปลี่ยนหลังออกชุดประเมิน');
  const publicHash=await sha(publicPart(master.case,master.assignment));
  need(publicHash===master.sha256,'แม่ฉบับไม่ตรงกับข้อมูลโจทย์');
  return copy(master);
}
function validResponse(r){
  need(keys(r,['format','assignment','sha256','id','version','submission','reference','confirmedAt','rows'])&&r.format===types.response&&
    serial(r.assignment)&&serial(r.id)&&serial(r.submission)&&Number.isInteger(r.version)&&r.version>0&&digest(r.sha256)&&
    typeof r.reference==='string'&&r.reference.length<=60&&typeof r.confirmedAt==='string'&&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(r.confirmedAt)&&Number.isFinite(Date.parse(r.confirmedAt))&&
    Array.isArray(r.rows)&&r.rows.length<=8,'เลือกไฟล์คำตอบที่ผู้เรียนยืนยันส่งแล้ว');
  return r;
}
export async function sealResponse(work,rows,reference=''){
  const validated=await openWork(work),p=validated.worksheet;
  const response={format:types.response,assignment:p.assignment,sha256:validated.sha256,id:p.id,version:p.version,
    submission:key(),reference:reference.trim(),confirmedAt:stamp(),rows:cleanRows(p,rows)};
  return validResponse(response);
}
export async function scoreResponse(master,response){
  const m=await openMaster(master),r=validResponse(response);
  need(r.assignment===m.assignment&&r.sha256===m.sha256&&r.id===m.case.id&&r.version===m.case.version,'คำตอบนี้มาจากโจทย์คนละชุดหรือคนละรุ่น');
  const submitted=cleanRows(m.case,r.rows),result=markCase(m.case,submitted);
  return {format:types.result,assignment:m.assignment,sha256:m.sha256,id:m.case.id,version:m.case.version,title:m.case.title,
    reviewer:m.case.reviewer,submission:r.submission,reference:r.reference,confirmedAt:r.confirmedAt,gradedAt:stamp(),...result};
}
export function plainReport(r){
  const meta=['ผลประเมิน MCS',r.title,'รหัสแม่แบบ '+r.id+' รุ่น '+r.version,'รหัสชุด '+r.assignment,'รหัสคำตอบ '+r.submission,
    'รหัสผู้ส่ง '+(r.reference||'—'),'ผู้ตรวจเนื้อหา '+r.reviewer,'เวลายืนยัน (UTC) '+r.confirmedAt,
    'เวลาตรวจ (UTC) '+r.gradedAt,'คะแนน '+r.score+'% · '+(r.passed?'ผ่าน':'ยังไม่ผ่าน'),'','ผลรายช่อง'];
  for(const d of r.details)meta.push('แถว '+d.line+' · '+d.field+' · '+(d.match?'ตรง':'ต่าง')+
    ' · คำตอบ '+d.actual+' · เฉลย '+d.expected+(d.reason?' · '+d.reason:''));
  for(const f of r.flags)meta.push('กฎ '+({fail:'ไม่ผ่านทันที',warn:'เตือน',deduct:'หัก '+f.points+' คะแนน'}[f.effect])+' · '+f.reason);
  return meta.join('\n')+'\n';
}

function download(name,data,asText=false){
  const url=URL.createObjectURL(new Blob([asText?data:JSON.stringify(data,null,2)+'\n'],{type:asText?'text/plain;charset=utf-8':'application/json;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function read(file){
  need(file&&file.size>0&&file.size<=2*1024*1024,'เลือกไฟล์ JSON ขนาดไม่เกิน 2 MB');
  try{return JSON.parse(await file.text());}catch{throw Error('อ่านไฟล์ JSON ไม่สำเร็จ');}
}
const button=(action,label,extra='')=>'<button type="button" class="ax-btn" data-action="'+action+'" '+extra+'>'+e(label)+'</button>';
const upload=(id,label)=>'<label class="ax-file">'+e(label)+'<input type="file" accept=".json,application/json" data-file="'+id+'"></label>';
const pick=(items,chosen)=>items.map(v=>'<option value="'+e(v)+'"'+(v===chosen?' selected':'')+'>'+e(v)+'</option>').join('');
const lineText=r=>fields.map(f=>e(r[f])).join(' · ');

export function renderAssessment(root){
  const host=document.createElement('div');host.className='ax-assess';root.replaceChildren(host);
  let role='student',message='',bad=false,revision=0,working=false;
  let available=[],choice=0,prepared=null,grading=null,returned=null,graded=null;
  let work=null,rows=[],reference='',stage='edit',sealed=null;
  function clear(){
    revision++;working=false;available=[];choice=0;prepared=null;grading=null;returned=null;graded=null;
    work=null;rows=[];reference='';stage='edit';sealed=null;message='';bad=false;
  }
  function note(t,error=false){message=t;bad=error;const n=host.querySelector('[data-note]');if(n){n.textContent=t;n.hidden=!t;n.classList.toggle('ax-error',bad);}}
  function student(){
    if(!work)return '<section class="ax-card"><h2>เปิดโจทย์จากผู้สอน</h2><p>เลือกไฟล์โจทย์ผู้เรียน (.json) ที่ได้รับ</p>'+upload('work','เลือกไฟล์โจทย์')+'</section>';
    const p=work.worksheet;
    if(sealed)return '<section class="ax-card"><h2>ยืนยันคำตอบแล้ว</h2><p>'+e(p.title)+' · รหัสคำตอบ '+e(sealed.submission)+'</p><div class="ax-actions">'+
      button('response','ดาวน์โหลดไฟล์คำตอบ')+button('clear','จบรอบและล้างเอกสาร')+'</div><p>ส่งไฟล์คำตอบให้ผู้สอนตามช่องทางของชั้นเรียน</p></section>';
    const isEdit=stage==='edit';
    return '<section class="ax-card"><h2>'+e(p.title)+'</h2><p>'+e(p.group)+' · รุ่น '+p.version+'</p><p>'+e(p.profile)+'</p><h3>ใบงานต้นฉบับ</h3><ol>'+
      (p.order.map(r=>'<li>'+lineText(r)+'</li>').join('')||'<li>ไม่มีรายการ</li>')+'</ol></section>'+
      '<section class="ax-card"><h2>'+(isEdit?'รายการของผู้เรียน':'ตรวจทานก่อนยืนยัน')+'</h2>'+
      (isEdit?'<label>รหัสส่งงาน (เว้นว่างได้)<input maxlength="60" data-ref value="'+e(reference)+'"></label>'+
        rows.map((r,i)=>'<fieldset class="ax-row"><legend>รายการ '+(i+1)+'</legend><div class="ax-grid">'+fields.map(f=>
          '<label>'+e(names[f])+(f==='qty'?'<input type="number" min="1" max="999" data-i="'+i+'" data-f="qty" value="'+e(r.qty)+'">':
            '<select data-i="'+i+'" data-f="'+f+'">'+pick(p.choices[f],r[f])+'</select>')+'</label>').join('')+'</div>'+
          button('remove','ลบรายการ','data-n="'+i+'"')+'</fieldset>').join('')+
        '<div class="ax-actions">'+button('add','เพิ่มรายการ',rows.length>=8?'disabled':'')+button('review','ตรวจทานคำตอบ')+'</div>':
        '<p>รหัสส่งงาน '+e(reference||'—')+'</p><ol>'+(rows.map(r=>'<li>'+lineText(r)+'</li>').join('')||'<li>ส่งศูนย์รายการ</li>')+
        '</ol><div class="ax-actions">'+button('back','กลับไปแก้ไข')+button('confirm','ยืนยันคำตอบครั้งสุดท้าย')+'</div>')+'</section>';
  }
  function teacher(){
    const result=graded?'<section class="ax-card ax-result"><h2>ผลประเมิน</h2><strong>'+graded.score+'% · '+(graded.passed?'ผ่าน':'ยังไม่ผ่าน')+'</strong>'+
      '<p>'+e(graded.title)+' · รหัสส่งงาน '+e(graded.reference||'—')+'</p>'+
      (graded.flags.length?'<ul>'+graded.flags.map(f=>'<li>'+e(f.reason)+'</li>').join('')+'</ul>':'')+
      '<details><summary>ผลรายช่อง</summary><ul>'+graded.details.map(d=>'<li><b>'+e(d.field)+'</b> · คำตอบ '+e(d.actual)+' · เฉลย '+e(d.expected)+' · '+e(d.reason)+'</li>').join('')+'</ul></details>'+
      '<div class="ax-actions">'+button('report','ดาวน์โหลดรายงานอ่านได้ (.txt)')+button('result','ดาวน์โหลดข้อมูลผล (.json)')+'</div></section>':'';
    return '<section class="ax-card"><h2>ออกชุดประเมิน</h2><p>นำเข้าใบงานที่ผ่านการตรวจและมีชื่อผู้ตรวจจากเครื่องของคุณ</p>'+upload('source','เลือกใบงานที่ตรวจแล้ว')+
      (available.length?'<label>ใบงาน<select data-case>'+available.map((c,i)=>'<option value="'+i+'"'+(choice===i?' selected':'')+'>'+e(c.title)+' · v'+c.version+'</option>').join('')+'</select></label>':'')+
      (available.length&&!prepared?'<div class="ax-actions">'+button('prepare','สร้างชุดประเมิน')+'</div>':'')+
      (prepared?'<div class="ax-delivery"><p><b>'+e(prepared.work.worksheet.title)+'</b> · รหัสชุด '+e(prepared.work.worksheet.assignment)+'</p>'+
        '<div class="ax-actions">'+button('work-file','โจทย์สำหรับส่งให้ผู้เรียน')+button('master-file','เก็บแม่ฉบับและเฉลยไว้กับผู้สอน')+'</div></div>':'')+'</section>'+
      '<section class="ax-card"><h2>ตรวจคำตอบที่ได้รับ</h2><div class="ax-pair"><div>'+upload('master','เลือกแม่ฉบับผู้สอน')+'<p>'+e(grading?.case.title||'รอแม่ฉบับ')+'</p></div>'+
      '<div>'+upload('returned','เลือกไฟล์คำตอบ')+'<p>'+e(returned?returned.reference||returned.submission:'รอไฟล์คำตอบ')+'</p></div></div>'+
      button('grade','ตรวจและคำนวณผล',grading&&returned?'':'disabled')+'</section>'+result;
  }
  function render(){host.innerHTML='<header><h1>ส่งงานให้ผู้สอนตรวจ</h1><p>แลกไฟล์ผ่านช่องทางของชั้นเรียน การกรอกและตรวจคำตอบทำบนอุปกรณ์นี้</p></header>'+
    '<div class="ax-roles" role="group" aria-label="เลือกบทบาท">'+button('student','ผู้เรียน','aria-pressed="'+(role==='student')+'"')+
    button('teacher','ผู้สอน','aria-pressed="'+(role==='teacher')+'"')+'</div>'+
    '<p class="ax-notice '+(bad?'ax-error':'')+'" data-note role="status" '+(message?'':'hidden')+'>'+e(message)+'</p>'+
    (role==='student'?student():teacher())+
    '<p class="ax-foot">ไฟล์บนหน้านี้อยู่ในหน่วยความจำจนกว่าจะออกจากหน้า เปลี่ยนบทบาท หรือรีเฟรช เก็บไฟล์ที่ต้องการใช้ต่อก่อนออก</p>';
  }
  host.addEventListener('input',ev=>{
    const t=ev.target;
    if(t.hasAttribute('data-ref')) reference=t.value;
    if(t.hasAttribute('data-f')&&stage==='edit'){rows[Number(t.dataset.i)][t.dataset.f]=t.dataset.f==='qty'?(t.value===''?null:Number(t.value)):t.value;}
  });
  host.addEventListener('change',async ev=>{
    const t=ev.target;
    if(t.hasAttribute('data-case')){choice=Number(t.value);prepared=null;render();return;}
    if(!t.dataset.file||!t.files[0])return;
    const kind=t.dataset.file,token=++revision;
    try{
      const value=await read(t.files[0]);
      let next;
      if(kind==='source'){
        const all=value.schema===1?value.cases:[value];need(Array.isArray(all)&&all.length>0&&all.length<=250,'ไฟล์ไม่มีใบงานที่ตรวจแล้ว');
        const archived=new Set(Array.isArray(value.archived)?value.archived:[]);
        next=all.map(c=>copy(checkCase(c,true))).filter(c=>!archived.has(c.id+'@'+c.version));
        need(next.length,'ไฟล์ไม่มีรุ่นที่เปิดใช้งานได้');
      }else if(kind==='work')next=await openWork(value);
      else if(kind==='master')next=await openMaster(value);
      else if(kind==='returned')next=validResponse(value);
      if(token!==revision || !host.isConnected)return;
      if(kind==='source'){available=next;choice=0;prepared=null;}
      if(kind==='work'){work=next;rows=copy(work.worksheet.seed);stage='edit';sealed=null;}
      if(kind==='master'){grading=next;graded=null;}
      if(kind==='returned'){returned=next;graded=null;}
      note('เปิดไฟล์แล้ว');render();
    }catch(err){
      if(token!==revision || !host.isConnected)return;
      if(kind==='source'){available=[];prepared=null;}
      if(kind==='master'){grading=null;graded=null;}
      if(kind==='returned'){returned=null;graded=null;}
      note(err.message,true);render();
    }
  });
  host.addEventListener('click',async ev=>{
    const b=ev.target.closest('[data-action]');if(!b||b.disabled)return;
    const op=b.dataset.action;
    if(op==='teacher'||op==='student'){if(op!==role){clear();role=op;render();}return;}
    if(op==='clear'){clear();render();return;}
    if(working)return;
    const token=revision;working=true;
    try{
      if(op==='prepare'){
        const packet=await makeAssessment(available[choice]);
        if(token!==revision||!host.isConnected)return;prepared=packet;note('ชุดประเมินพร้อมดาวน์โหลด');
      }else if(op==='work-file')download(prepared.work.worksheet.id+'-student.json',prepared.work);
      else if(op==='master-file')download(prepared.work.worksheet.id+'-teacher-private.json',prepared.master);
      else if(op==='add'&&rows.length<8)rows.push(Object.fromEntries(fields.map(f=>[f,f==='qty'?1:work.worksheet.choices[f][0]])));
      else if(op==='remove')rows.splice(Number(b.dataset.n),1);
      else if(op==='review'){cleanRows(work.worksheet,rows);stage='review';note('ตรวจทานทุกช่องก่อนยืนยัน');}
      else if(op==='back'){stage='edit';note('');}
      else if(op==='confirm'&&stage==='review'&&!sealed){
        const response=await sealResponse(work,rows,reference);
        if(token!==revision||!host.isConnected)return;sealed=response;stage='sealed';note('ยืนยันแล้ว ดาวน์โหลดคำตอบเพื่อส่งให้ผู้สอน');
      }else if(op==='response')download(sealed.id+'-response-'+sealed.submission+'.json',sealed);
      else if(op==='grade'){
        const result=await scoreResponse(grading,returned);
        if(token!==revision||!host.isConnected)return;graded=result;note('ตรวจคำตอบกับแม่ฉบับเรียบร้อย');
      }else if(op==='report')download(graded.id+'-result-'+graded.submission+'.txt',plainReport(graded),true);
      else if(op==='result')download(graded.id+'-result-'+graded.submission+'.json',graded);
      render();
    }catch(err){if(token===revision&&host.isConnected)note(err.message,true);}
    finally{working=false;}
  });
  render();
}
