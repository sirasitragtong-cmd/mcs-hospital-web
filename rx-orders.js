// Fictional, adult outpatient documents for practising verification against the attached record.
const WHO={name:'WHO · องค์ประกอบของใบสั่งยา',url:'https://iris.who.int/bitstream/handle/10665/59001/WHO_DAP_94.11.pdf#page=78'};
const NICE={name:'NICE · การตรวจประวัติแพ้ยา ข้อ 1.2.6',url:'https://www.nice.org.uk/guidance/cg183/chapter/Recommendations'};
const FDA={name:'FDA · Acetaminophen และ Paracetamol',url:'https://www.fda.gov/drugs/safe-use-over-counter-pain-relievers-and-fever-reducers/acetaminophen'};
const CET={name:'DailyMed · ฉลาก Cetirizine 10 mg',url:'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=14a885e5-5e75-4a18-b5bc-6aaa748712db'};
const para='paracetamol-500-tablet',cet='cetirizine-10-tablet',amox='amoxicillin-500-capsule';
const pain=()=>({drug:para,sig:'รับประทาน 1 เม็ด เมื่อปวด เว้นอย่างน้อย 6 ชั่วโมง วันละไม่เกิน 4 เม็ด นานไม่เกิน 2 วัน',qty:'8 เม็ด'});
const allergy=()=>({drug:cet,sig:'รับประทาน 1 เม็ด วันละครั้ง เป็นเวลา 5 วัน',qty:'5 เม็ด'});
const issue=(fields,why)=>({fields,why});
const rows=[
  {hn:'02641',name:'มะลิ ใจแก้ว',age:31,reason:'จามและคันจมูกจากภูมิแพ้',lines:[{...allergy(),strength:''}],
    findings:[issue(['0-strength'],'ช่องความแรงของ Cetirizine ว่าง แม้จะรู้ว่าคลังมีความแรงใด ก็ยังใช้แทนสิ่งที่แพทย์ยืนยันในใบสั่งยาไม่ได้')],
    tip:'ตรวจว่าชื่อ รูปแบบ และความแรงในใบสั่งระบุครบหรือยัง',refs:[WHO]},
  {hn:'02657',name:'ธารา สีคราม',age:26,reason:'จามและน้ำมูกไหลจากภูมิแพ้',lines:[allergy()],
    findings:[],why:'HN ตรงกับเวชระเบียน มีประวัติแพ้ยาให้ตรวจสอบ ใบสั่งระบุชื่อยา ความแรง วิธีใช้ จำนวน และลายเซ็นครบ',refs:[WHO,CET]},
  {hn:'02703',name:'ภพ นที',age:44,reason:'คออักเสบ ตรวจพบเชื้อสเตรปกลุ่มเอ',allergies:'Amoxicillin · เคยมีลมพิษหลังได้รับยา',
    lines:[{drug:amox,sig:'รับประทาน 1 แคปซูล วันละ 2 ครั้ง เป็นเวลา 10 วัน',qty:'20 แคปซูล'}],
    findings:[issue(['0-name'],'Amoxicillin ในใบสั่งตรงกับยาที่เคยทำให้เกิดลมพิษตามเวชระเบียน ต้องติดต่อผู้สั่งยาเพื่อทบทวน')],
    tip:'เทียบชื่อยาทุกบรรทัดกับประวัติแพ้ยาในเวชระเบียน',refs:[NICE]},
  {hn:'02718',name:'อรุณ ดอกแก้ว',age:39,reason:'ปวดกล้ามเนื้อเล็กน้อย',lines:[pain(),{...pain(),name:'Acetaminophen'}],
    findings:[issue(['0-name','1-name'],'Paracetamol และ Acetaminophen คือตัวยาเดียวกัน ทั้งสองบรรทัดสั่งใช้สำหรับอาการเดียวกันโดยไม่มีคำสั่งทดแทนกัน จึงต้องทวนรายการซ้ำกับผู้สั่ง')],
    tip:'ตรวจว่าชื่อยาสองบรรทัดนี้หมายถึงตัวยาต่างกันจริงหรือไม่',refs:[FDA]},
  {hn:'02742',name:'พริม สายหมอก',age:35,reason:'ปวดกล้ามเนื้อเล็กน้อย',lines:[pain()],
    findings:[],why:'ข้อมูลผู้ป่วยตรงกับเวชระเบียน ใบสั่งระบุยาเพียงรายการเดียว พร้อมความแรง วิธีใช้ จำนวน และการลงนามครบ',refs:[WHO]},
  {hn:'02764',orderedHN:'02746',name:'วายุ ต้นไผ่',age:27,reason:'ปวดศีรษะเล็กน้อย',lines:[pain()],
    findings:[issue(['hn'],'ใบสั่งระบุ HN SIM-02746 แต่เวชระเบียนของวายุระบุ SIM-02764 จึงต้องยืนยันตัวผู้ป่วยก่อนรับรองเอกสาร')],
    tip:'เทียบเลข HN บนใบสั่งกับเวชระเบียนทีละหลัก',refs:[WHO]},
  {hn:'02788',name:'ริน แสงจันทร์',age:42,reason:'อาการภูมิแพ้และปวดกล้ามเนื้อเล็กน้อย',signed:false,lines:[allergy(),{...pain(),qty:''}],
    findings:[issue(['1-qty'],'ใบสั่ง Paracetamol ขาดจำนวนที่แพทย์สั่งจ่าย'),issue(['signature'],'ใบสั่งกระดาษมีชื่อแพทย์พิมพ์ไว้ แต่ไม่มีลายเซ็นผู้สั่ง')],
    tip:'ทบทวนช่องจำนวนของยาแต่ละรายการและส่วนลงนามท้ายใบสั่ง',refs:[WHO]}
];
export const RX_ORDERS=Object.freeze(rows.map((row,i)=>Object.freeze({
  id:'OP-'+(4101+i),date:'6 ธ.ค. 2569',clinic:'ผู้ป่วยนอก',prescriber:i%2?'พญ. อิงฟ้า เมฆา':'นพ. อธิป พนา',
  allergies:'ซักประวัติแล้ว ไม่พบประวัติแพ้ยา',signed:true,...row
})));
export const FIELDS=Object.freeze({hn:'HN บนใบสั่งยา',signature:'ลายเซ็นผู้สั่งยา',name:'ชื่อยา',strength:'ความแรง',sig:'วิธีใช้',qty:'จำนวนที่สั่ง'});
export function orderFields(order){
  return ['hn',...order.lines.flatMap((_,i)=>['name','strength','sig','qty'].map(field=>i+'-'+field)),'signature'];
}
export function checkMarks(order,marks){
  const marked=new Set(marks);
  const missed=order.findings.filter(f=>!f.fields.some(key=>marked.has(key)));
  const extra=[...marked].filter(key=>!order.findings.some(f=>f.fields.includes(key)));
  return {ok:!missed.length&&!extra.length,missed,extra};
}
