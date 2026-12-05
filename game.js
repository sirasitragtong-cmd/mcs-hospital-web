import {createWorld,ROOMS} from './world-play.js';
import {drawActor} from './world-actors.js';
import {act,getState,getMode,campusProgress} from './engine.js';
import {getProfile} from './profile.js?v=2';
import {loadPracticeCases,renderPractice,getPracticeHistory} from './practice.js';
import {renderCampus} from './campus.js?v=2';
import {renderStation} from './stations.js';
import {icon} from './icons.js';
import {currentShift,packetCode,shiftCase,shiftReward,shiftTarget} from './shift.js';

const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const allRooms=()=>[...ROOMS[1],...ROOMS[2]];
const roomName=id=>allRooms().find(r=>r.id===id)?.name||id;
const button=(id,label,primary=false)=>`<button type="button" class="${primary?'game-start':'demo-secondary'}" data-act="${esc(id)}">${label}</button>`;
const positions={};
const roomIcon={Emergency:'bag',Core1:'layers',Core2:'layers',Treatment:'shield',Registration:'clipboard',Information:'book',Pharmacy:'pill',Entrance:'building',OPD:'bag',Ward:'bed',Storage:'box',Lounge:'seat',Meeting:'people',Dental:'tooth',Lab:'flask'};
const stages=['ready','collect','carry','consult','handoff','signed'];
const positionKey='mcs-game-position-v1';
window.addEventListener('mcs-mode-change',()=>{delete positions.guest;});
const texts={
  ready:['รับเวรที่จุดลงทะเบียน','เดินไปคุยกับพยาบาลที่ชั้น 1'],
  collect:['รับแฟ้มที่คลังยา','ขึ้นลิฟต์ไปชั้น 2 แล้วค้นรหัสแฟ้มบนชั้น'],
  carry:['นำแฟ้มไปห้องจ่ายยา','กลับชั้น 1 แล้วส่งแฟ้มให้เภสัชกร'],
  consult:['ตรวจเคสที่ห้องจ่ายยา','อ่านข้อมูล ตอบคำถาม แล้วตรวจเฉลย'],
  handoff:['ส่งผลที่จุดลงทะเบียน','นำผลการฝึกไปปิดเวรกับพยาบาล'],
  signed:['ส่งเวรเรียบร้อย','รับเวรถัดไปที่จุดลงทะเบียนได้']
};
const department={
  Emergency:['แพทย์ฉุกเฉิน','ที่นี่รับผู้ป่วยฉุกเฉิน หากเพิ่งเข้าเวรให้รับแฟ้มงานกับพยาบาลที่จุดลงทะเบียน','doctor'],
  Treatment:['พยาบาลหัตถการ','ห้องนี้อยู่ปีกขวาของชั้นหนึ่ง ห้องจ่ายยาอยู่ด้านหน้า ถัดจากทางเดินเส้นนี้','nurse'],
  OPD:['แพทย์ผู้ป่วยนอก','ที่นี่คือห้องตรวจผู้ป่วยนอก คลังยาอยู่ปีกเดียวกัน ถัดลงมาหนึ่งห้อง','doctor'],
  Ward:['พยาบาลประจำหอ','นี่คือหอผู้ป่วย เมื่อพร้อมทบทวนเรื่องการส่งต่อรายการยา เปิดแฟ้มการเรียนรู้ได้ที่นี่','nurse','discharge-anticoagulants'],
  Dental:['ทันตแพทย์','ยินดีต้อนรับสู่ห้องทันตกรรม ลิฟต์อยู่กลางอาคารด้านใน','dentist'],
  Meeting:['ผู้ประสานงาน','ห้องประชุมเป็นจุดทบทวนเคส เปิดผลการฝึกที่เคยส่งไว้ด้วยกันได้','doctor'],
  Lab:['เจ้าหน้าที่ห้องปฏิบัติการ','ห้องปฏิบัติการอยู่ตรงข้ามห้องทันตกรรม ถ้าต้องการหาแฟ้มฝึกให้แวะคลังยาชั้นนี้','lab'],
  Lounge:['ผู้รับบริการ','นี่คือจุดพักคอยกลางชั้นสอง เลือกห้องจากป้ายบอกทางได้เลย','visitor'],
  Entrance:['เจ้าหน้าที่ต้อนรับ','ยินดีต้อนรับสู่โรงพยาบาล MCS คุยกับพยาบาลที่จุดลงทะเบียนเพื่อรับเวรแรกได้เลย','nurse']
};

