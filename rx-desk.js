import {getMode} from './session.js';
import {medicineById} from './formulary-data.js';
import {drawDeskVignette} from './world-actors.js';
import {RX_ORDERS,FIELDS,orderFields,checkMarks} from './rx-orders.js';

export const RX_DESK_KEY='mcs-rx-desk-v1';
const blank=()=>({current:RX_ORDERS[0].id,orders:{}});
let deviceCache=blank(),guest=blank(),memoryOnly=false;
export const clearGuestRxDesk=()=>{guest=blank();};
const byId=id=>RX_ORDERS.find(order=>order.id===id);
const esc=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));

export function readDeskProgress(raw){
  const state=blank();
  if(!raw||typeof raw!=='object')return state;
  if(byId(raw.current))state.current=raw.current;
  for(const order of RX_ORDERS){
    const entry=raw.orders?.[order.id];if(!entry||!Array.isArray(entry.marks))continue;
    const allowed=orderFields(order);
    const marks=[...new Set(entry.marks.filter(key=>allowed.includes(key)))];
    state.orders[order.id]={marks,reviewed:entry.reviewed===true&&checkMarks(order,marks).ok};
  }
  return state;
}
function load(){
  if(getMode()==='guest')return readDeskProgress(guest);
  if(memoryOnly)return readDeskProgress(deviceCache);
  try{return readDeskProgress(JSON.parse(localStorage.getItem(RX_DESK_KEY)));}catch{return readDeskProgress(deviceCache);}
}
function persist(update){
  const all=load();update(all);
  if(getMode()==='guest')guest=all;
  else{
    deviceCache=all;
    try{localStorage.setItem(RX_DESK_KEY,JSON.stringify(all));memoryOnly=false;}catch{memoryOnly=true;}
  }
  return all;
}
function fieldLabel(key){
  if(FIELDS[key])return FIELDS[key];
  const [i,field]=key.split('-');return 'รายการ '+(Number(i)+1)+' · '+FIELDS[field];
}
function markField(key,value,format=''){
  return `<button type="button" data-field="${key}" class="rxd-field ${format}" aria-label="${esc(fieldLabel(key))} · ${esc(value||'เว้นว่าง')}" aria-pressed="false"><span>${value?esc(value):'<span class="rxd-blank">เว้นว่าง</span>'}</span><i aria-hidden="true">⚑</i></button>`;
}
function medicineRows(order){
  return order.lines.map((line,i)=>{
    const med=medicineById(line.drug);
    return `<li class="rxd-med"><div class="rxd-med-no" aria-hidden="true">${String(i+1).padStart(2,'0')}</div><div class="rxd-med-main">
      <div class="rxd-med-title">${markField(i+'-name',line.name||med.name,'rxd-med-name')}<span class="rxd-strength-label">ความแรง</span>${markField(i+'-strength',line.strength??med.strength,'rxd-strength')}</div>
      <small class="rxd-form">${esc(med.form)}</small>
      <div class="rxd-med-sig"><span>วิธีใช้</span>${markField(i+'-sig',line.sig)}</div>
      <div class="rxd-med-qty"><span>จำนวน</span>${markField(i+'-qty',line.qty)}</div>
    </div></li>`;
  }).join('');
}
function paper(order){
  return `<article class="rx-document" id="rxd-paper" aria-label="ต้นฉบับใบสั่งยาจำลอง ${order.id}">
    <div class="rxd-paper-top"><div class="rxd-hospital"><i aria-hidden="true">✚</i><div><strong>โรงพยาบาล MCS</strong><small>แผนกผู้ป่วยนอก</small></div></div><div class="rxd-serial"><b>${order.id}</b><small>ใบสั่งยาจำลอง</small></div></div>
    <div class="rxd-sheet-title"><h2>ใบสั่งยา</h2><span>${order.date}</span></div>
    <div class="rxd-person"><div><small>ชื่อผู้ป่วย</small><strong>${esc(order.name)}</strong></div><div><small>อายุ</small><strong>${order.age} ปี</strong></div><div><small>เลขประจำตัวผู้ป่วย</small>${markField('hn','SIM-'+(order.orderedHN||order.hn))}</div></div>
    <div class="rxd-lines-head"><b aria-hidden="true">℞</b><span>รายการที่แพทย์สั่ง</span></div><ol class="rxd-lines">${medicineRows(order)}</ol>
    <div class="rxd-signature"><div><small>แพทย์ผู้สั่งยา</small><strong>${esc(order.prescriber)}</strong></div><div><small>ลายเซ็นผู้สั่งยา</small>${markField('signature',order.signed?order.prescriber.replace(/^(พญ\.|นพ\.) /,''):'','rxd-hand')}</div></div>
  </article>`;
}
function record(order){
  return `<section class="rxd-record" id="rxd-record" aria-label="เวชระเบียนสำหรับตรวจเทียบ"><div class="rxd-record-head"><span aria-hidden="true">✚</span><h2>เวชระเบียน</h2></div>
  <strong class="rxd-person-name">${esc(order.name)}</strong><span class="rxd-hn">HN SIM-${order.hn} · อายุ ${order.age} ปี</span>
  <dl><div><dt>มารับบริการด้วย</dt><dd>${esc(order.reason)}</dd></div><div><dt>ประวัติแพ้ยา</dt><dd>${esc(order.allergies)}</dd></div></dl></section>`;
}
function options(progress){
  return RX_ORDERS.map(o=>`<option value="${o.id}" ${o.id===progress.current?'selected':''}>${o.id} · ${esc(o.name)}${progress.orders[o.id]?.reviewed?' ✓':''}</option>`).join('');
}
function references(order){
  return `<details class="rxd-references"><summary>หลักการที่ใช้อ้างอิง</summary>${order.refs.map(r=>`<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${esc(r.name)} ↗</a>`).join('')}</details>`;
}
function medicineLinks(order){
  return [...new Set(order.lines.map(row=>row.drug))].map(id=>`<button type="button" data-review="medicine" data-id="${id}">${esc(medicineById(id).name)} <span aria-hidden="true">↗</span></button>`).join('');
}

