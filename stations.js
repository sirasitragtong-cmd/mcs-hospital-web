import { act, getState, CASES, CATALOG, OPTIONS, LIMITS } from './engine.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, k => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const E = escape;
const titleFor = item => CATALOG.find(row => row.id === item)?.name || item;
const caseFor = id => CASES.find(c => c.id === id);
const qty = value => Number(value ?? 0).toLocaleString('th-TH');
const date = value => new Intl.DateTimeFormat('th-TH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Bangkok'}).format(new Date(value));
const orderFields = [['item','รายการ'],['strength','ความแรงจำลอง'],['units','หน่วยต่อครั้ง'],['sig','คำสั่งบนป้าย'],['qty','จำนวน']];
const status = {pending:'รออนุมัติ', approved:'อนุมัติครบ', partial:'อนุมัติบางส่วน', rejected:'ปฏิเสธ', inspection:'รอตรวจรับ', received:'รับเข้าคลังแล้ว'};
let subscriptions = new WeakMap();

function pill(text, tone='green') {
  return `<span class="ms-pill ms-pill--${tone}">${E(text)}</span>`;
}
function button(action, label, options={}) {
  return `<button type="button" class="ms-button ms-button--${options.style || 'solid'}" data-op="${E(action)}"${options.id == null?'':` data-id="${E(options.id)}"`}${options.disabled?' disabled':''}>${E(label)}</button>`;
}
function select(name, options, value) {
  return `<select name="${name}" required>${options.map(([key,label])=>`<option value="${E(key)}"${key===value?' selected':''}>${E(label)}</option>`).join('')}</select>`;
}
function header(title, description) {
  return `<header class="ms-page-head"><h1>${E(title)}</h1><p>${E(description)}</p></header>`;
}
function alertArea() {
  return '<div class="ms-alert" role="alert" data-message hidden tabindex="-1"></div>';
}
function orderTable(rows) {
  return `<div class="ms-overflow"><table class="ms-table"><thead><tr>${orderFields.map(([,name])=>`<th scope="col">${name}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${orderFields.map(([key])=>`<td>${E(key==='item'?titleFor(row[key]):row[key])}</td>`).join('')}</tr>`).join('') || '<tr><td colspan="5">ไม่มีรายการ</td></tr>'}</tbody></table></div>`;
}
function editor(rows) {
  return `<div class="ms-draft" data-draft>${rows.map((row,i)=>`<fieldset data-row><legend>รายการที่ ${i+1}</legend><div class="ms-fields">
    <label>รายการ${select('item',CATALOG.map(x=>[x.id,x.name]),row.item)}</label>
    ${[['strength','ความแรงจำลอง'],['units','หน่วยต่อครั้ง'],['sig','คำสั่งบนป้าย']].map(([key,name])=>`<label>${name}${select(key,OPTIONS[key].map(x=>[x,x]),row[key])}</label>`).join('')}
    <label>จำนวน<input type="number" min="1" max="999" step="1" inputmode="numeric" name="qty" value="${E(row.qty)}" required></label>
    ${button('remove-line','ลบรายการ',{id:String(i),style:'text'})}</div></fieldset>`).join('') || '<p class="ms-muted">ใบงานนี้ยังไม่มีรายการจ่าย</p>'}
    ${button('add-line','เพิ่มรายการ',{style:'soft',disabled:rows.length>=8})}
  </div>`;
}
function queueView(s) {
  const a=s.active;
  const cover=header('ห้องจ่ายยา','รับคิว อ่านใบงาน และจัดกล่องฝึกตามข้อมูลผู้รับบริการจำลอง');
  if(a) {
    const c=caseFor(a.caseId);
    return cover+`<section class="ms-card"><div class="ms-card-head"><div><span class="ms-meta">คิว ${E(a.number)}</span><h2>${E(c.title)}</h2><p class="ms-muted">${E(c.patient)}</p></div>${pill(a.paused?'พักใบงาน':a.review?'รอยืนยันส่ง':'กำลังจัดรายการ',a.paused?'amber':'green')}</div>
      <h3>ใบงานต้นฉบับ</h3>${orderTable(c.order)}</section>
      <section class="ms-card"><div class="ms-card-head"><div><h2>${a.paused?'ใบงานที่พักไว้':a.review?'ตรวจทานก่อนส่ง':'รายการที่จะจ่าย'}</h2>
      <p class="ms-muted">${a.paused?'ร่างถูกเก็บไว้แล้ว กลับมาทำต่อเมื่อพร้อม':a.review?'ตรวจรายการอีกครั้ง เมื่อยืนยัน ระบบจะตัดสต็อกและบันทึกผล':'เลือกกล่องและกรอกจำนวนให้ตรงกับใบงานต้นฉบับ'}</p></div></div>
      ${a.paused||a.review?orderTable(a.draft):editor(a.draft)}
      ${a.checked&&a.feedback?`<p class="ms-callout" role="status">ผลตรวจเบื้องต้น · ${E(a.feedback)}</p>`:''}
      ${alertArea()}
      <div class="ms-actions">${a.paused?button('resume','ทำใบงานต่อ')+button('go-warehouse','ไปคลังเวชภัณฑ์',{style:'soft'}):a.review?button('confirm','ยืนยันส่งและตัดสต็อก',{id:a.id})+button('edit','กลับไปแก้ไข',{style:'soft'}):button('review','ตรวจทานก่อนส่ง')+button('precheck',a.checked?'ใช้สิทธิ์ตรวจแล้ว':'ตรวจเบื้องต้น (1 ครั้ง)',{style:'soft',disabled:a.checked})+button('pause-stock','พักใบงานและไปคลัง',{style:'text'})}</div></section>`;
  }
  return cover+`<section class="ms-card"><div class="ms-card-head"><div><h2>คิวรอรับบริการ</h2><p class="ms-muted">เริ่มฝึกได้ครั้งละหนึ่งใบงาน</p></div>${pill(`${s.queue.length} คิว`,'neutral')}</div>
  ${s.queue.length?`<ul class="ms-list">${s.queue.map((q,i)=>{const c=caseFor(q.caseId);return `<li><div class="ms-list-main"><span class="ms-queue-number">${E(q.number)}</span><div><h3>${E(c.title)}</h3><p>${E(c.patient)}</p></div></div>${button('start','รับคิวนี้',{id:q.id,style:i===0?'solid':'soft'})}</li>`}).join('')}</ul>`:'<p class="ms-empty">ทำคิวทั้งหมดแล้ว เลือกใบงานด้านล่างเพื่อฝึกซ้ำได้</p>'}
  ${alertArea()}</section><section class="ms-card"><div class="ms-card-head"><div><h2>เพิ่มใบงานเข้าคิว</h2><p class="ms-muted">เลือกสถานการณ์ที่อยากฝึก</p></div></div><form class="ms-form-line" data-form="enqueue"><label>สถานการณ์${select('caseId',[['auto','เลือกตามการตั้งค่าการฝึก'],...CASES.map(c=>[c.id,c.title])],'auto')}</label><button class="ms-button ms-button--soft">เพิ่มเข้าคิว</button></form></section>`;
}