export function renderGame(root,ctx,showMap=false){
  root.innerHTML=`<section class="live-hospital" aria-label="เกมโรงพยาบาล MCS">
    <header class="game-hud">
      <div class="hud-left"><button class="hud-square hud-menu" data-act="menu" aria-label="เมนูโรงพยาบาล">${icon('menu',22)}</button>
        <a class="crew-card" href="#profile" aria-label="เปิดบัตรผู้เล่น"><span class="crew-face"><canvas width="112" height="108" data-crew aria-hidden="true"></canvas></span><span class="crew-info"><strong>${esc(getProfile().name)}</strong><span class="hud-xp" data-xp></span></span></a></div>
      <div class="floor-plaque"><span class="floor-symbol" aria-hidden="true">${icon('building',22)}</span><h1 data-floor></h1></div>
      <div class="hud-right"><button class="hud-square" data-act="directory" aria-label="ป้ายบอกทางและแผนที่">${icon('layers',23)}</button><button class="hud-square" data-act="guide" aria-label="วิธีเล่น">${icon('book',22)}</button></div>
    </header>
    <div class="game-stage"><canvas class="world-canvas" tabindex="0" aria-label="ฉากโรงพยาบาล เดินด้วยปุ่มลูกศรหรือ WASD คุยด้วย E หรือแตะจุดหมาย หากใช้แป้นพิมพ์สามารถเลือกห้องผ่านป้ายบอกทาง"></canvas>
      <button class="mission-pin" data-act="journal" aria-label="เปิดสมุดเวร"><span class="mission-seal">${icon('clipboard',24)}</span><span><small data-shift-no></small><strong data-mission></strong><span class="shift-track" aria-hidden="true">${'<i></i>'.repeat(5)}</span></span><span class="pin-arrow" aria-hidden="true">›</span></button>
      <button class="map-lens hud-square" data-act="camera" aria-label="สลับมุมกล้อง" title="สลับมุมกล้อง">${icon('zoom',22)}</button><div class="arrival" aria-hidden="true"></div>
    </div>
    <footer class="game-controls"><div class="walk-help"><span class="key-cluster"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span><span>เดิน หรือคลิกจุดหมาย</span></div>
    <div class="game-pad" role="group" aria-label="เดิน"><button data-dir="up" aria-label="เดินขึ้น">▲</button><button data-dir="left" aria-label="เดินซ้าย">◀</button><button data-dir="down" aria-label="เดินลง">▼</button><button data-dir="right" aria-label="เดินขวา">▶</button></div>
    <div class="control-actions"><button class="game-direction" data-act="directory">${icon('location',20)}<span>ไปยังห้อง</span></button><button class="game-action" data-act="interact" disabled><kbd>E</kbd><span>คุย / ใช้งาน</span></button></div></footer>
    <p class="visually-hidden" aria-live="polite" data-game-status></p>
    <dialog class="game-panel" aria-labelledby="game-panel-title"><header class="game-panel-head"><h2 id="game-panel-title"></h2><button class="hud-square" data-act="close" aria-label="กลับเข้าสู่ฉากเกม">${icon('close',19)}</button></header><div class="game-panel-content"></div></dialog>
    </section>`;
  const one=selector=>root.querySelector(selector),canvas=one('.world-canvas'),panel=one('dialog'),content=one('.game-panel-content'),title=one('#game-panel-title');
  const crew=one('[data-crew]');
  drawActor(crew.getContext('2d'),{x:56,y:155,scale:2.5,role:'player',facing:'down',walking:false,phase:0,reducedMotion:true},0);
  const mode=getMode();
  let where=positions[mode],world,near=null,externalPause=false,arrivalTimer,page='',activeRoom=null,bank=[],disposed=false,lastSaved=0,portraitFrame=0;
  if(!where&&mode==='device'){try{where=JSON.parse(sessionStorage.getItem(positionKey));}catch{}}
  const tell=msg=>{one('[data-game-status]').textContent=msg;};
  const phase=()=>currentShift(getState());
  const assigned=()=>bank.find(c=>c.id===shiftCase(phase()));
  const syncPause=()=>world?.pause(externalPause||panel.open);
  function storePosition(pos,force=false){
    if(!pos||!Number.isFinite(pos.x)||!Number.isFinite(pos.y))return;
    positions[mode]=pos;
    if(mode==='device'&&(force||Date.now()-lastSaved>1600)){try{sessionStorage.setItem(positionKey,JSON.stringify(pos));lastSaved=Date.now();}catch{}}
  }
  function announceFloor(floor){
    one('[data-floor]').textContent='ชั้น '+floor+' · '+(floor===1?'โถงบริการ':'แผนกผู้ป่วย');
    one('.arrival').textContent='ชั้น '+floor;one('.arrival').classList.add('visible');
    clearTimeout(arrivalTimer);arrivalTimer=setTimeout(()=>{if(!disposed)one('.arrival').classList.remove('visible');},1400);
    tell('มาถึงชั้น '+floor);
  }
  function hud(){
    const s=phase(),xp=campusProgress(getState()).xp;
    one('[data-xp]').textContent='★ '+xp+' XP';one('[data-shift-no]').textContent='เวร '+String(s.number).padStart(2,'0');
    one('[data-mission]').textContent=texts[s.phase][0];
    one('.mission-pin').setAttribute('aria-label','เปิดสมุดเวร '+s.number+' · '+texts[s.phase][0]);
    one('.shift-track').querySelectorAll('i').forEach((el,i)=>el.classList.toggle('filled',i<stages.indexOf(s.phase)));world?.setObjective(shiftTarget(s));
    const globalXP=document.getElementById('xp');if(globalXP)globalXP.textContent=xp+' XP';
  }
  function updateNear(room){
    near=room;
    const btn=one('[data-act=interact]');btn.disabled=!room;
    btn.querySelector('span').textContent=room?room.name:'คุย / ใช้งาน';
    if(room)tell('อยู่ใกล้'+room.name+' กด E เพื่อใช้งาน');
  }
  function setPanel(label,key,markup,wide=false){
    cancelAnimationFrame(portraitFrame);page=key;panel.dataset.page=key;title.textContent=label;panel.classList.toggle('panel-wide',wide);
    content.innerHTML=markup;content.scrollTop=0;
    if(!panel.open){panel.showModal();syncPause();}
    title.tabIndex=-1;title.focus({preventScroll:true});
  }
  function closePanel(){if(panel.open)panel.close();}
  panel.addEventListener('close',()=>{if(disposed||panel.open)return;cancelAnimationFrame(portraitFrame);page='';content.replaceChildren();syncPause();if(!externalPause)canvas.focus({preventScroll:true});});
  function walk(id){closePanel();world.pause(false);world.walkTo(id,{interact:true});canvas.focus({preventScroll:true});}
  function change(action,extra={}){const old=phase();act('hospitalShift',{number:old.number,action,...extra});hud();return phase();}
  function record(result){
    if(!result)return;
    const s=phase();
    if(s.phase==='consult'&&shiftCase(s)===result.caseId&&result.at>=s.consultAt)change('review',{caseId:result.caseId,at:result.at,resultId:result.id});
  }
  function reconcile(){
    const s=phase();if(s.phase==='consult')record(getPracticeHistory().find(r=>r.caseId===shiftCase(s)&&r.at>=s.consultAt));
  }
  function portrait(role){
    const canvas=one('[data-portrait]'),context=canvas.getContext('2d');
    const reduced=matchMedia('(prefers-reduced-motion: reduce)'),start=performance.now();
    let last=-100;
    function paint(now){
      if(disposed||!panel.open||page!=='talk')return;
      if(now-last>58||reduced.matches){
        context.clearRect(0,0,canvas.width,canvas.height);
        drawActor(context,{x:100,y:245,scale:4.05,role,facing:'down',walking:false,phase:0,reducedMotion:reduced.matches},(now-start)/1000);
        last=now;
      }
      if(!reduced.matches)portraitFrame=requestAnimationFrame(paint);
    }
    paint(start);
  }
  function chat(room,speaker,role,line,actions){
    setPanel(room.name,'talk',`<div class="npc-talk"><div class="speaker-frame" data-speaker="${esc(role)}"><span class="speaker-emblem" aria-hidden="true">${icon(roomIcon[room.id],27)}</span><canvas data-portrait width="200" height="196" aria-hidden="true"></canvas></div><div class="speech"><strong>${esc(speaker)}</strong><p>${esc(line)}</p></div></div><div class="npc-options">${actions}</div>`);portrait(role);
  }
  function journal(){
    const s=phase(),target=shiftTarget(s);
    const order=stages;
    const labels=['รับใบเวร','หยิบแฟ้มจากคลัง','ส่งแฟ้มให้ห้องยา','ทำโจทย์เภสัชกรรม','ส่งผลให้พยาบาล'];
    setPanel('สมุดเวร '+String(s.number).padStart(2,'0'),'journal',`<div class="quest-note"><h3>${texts[s.phase][0]}</h3><p>${texts[s.phase][1]}</p>
    ${s.phase!=='ready'?`<p class="file-ticket">แฟ้ม ${packetCode(s.number)} · ${esc(assigned()?.title||'ห้องจ่ายยา')}</p>`:''}
    <ol class="quest-list">${labels.map((l,i)=>`<li class="${i<order.indexOf(s.phase)?'done':i===order.indexOf(s.phase)?'now':''}"><span>${i<order.indexOf(s.phase)?'✓':i+1}</span>${l}</li>`).join('')}</ol>
    ${button('go:'+target,'เดินไป'+esc(roomName(target)),true)}</div>`);
  }
  function directory(){
    const floor=world?.getState().floor||1;
    const target=shiftTarget(phase());
    setPanel('ป้ายบอกทาง','directory',`<div class="directory-intro">เลือกห้องให้ตัวละครเดินไปตามทางและใช้ลิฟต์ข้ามชั้น</div><div class="floor-directory">${[1,2].map(f=>`<section><h3>ชั้น ${f}${f===floor?' · คุณอยู่ที่นี่':''}</h3><div>${ROOMS[f].map(r=>`<button class="room-sign" data-room="${r.id}" data-act="go:${r.id}" ${r.id===target?'data-goal aria-label="'+esc(r.name)+' จุดหมายของเวร"':''}><i>${icon(roomIcon[r.id],20)}</i><span>${esc(r.name)}</span><b aria-hidden="true">${r.id===target?'★':'›'}</b></button>`).join('')}</div></section>`).join('')}</div>`);
    content.insertAdjacentHTML('beforeend','<div class="npc-options">'+button('camera',world.getState().overview?'กล้องตามตัวละคร':'ดูภาพรวมทั้งชั้น')+'</div>');
  }
  function shelf(){
    const s=phase(),wanted=packetCode(s.number),codes=[wanted,packetCode(s.number+1),packetCode(s.number+2)];
    const n=s.number%3;const cards=codes.slice(n).concat(codes.slice(0,n));
    setPanel('คลังยา · ตู้แฟ้มฝึก','shelf',`<div class="shelf-task"><p class="file-ticket">ใบเบิก · <strong>${wanted}</strong></p><h3>หยิบแฟ้มให้ตรงกับใบเบิก</h3>
    <div class="file-shelf">${cards.map((code,i)=>`<button data-act="pick:${code}" class="binder binder-${i}" aria-label="หยิบแฟ้ม ${code}"><span>${code}</span><i aria-hidden="true"></i></button>`).join('')}</div>
    <p class="shelf-feedback" role="status">ตรวจหมายเลขบนสันแฟ้มก่อนหยิบ</p></div>`);
  }
  function practice(id=''){
    setPanel('ห้องจ่ายยา · โต๊ะเภสัชกร','practice',`<div data-practice-desk></div><footer class="desk-exit">${button('leave-desk','กลับไปที่เคาน์เตอร์')}</footer>`,true);
    const host=one('[data-practice-desk]');
    renderPractice(host,{caseId:id||undefined,openPractice:practice,onPracticeComplete:record});
    if(phase().phase==='handoff')one('.desk-exit button').textContent='เก็บผลการฝึกและกลับไปส่งเวร';
  }
  function station(route){
    const labels={queue:'ฝึกจัดกล่อง',warehouse:'คลังและใบเบิก',missions:'ภารกิจรายวัน',info:'ประชาสัมพันธ์'};
    setPanel(labels[route],route,'<div data-service></div>',true);
    const host=one('[data-service]');
    const inner={navigate:key=>{if(key==='practice')practice();else if(labels[key])station(key);else if(key==='map')directory();else ctx.navigate(key);},refresh:()=>{hud();station(route);},notify:ctx.notify};
    if(route==='missions'||route==='info')renderCampus(host,route,inner);else renderStation(host,route,inner);
  }
  function interact(room){
    if(!room||disposed)return;activeRoom=room;act('visit',{id:room.id});reconcile();hud();
    const s=phase(),name=assigned()?.title||'เคสเภสัชกรรมประจำเวร';
    if(room.id==='Registration'){
      const pending=s.phase==='handoff',available=['ready','signed'].includes(s.phase);
      const line=pending?'ได้รับผลการฝึกแล้ว ลงชื่อส่งเวรเพื่อบันทึกผลงานรอบนี้':available?'พร้อมเข้าเวรไหมคะ? รับใบเบิกที่นี่ แล้วไปคลังยาชั้น 2 เพื่อค้นแฟ้มของเวรนี้':texts[s.phase][1];
      chat(room,'พยาบาลลงทะเบียน','nurse',line,(pending?button('sign','ลงชื่อส่งเวร',true):available?button('accept',s.phase==='signed'?'รับเวรถัดไป':'รับเวรแรก',true):button('journal','ดูใบเวร',true))+button('station:missions','ภารกิจรายวัน'));return;
    }
    if(room.id==='Storage'){
      chat(room,'เจ้าหน้าที่คลังยา','pharmacist',s.phase==='collect'?'บนใบเบิกระบุแฟ้ม '+packetCode(s.number)+' ลองหาหมายเลขนี้ที่ตู้แฟ้มหลังเคาน์เตอร์ค่ะ':s.phase==='carry'?'คุณได้แฟ้มแล้วค่ะ นำไปส่งที่ห้องจ่ายยาชั้น 1 ได้เลย':'ยินดีต้อนรับสู่คลังยา รับแฟ้มสำหรับเวรหรือเปิดโต๊ะตรวจใบเบิกได้ที่นี่',
        (s.phase==='collect'?button('shelf','ค้นตู้แฟ้ม',true):button('journal','ดูสมุดเวร'))+button('station:warehouse','เปิดใบเบิกกล่อง'));return;
    }
    if(room.id==='Pharmacy'){
      const can=['carry','consult'].includes(s.phase);
      chat(room,'เภสัชกรประจำเวร','pharmacist',can?'แฟ้ม '+packetCode(s.number)+' เป็นเคส “'+name+'” เปิดข้อมูลที่โต๊ะแล้วตัดสินใจทีละข้อได้เลย':s.phase==='handoff'?'ตรวจเคสนี้เรียบร้อยแล้ว นำผลไปส่งที่จุดลงทะเบียนชั้นนี้ได้เลย':'ที่นี่มีโต๊ะตรวจเคส หากอยากรับเวรประจำโรงพยาบาล ให้ไปรับใบเวรที่จุดลงทะเบียน',
        (can?button('case','เปิดเคสประจำเวร',true):s.phase==='handoff'?button('go:Registration','เดินไปส่งเวร',true):button('go:Registration','เดินไปรับเวร',true))+button('practice','เลือกโจทย์อิสระ')+button('station:queue','ฝึกจัดกล่อง'));return;
    }
    if(room.id==='Information'){chat(room,'เจ้าหน้าที่ประชาสัมพันธ์','nurse','เริ่มที่จุดลงทะเบียนทางซ้าย ห้องจ่ายยาอยู่ทางขวา ส่วนคลังยาอยู่ชั้น 2 ขึ้นได้ที่ลิฟต์หรือบันไดกลางอาคาร',button('go:'+shiftTarget(s),'เดินไปจุดหมายของเวร',true)+button('station:info','ดูข้อมูลโรงพยาบาล'));return;}
    const d=department[room.id];if(!d)return;
    chat(room,d[0],d[2],d[1],(d[3]?button('study:'+d[3],'เปิดแฟ้มการส่งต่อยา',true):room.id==='Meeting'?button('study:history','ทบทวนผลการฝึก',true):'')+button('directory','ดูป้ายบอกทาง')+button('close','เดินต่อ'));
  }
  function action(id){
    const [type,arg]=id.split(':');
    if(type==='close'){closePanel();return;}
    if(type==='menu'){ctx.menu();return;}
    if(type==='guide'){ctx.guide();return;}
    if(type==='interact'){world.interact();return;}
    if(type==='directory'){directory();return;}
    if(type==='camera'){world.setOverview(!world.getState().overview);closePanel();canvas.focus({preventScroll:true});return;}
    if(type==='go'){walk(arg);return;}
    if(type==='journal'){journal();return;}
    if(type==='station'){station(arg);return;}
    if(type==='practice'||type==='study'){practice(arg);return;}
    if(type==='accept'){change('accept');journal();return;}
    if(type==='shelf'){shelf();return;}
    if(type==='pick'){
      try{change('collect',{code:arg});}catch(e){one('.shelf-feedback').textContent=e.message;return;}
      chat(activeRoom,'เจ้าหน้าที่คลังยา','pharmacist','ได้แฟ้ม '+arg+' แล้วค่ะ นำกลับไปให้เภสัชกรที่ห้องจ่ายยาชั้น 1',button('go:Pharmacy','ไปห้องจ่ายยา',true)+button('close','เดินไปเอง'));return;
    }
    if(type==='case'){const s=phase();if(s.phase==='carry')change('open');practice(shiftCase(phase()));return;}
    if(type==='leave-desk'){interact(allRooms().find(r=>r.id==='Pharmacy'));return;}
    if(type==='sign'){
      const old=phase();change('sign');
      setPanel('ส่งเวรสำเร็จ','signed',`<div class="shift-stamp"><strong>✓</strong><h3>ปิดแฟ้ม ${packetCode(old.number)}</h3><p>${esc(assigned()?.title||'บันทึกผลเรียบร้อยแล้ว')}</p>${shiftReward(old)?'<b>★ +30 XP</b>':''}<div class="npc-options">${button('close','กลับเข้าโรงพยาบาล',true)}${button('study:result-'+old.resultId,'เปิดผลของเวรนี้')}</div></div>`);return;
    }
  }
  root.querySelector('.live-hospital').addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#practice"]');
    if(a&&panel.open&&panel.contains(a)){e.preventDefault();practice(a.hash.replace(/^#practice\/?/,''));return;}
    const btn=e.target.closest('[data-act]');if(btn&&!btn.disabled){try{action(btn.dataset.act);}catch(error){ctx.notify(error.message);}}
  });
  world=createWorld(canvas,{floor:where?.floor||1,position:where,objective:shiftTarget(phase()),onCamera:overview=>{const lens=one('.map-lens');lens.title=overview?'ซูมตามตัวละคร':'ดูภาพรวมทั้งชั้น';lens.setAttribute('aria-label',lens.title);lens.classList.toggle('zoom-out',!overview);},onNear:updateNear,onFloor:announceFloor,onMove:storePosition,onInteract:interact});
  const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  for(const b of root.querySelectorAll('[data-dir]')){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);world.setDirection(...dirs[b.dataset.dir]);};
    b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>world.setDirection(0,0);
    b.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();world.setDirection(...dirs[b.dataset.dir]);}};
    b.onkeyup=b.onblur=()=>world.setDirection(0,0);
  }
  announceFloor(world.getState().floor);reconcile();hud();
  loadPracticeCases().then(list=>{bank=list;}).catch(()=>{});
  if(showMap)directory();
  const persist=()=>storePosition(world.getState(),true);window.addEventListener('pagehide',persist);
  return {pause(flag){externalPause=flag;syncPause();},sync(){reconcile();hud();},focus(){if(!panel.open)canvas.focus({preventScroll:true});},destroy(){disposed=true;persist();window.removeEventListener('pagehide',persist);clearTimeout(arrivalTimer);cancelAnimationFrame(portraitFrame);world.destroy();if(panel.open)panel.close();}};
}