export function renderRxDesk(root,{openFormulary,onReview}={}){
  const events=new AbortController();let progress=load(),order=byId(progress.current),feedback='',disposeArt;
  const one=selector=>root.querySelector(selector);
  const draft=()=>progress.orders[order.id]||{marks:[],reviewed:false};
  const update=edit=>{progress=persist(s=>{s.current=order.id;s.orders[order.id]=edit(s.orders[order.id]||{marks:[],reviewed:false});});};
  function paint(){
    disposeArt?.();
    root.innerHTML=`<section class="rxd-desk" aria-label="โต๊ะตรวจใบสั่งยา"><div class="rxd-worktop">
      <header class="rxd-deskhead"><div><h1>โต๊ะตรวจใบสั่งยา</h1><p>เทียบใบสั่งกับเวชระเบียน แตะช่องที่ต้องให้แพทย์ทบทวน</p></div>
      <label class="rxd-switch"><span>เลือกใบสั่งยา</span><select data-review="orders">${options(progress)}</select></label></header>
      <nav class="rxd-jumps" aria-label="ทางลัดในโต๊ะตรวจใบสั่งยา"><button type="button" data-jump aria-controls="rxd-paper">ใบสั่งยา</button><button type="button" data-jump aria-controls="rxd-record">เวชระเบียน</button><button type="button" data-jump aria-controls="rxd-decision">บันทึกผล</button></nav>
      <div class="rxd-layout"><div class="rxd-clipboard"><div class="rxd-clip" aria-hidden="true"></div>${paper(order)}</div>
      <aside class="rxd-rail">${record(order)}<section class="rxd-approval" id="rxd-decision"><div class="rxd-approval-head"><div><h2>บันทึกการตรวจ</h2><p data-rxd-count></p></div><canvas class="rxd-illustration" width="250" height="145" aria-hidden="true"></canvas></div>
      <div class="rxd-verdict" data-rxd-verdict></div></section>
      <section class="rxd-lookup"><h2>เปิดรายการในคลังยา</h2><div>${medicineLinks(order)}</div></section></aside></div></div></section>`;
    disposeArt=drawDeskVignette(one('.rxd-illustration'));
    sync();
  }
  function sync(){
    const {marks,reviewed}=draft();
    for(const btn of root.querySelectorAll('[data-field]')){
      const selected=marks.includes(btn.dataset.field);
      btn.setAttribute('aria-pressed',String(selected));
      btn.disabled=reviewed;
      btn.classList.toggle('marked',selected);
    }
    const count=Object.values(progress.orders).filter(item=>item.reviewed).length;
    one('[data-rxd-count]').textContent='ตรวจแล้ว '+count+' จาก '+RX_ORDERS.length+' ใบ';
    const verdict=one('[data-rxd-verdict]');
    if(reviewed){
      const returned=order.findings.length>0;
      verdict.innerHTML=`<div data-reviewed class="rxd-stamp ${returned?'returned':'cleared'}"><span aria-hidden="true">${returned?'↩':'✓'}</span> ${returned?'ส่งกลับผู้สั่งยา':'ตรวจเอกสารผ่าน'}</div>
        ${returned?`<ul class="rxd-reasons">${order.findings.map(f=>'<li>'+esc(f.why)+'</li>').join('')}</ul>`:`<p class="rxd-clear-text">${esc(order.why)}</p>`}
        ${references(order)}<div class="rxd-done-actions"><button type="button" class="rxd-primary" data-review="next">${count===RX_ORDERS.length?'เปิดใบถัดไป':'ตรวจใบถัดไป'} <span aria-hidden="true">→</span></button><button type="button" class="rxd-repeat" data-review="repeat">ตรวจใบนี้ซ้ำ</button></div>`;
    }else{
      verdict.innerHTML=`<div class="rxd-mark-list">${marks.length?`<ul>${marks.map(k=>`<li><button data-remove="${k}" type="button" aria-label="ลบเครื่องหมาย ${esc(fieldLabel(k))}"><span>⚑</span> ${esc(fieldLabel(k))} <b aria-hidden="true">×</b></button></li>`).join('')}</ul>`:'<p>ยังไม่มีจุดที่ทำเครื่องหมาย</p>'}</div>
      <div class="rxd-feedback" role="status" tabindex="-1" ${feedback?'':'hidden'}>${esc(feedback)}</div>
      <button type="button" data-review="sign" class="rxd-primary ${marks.length?'rxd-return':''}">${marks.length?'ส่งกลับให้แพทย์ทบทวน':'ยืนยันว่าตรวจเอกสารผ่าน'} <span aria-hidden="true">${marks.length?'↩':'✓'}</span></button>`;
    }
    // Update option status without replacing a focused select.
    const opt=one('select[data-review=orders]').selectedOptions[0];
    if(opt)opt.textContent=order.id+' · '+order.name+(reviewed?' ✓':'');
  }
  function select(id){
    if(!byId(id))return;
    order=byId(id);progress=persist(s=>{s.current=id;});feedback='';paint();
    const heading=one('.rxd-sheet-title h2');heading.tabIndex=-1;heading.focus();
  }
  function toggle(key){
    if(draft().reviewed||!orderFields(order).includes(key))return;
    update(current=>current.reviewed?current:{reviewed:false,marks:current.marks.includes(key)?current.marks.filter(k=>k!==key):[...current.marks,key]});
    feedback='';sync();
  }
  function sign(){
    const {marks,reviewed}=draft();if(reviewed)return;
    const result=checkMarks(order,marks);
    if(!result.ok){
      if(result.extra.length)feedback='ลองทบทวนเครื่องหมายที่ '+result.extra.map(fieldLabel).join(' และ ')+(result.missed.length?' แล้วตรวจช่องอื่นที่ยังตกหล่น':' เพราะช่องนี้สอดคล้องกับข้อมูลในเอกสาร');
      else feedback=(marks.length?'ยังมีอีกจุดที่ต้องทบทวน · ':'มีข้อมูลที่ต้องทบทวนก่อนยืนยัน · ')+order.tip;
      sync();one('.rxd-feedback').focus();return;
    }
    update(current=>({...current,reviewed:checkMarks(order,current.marks).ok}));
    feedback='';sync();
    if(!draft().reviewed)return;
    const stamp=one('[data-reviewed]');stamp.tabIndex=-1;stamp.focus();
    onReview?.({orderId:order.id,disposition:order.findings.length?'returned':'verified'});
  }
  root.addEventListener('click',e=>{
    const button=e.target.closest?.('button');if(!button||!root.contains(button))return;
    if(button.hasAttribute('data-jump')){
      const section=one('#'+button.getAttribute('aria-controls'));
      const heading=section.querySelector('h2');
      heading.tabIndex=-1;heading.focus({preventScroll:true});section.scrollIntoView({block:'start'});return;
    }
    if(button.dataset.field){toggle(button.dataset.field);return;}
    if(button.dataset.remove){
      const key=button.dataset.remove;toggle(key);one('[data-field="'+key+'"]').focus();return;
    }
    switch(button.dataset.review){
      case 'sign':sign();break;
      case 'repeat':update(()=>({marks:[],reviewed:false}));feedback='';sync();one('[data-field=hn]').focus();break;
      case 'next':{
        const i=RX_ORDERS.indexOf(order);
        const sequence=RX_ORDERS.slice(i+1).concat(RX_ORDERS.slice(0,i+1));
        select((sequence.find(item=>!progress.orders[item.id]?.reviewed)||sequence[0]).id);break;
      }
      case 'medicine': if(openFormulary)openFormulary(button.dataset.id);else location.hash='warehouse/'+button.dataset.id;break;
    }
  },{signal:events.signal});
  root.addEventListener('change',e=>{if(e.target.matches('[data-review=orders]'))select(e.target.value);},{signal:events.signal});
  paint();
  return ()=>{events.abort();disposeArt?.();};
}