function requestCard(r,s) {
  const done=['received','rejected'].includes(r.status);
  const inspection=r.status==='inspection';
  return `<section class="ms-card"><div class="ms-card-head"><div><h2>ใบเบิกล่าสุด</h2><p class="ms-muted">เลขอ้างอิง ${E(r.id)}</p></div>${pill(status[r.status]||r.status,done?'neutral':r.status==='pending'||r.status==='partial'?'amber':'green')}</div>
    <div class="ms-overflow"><table class="ms-table"><thead><tr><th>รายการ</th><th>ขอเบิก</th><th>อนุมัติ</th></tr></thead><tbody>${r.lines.map(l=>`<tr><td>${E(titleFor(l.item))}</td><td>${qty(l.requested)}</td><td>${r.status==='pending'?'—':qty(l.approved)}</td></tr>`).join('')}</tbody></table></div>
    ${r.status==='pending'?'<p class="ms-callout" role="status">เจ้าหน้าที่กำลังตรวจใบเบิก หน้านี้จะอัปเดตผลอัตโนมัติ</p>':''}
    ${r.status==='rejected'?'<p class="ms-callout">ตรวจยอดคงเหลือและโควตาก่อนส่งใบเบิกใหม่</p>':''}
    ${r.status==='partial'?'<p class="ms-callout">ได้รับอนุมัติบางส่วนตามเพดานสต็อกหรือโควตา ตรวจรับเฉพาะจำนวนที่อนุมัติ</p>':''}
    ${['approved','partial'].includes(r.status)?button('inspect','เปิดตรวจรับกล่อง',{id:r.id}):''}
    ${inspection?`<form data-form="receive" data-id="${E(r.id)}"><p class="ms-help">เทียบใบส่งของกับฉลากบนกล่อง หากไม่ตรง ให้เจ้าหน้าที่แก้ของก่อนยืนยัน</p>
    ${r.lines.filter(l=>l.approved>0).map(l=>`<fieldset class="ms-inspection" data-item="${E(l.item)}"><legend>${E(titleFor(l.item))}</legend>
    <div class="ms-overflow"><table class="ms-table ms-compare"><thead><tr><th>ข้อมูล</th><th>ใบส่งของ</th><th>ฉลากบนกล่อง</th></tr></thead><tbody>
    ${[['label','ป้ายรายการ',l.label],['strength','ความแรงจำลอง',l.strength],['qty','จำนวน',l.approved],['expiry','วันหมดอายุ',l.expiry]].map(([key,name,v])=>`<tr><th>${name}</th><td>${E(v)}</td><td>${E(l.delivered?.[key]??'—')}</td></tr>`).join('')}</tbody></table></div>
    <div class="ms-fields ms-receive-fields">${[['label','ป้ายบนกล่อง','text'],['strength','ความแรงบนกล่อง','text'],['qty','จำนวนที่ได้รับ','number'],['expiry','วันหมดอายุ','date']].map(([key,name,type])=>`<label>${name}<input name="${key}" type="${type}" ${type==='number'?'min="1" max="999" step="1" inputmode="numeric"':''} autocomplete="off" required></label>`).join('')}</div>
    </fieldset>`).join('')}
    <div class="ms-actions"><button class="ms-button ms-button--solid" type="submit">ยืนยันตรวจรับ</button>${button('correct','ขอให้เจ้าหน้าที่แก้ของ',{id:r.id,style:'soft'})}</div></form>`:''}
    ${done && s.active?.paused?button('go-queue','กลับไปทำใบงานต่อ',{style:'soft'}):''}
    </section>`;
}
function warehouseView(s) {
  const active=s.requests.find(r=>!['received','rejected'].includes(r.status));
  const latest=active || s.requests[0];
  const blocked=s.active&&!s.active.paused;
  return header('คลังเวชภัณฑ์','ตรวจยอดกล่องฝึก ยื่นใบเบิก และตรวจรับของเข้าคลังส่วนตัว')+
    `<div class="ms-stock-grid">${CATALOG.map((item,i)=>`<article class="ms-stock ${i?'ms-stock--purple':''}"><span class="ms-stock-icon" aria-hidden="true">${E(item.id)}</span><div><h2>${E(item.name)}</h2><p>${E(item.strength)} · ${E(item.form)}</p></div><strong>${qty(s.stock[item.id])}<small>กล่อง</small></strong></article>`).join('')}</div>
    ${alertArea()}${blocked?`<div class="ms-callout ms-pause"><p>มีใบงานที่กำลังทำ พักใบงานก่อนทำรายการคลัง</p>${button('pause-stock','พักใบงาน',{style:'soft'})}</div>`:''}
    ${latest?requestCard(latest,s):''}
    ${!active?`<section class="ms-card"><div class="ms-card-head"><div><h2>ใบขอเบิกกล่องฝึก</h2><p class="ms-muted">อนุมัติสูงสุด ${qty(LIMITS.perRequest)} กล่องต่อใบ และ ${qty(LIMITS.perDay)} กล่องต่อวัน</p></div></div>
    <form data-form="request"><fieldset class="ms-request-box" ${blocked?'disabled':''}><legend class="ms-sr">จำนวนที่ต้องการเบิก</legend>
    ${CATALOG.map(item=>`<label class="ms-request-row"><span><strong>${E(item.name)}</strong><small>${E(item.strength)} · คงเหลือ ${qty(s.stock[item.id])} กล่อง</small></span><input name="${E(item.id)}" type="number" min="0" max="999" step="1" value="0" inputmode="numeric" required></label>`).join('')}
    <div class="ms-actions"><button class="ms-button ms-button--solid">ส่งใบเบิก</button></div></fieldset></form></section>`:''}
    <section class="ms-card"><div class="ms-card-head"><h2>บัญชีรับ–จ่าย</h2></div>${s.ledger.length?`<div class="ms-overflow"><table class="ms-table"><thead><tr><th>เวลา</th><th>รายการ</th><th>รับ / จ่าย</th><th>คงเหลือ</th><th>ล็อต / อ้างอิง</th></tr></thead><tbody>${s.ledger.map(l=>`<tr><td>${E(date(l.at))}</td><td>${E(titleFor(l.item))}</td><td>${l.delta>0?'+':''}${E(l.delta)}</td><td>${qty(l.balance)}</td><td>${E(l.lot || l.ref || '—')}${l.expiry?`<small>หมดอายุ ${E(l.expiry)}</small>`:''}</td></tr>`).join('')}</tbody></table></div>`:'<p class="ms-empty">รายการแรกจะปรากฏเมื่อยืนยันรับหรือจ่ายกล่อง</p>'}</section>
    ${s.requests.length>1?`<section class="ms-card"><div class="ms-card-head"><h2>ใบเบิกก่อนหน้า</h2></div>${s.requests.filter(r=>r.id!==latest.id).map(r=>`<details class="ms-result"><summary><div><strong>${E(date(r.at))}</strong><small>${E(r.lines.map(l=>titleFor(l.item)+' × '+l.requested).join(' · '))}</small></div>${pill(status[r.status]||r.status,'neutral')}</summary><p class="ms-muted">เลขอ้างอิง ${E(r.id)}</p><ul class="ms-previous">${r.lines.map(l=>`<li>${E(titleFor(l.item))} · ขอ ${qty(l.requested)} กล่อง · อนุมัติ ${qty(l.approved)} กล่อง</li>`).join('')}</ul></details>`).join('')}</section>`:''}`;
}
function historyView(s) {
  return header('ประวัติการฝึก','เปิดผลแต่ละครั้งเพื่อดูคำตอบที่ส่ง เทียบเฉลย และเหตุผลรายช่อง')+
  `<section class="ms-card"><div class="ms-card-head"><h2>ใบงานที่ส่งแล้ว</h2>${pill(`${s.history.length} รายการ`,'neutral')}</div>
  ${s.history.length?s.history.map(r=>`<details class="ms-result"><summary><div><strong>${E(r.title)}</strong><small>คิว ${E(r.number)} · ${E(date(r.at))}</small></div><div class="ms-result-score"><b>${E(r.score)}%</b>${pill(r.passed?'ผ่าน':'ยังไม่ผ่าน',r.passed?'green':'amber')}</div></summary>
    <div class="ms-overflow"><table class="ms-table ms-rubric"><thead><tr><th>ช่องที่ตรวจ</th><th>คุณตอบ</th><th>เฉลย</th><th>ผลและเหตุผล</th></tr></thead><tbody>
    ${r.details.map(d=>`<tr><th>${E((d.line?String(d.line)+' · ':'')+(d.fieldName || orderFields.find(([key])=>key===d.field)?.[1] || d.field))}</th><td>${E(d.actual??'—')}</td><td>${E(d.expected??'—')}</td><td><strong>${d.match?'ถูกต้อง':'ต่างจากเฉลย'}</strong>${d.reason?`<small>${E(d.reason)}</small>`:''}</td></tr>`).join('')}</tbody></table></div></details>`).join(''):`<div class="ms-empty"><h3>ยังไม่มีใบงานที่ส่ง</h3><p>เมื่อยืนยันส่งใบงาน ระบบจะบันทึกผลไว้ที่นี่</p>${button('go-queue','ไปห้องจ่ายยา')}</div>`}</section>`;
}
function readDraft(root) {
  const scope=root.querySelector('[data-draft]');
  if(!scope) return null;
  return [...scope.querySelectorAll('[data-row]')].map(row=>Object.fromEntries(orderFields.map(([key])=>{
    const input=row.querySelector(`[name="${key}"]`);
    if(!input.checkValidity()){ input.reportValidity();throw new Error('กรอกข้อมูลทุกช่องและตรวจจำนวนให้ถูกต้อง'); }
    return [key,key==='qty'?Number(input.value):input.value];
  })));
}
export function renderStation(root,route,ctx) {
  subscriptions.get(root)?.abort();
  const subscription=new AbortController();subscriptions.set(root,subscription);
  const s=getState();
  const view=route==='warehouse'?warehouseView:route==='history'?historyView:queueView;
  root.innerHTML=`<div class="ms-workspace">${view(s)}</div>`;
  const screen=root.firstElementChild;
  function alert(error) {
    const node=screen.querySelector('[data-message]');
    if(node){node.hidden=false;node.textContent=error.message || 'ทำรายการไม่สำเร็จ';node.focus({preventScroll:true});node.scrollIntoView({block:'nearest'});}
    else ctx.notify(error.message || 'ทำรายการไม่สำเร็จ');
  }
  function saveDraft() {
    const rows=readDraft(screen);
    if(rows && JSON.stringify(rows)!==JSON.stringify(getState().active?.draft))act('draft',{rows});
  }
  function redraw(){ctx.refresh();}
  function confirmed(message){ ctx.notify(message);redraw(); }
  screen.addEventListener('click',e=>{
    const b=e.target.closest('[data-op]');if(!b || b.disabled) return;
    const op=b.dataset.op,id=b.dataset.id;
    try {
      if(op.startsWith('go-')) return ctx.navigate(op.slice(3));
      if(op==='add-line' || op==='remove-line'){
        const rows=readDraft(screen);if(op==='remove-line')rows.splice(Number(id),1);
        else rows.push({item:CATALOG[0].id,strength:CATALOG[0].strength,units:OPTIONS.units[0],sig:OPTIONS.sig[0],qty:1});
        act('draft',{rows});return redraw();
      }
      if(['precheck','review','pause-stock'].includes(op)) saveDraft();
      if(op==='pause-stock'){act('pause');if(route==='warehouse')return confirmed('พักใบงานแล้ว');return ctx.navigate('warehouse');}
      if(op==='confirm'){act('confirm',{id});ctx.notify('บันทึกผลใบงานแล้ว');return ctx.navigate('history');}
      act(op,id?{id}:{});
      if(op==='correct')return confirmed('เจ้าหน้าที่ตรวจแก้กล่องแล้ว');
      redraw();
    } catch(error){alert(error);}
  },{signal:subscription.signal});
  screen.addEventListener('change',e=>{
    if(!e.target.closest('[data-draft]'))return;
    try{saveDraft();screen.querySelector('[data-message]').hidden=true;}catch(error){alert(error);}
  },{signal:subscription.signal});
  screen.addEventListener('submit',e=>{
    e.preventDefault();const form=e.target;
    try{
      const input=new FormData(form);
      if(form.dataset.form==='enqueue'){act('enqueue',input.get('caseId')==='auto'?{}:{caseId:input.get('caseId')});return confirmed('เพิ่มใบงานเข้าคิวแล้ว');}
      if(form.dataset.form==='request'){
        const lines=Object.fromEntries(CATALOG.map(x=>[x.id,Number(input.get(x.id))]).filter(([,n])=>n>0));
        act('request',{lines});return confirmed('ส่งใบเบิกแล้ว');
      }
      if(form.dataset.form==='receive'){
        const lines={};
        for(const row of form.querySelectorAll('[data-item]')){
          lines[row.dataset.item]=Object.fromEntries([...row.querySelectorAll('input')].map(el=>[el.name,el.name==='qty'?Number(el.value):el.value.trim()]));
        }
        act('receive',{id:form.dataset.id,lines});return confirmed('รับเข้าคลังแล้ว');
      }
    }catch(error){alert(error);}
  },{signal:subscription.signal});
  const pending=route==='warehouse'&&s.requests.find(r=>r.status==='pending');
  if(pending){
    const timeout=setTimeout(()=>{if(screen.isConnected && !subscription.signal.aborted)redraw();},Math.max(80,pending.readyAt-Date.now()+80));
    subscription.signal.addEventListener('abort',()=>clearTimeout(timeout),{once:true});
  }
}
