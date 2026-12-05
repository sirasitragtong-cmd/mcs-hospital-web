export const fields = ['item','strength','units','sig','qty'];
export const names = {item:'ผลิตภัณฑ์',strength:'ความแรง',units:'หน่วยต่อครั้ง',sig:'วิธีใช้หรือคำสั่งบนป้าย',qty:'จำนวน'};
const text = (v,n=180)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
const integer = (v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const ensure = (ok,message)=>{ if(!ok)throw Error(message) };
export function checkRows(c,rows) {
  ensure(Array.isArray(rows)&&rows.length<=8,'แต่ละชุดมีได้สูงสุด 8 รายการ');
  for(const row of rows){
    ensure(row&&typeof row==='object','รายการมีรูปแบบไม่ถูกต้อง');
    for(const key of fields) ensure(key==='qty'?integer(row[key],1,999):c.choices[key].includes(row[key]),'ตรวจช่อง '+names[key]);
  }
}
export function checkCase(c,official=false) {
  ensure(c&&/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(c.id||'')&&integer(c.version,1,99999),'ตรวจรหัสและเวอร์ชันของแม่แบบ');
  ensure(text(c.title)&&text(c.group)&&text(c.profile,1200),'ระบุชื่อ กลุ่ม และข้อมูลผู้รับบริการสมมติ');
  ensure(c.status==='draft'||c.status==='published','สถานะแม่แบบไม่ถูกต้อง');
  if(official||c.status==='published')ensure(c.status==='published'&&text(c.reviewer),'รายการเผยแพร่ต้องระบุผู้ตรวจ');
  for(const key of fields){
    if(key!=='qty'){
      const list=c.choices?.[key];
      ensure(Array.isArray(list)&&list.length>0&&list.length<=50&&list.every(s=>text(s,100))&&list.length===new Set(list).size,'ตรวจรายการตัวเลือก '+names[key]);
    }
    ensure(integer(c.weights?.[key],1,100),'ระบุน้ำหนัก '+names[key]+' ตั้งแต่ 1–100');
    const reason=c.rationale?.[key];ensure(reason==null||text(reason,600),'เหตุผลยาวเกินไป');
  }
  checkRows(c,c.order);checkRows(c,c.seed);
  ensure(Array.isArray(c.answers)&&c.answers.length>0&&c.answers.length<=12,'ระบุชุดคำตอบที่ยอมรับอย่างน้อยหนึ่งชุด');
  c.answers.forEach(rows=>checkRows(c,rows));
  ensure(Array.isArray(c.critical)&&c.critical.length<=20,'ตรวจจำนวนกฎ Critical Error');
  for(const rule of c.critical){
    ensure(fields.includes(rule?.field)&&['equals','missing-item'].includes(rule.when)&&['fail','warn','deduct'].includes(rule.effect)&&text(rule.reason,600),'ตรวจชนิดกฎ Critical Error และเหตุผล');
    if(rule.when==='missing-item') ensure(c.choices.item.includes(rule.value),'ผลิตภัณฑ์ในกฎไม่มีในแม่แบบ');
    else ensure(rule.field==='qty'?integer(rule.value,1,999):c.choices[rule.field].includes(rule.value),'ค่าในกฎไม่อยู่ในแม่แบบ');
    if(rule.effect==='deduct')ensure(integer(rule.points,1,100),'ระบุจำนวนคะแนนที่จะหัก 1–100');
  }
  ensure(integer(c.xp,0,10000)&&integer(c.rp,0,10000),'ตรวจ XP และ RP ของแม่แบบ');
  return c;
}
export function sampleDraft() {
  const row={item:'กล่องสามเหลี่ยม',strength:'ป้ายระดับ 1',units:'หนึ่งชิ้น',sig:'ติดป้ายสีฟ้า',qty:1};
  return {id:'triangle-label',version:1,status:'draft',reviewer:'',title:'ตรวจฉลากกล่องสามเหลี่ยม',group:'ฝึกใช้หน้าจอ',profile:'ผู้รับบริการสมมตินำใบงานบรรจุกล่องมาที่จุดบริการ',
    choices:{item:['กล่องสามเหลี่ยม','กล่องสี่เหลี่ยม'],strength:['ป้ายระดับ 1','ป้ายระดับ 2'],units:['หนึ่งชิ้น','สองชิ้น'],sig:['ติดป้ายสีฟ้า','ติดป้ายสีส้ม']},
    order:[row],seed:[{...row,strength:'ป้ายระดับ 2'}],answers:[[row]],weights:{item:1,strength:1,units:1,sig:1,qty:1},
    rationale:{strength:'ใบงานตัวอย่างกำหนดป้ายระดับ 1',qty:'ใบงานตัวอย่างระบุหนึ่งกล่อง'},critical:[],xp:0,rp:0};
}
function match(expected,actual,weights) {
  const memo=new Map();
  function solve(i,mask){
    if(i===expected.length)return {points:0,picks:[]};
    const key=i*256+mask;if(memo.has(key))return memo.get(key);
    const missed=solve(i+1,mask);
    let best={points:missed.points,picks:[-1,...missed.picks]};
    for(let j=0;j<actual.length;j++){
      if(mask&(1<<j))continue;
      const rest=solve(i+1,mask|(1<<j));
      const points=fields.reduce((n,k)=>n+(expected[i][k]===actual[j][k]?weights[k]:0),rest.points);
      if(points>best.points||(points===best.points&&best.picks[0]<0))best={points,picks:[j,...rest.picks]};
    }
    memo.set(key,best);return best;
  }
  return solve(0,0);
}
export function markCase(c,rows) {
  checkRows(c,rows);
  const weight=Object.values(c.weights).reduce((n,v)=>n+v,0);
  let best=null;
  for(const expected of c.answers){
    const chosen=match(expected,rows,c.weights);
    const denom=Math.max(expected.length,rows.length)*weight;
    const score=denom?100*chosen.points/denom:100;
    if(!best||score>best.score)best={expected,chosen,score};
  }
  let score=best.score,fail=false;const flags=[];
  for(const rule of c.critical) {
    const hit=rule.when==='missing-item'?!rows.some(r=>r.item===rule.value):rows.some(r=>r[rule.field]===rule.value);
    if(!hit)continue;
    if(rule.effect==='fail')fail=true;
    if(rule.effect==='deduct')score=Math.max(0,score-rule.points);
    flags.push({effect:rule.effect,reason:rule.reason,points:rule.effect==='deduct'?rule.points:0});
  }
  const details=[];
  function append(no,correct,entered){
    for(const key of fields)details.push({line:no,field:names[key],expected:correct?.[key]??'—',actual:entered?.[key]??'—',match:!!correct&&!!entered&&correct[key]===entered[key],reason:c.rationale?.[key]||''});
  }
  best.expected.forEach((r,i)=>append(i+1,r,rows[best.chosen.picks[i]]));
  rows.forEach((r,i)=>{if(!best.chosen.picks.includes(i))append('เกิน',null,r)});
  return {score:Math.floor(score*10)/10,passed:score>=80&&!fail,flags,details};
}
