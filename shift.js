// Sequence of sourced cases assigned in the hospital. The packet code belongs to the training file.
const cases=['amoxicillin-volume','discharge-anticoagulants','otc-double-ingredient','oxycodone-cabinet','methotrexate-day','posaconazole-form','rivastigmine-handover','insulin-pen-round','alendronate-morning','clarithromycin-statin'];
const phases=['ready','collect','carry','consult','handoff','signed'];
export const initialShift=()=>({number:1,phase:'ready',consultAt:0,resultId:''});
export const currentShift=state=>state.shift||initialShift();
export const shiftCase=shift=>cases[(shift.number-1)%cases.length];
export const shiftTarget=shift=>({ready:'Registration',collect:'Storage',carry:'Pharmacy',consult:'Pharmacy',handoff:'Registration',signed:'Registration'})[shift.phase];
export const packetCode=number=>'RX-'+String(100+(number*37)%899);
export const shiftReward=shift=>shift.number<=cases.length?30:0;
export function validateShift(raw){
  if(!raw||!Number.isSafeInteger(raw.number)||raw.number<1||raw.number>1000000||!phases.includes(raw.phase)||
    !Number.isSafeInteger(raw.consultAt)||raw.consultAt<0||typeof raw.resultId!=='string'||
    ((raw.phase==='signed'||raw.phase==='handoff')?!/^[\w-]{1,64}$/.test(raw.resultId):raw.resultId!=='')||
    (['consult','handoff','signed'].includes(raw.phase)?raw.consultAt<=0:raw.consultAt!==0))throw Error('ข้อมูลเวรโรงพยาบาลไม่ถูกต้อง');
  return {number:raw.number,phase:raw.phase,consultAt:raw.consultAt,resultId:raw.resultId};
}
export function advanceShift(state,p,now){
  const shift=currentShift(state);
  if(p.number!==shift.number)return false;
  switch(p.action){
    case 'accept':
      if(!['ready','signed'].includes(shift.phase))return false;
      state.shift={...initialShift(),number:shift.number+Number(shift.phase==='signed'),phase:'collect'};break;
    case 'collect':
      if(shift.phase!=='collect')return false;
      if(p.code!==packetCode(shift.number))throw Error('รหัสบนสันแฟ้มไม่ตรงกับใบเบิก ลองดูหมายเลขอีกครั้ง');
      state.shift={...shift,phase:'carry'};break;
    case 'open':
      if(shift.phase!=='carry')return false;
      state.shift={...shift,phase:'consult',consultAt:now};break;
    case 'review':
      if(shift.phase!=='consult'||p.caseId!==shiftCase(shift)||!Number.isFinite(p.at)||p.at<shift.consultAt||!(/^[\w-]{1,64}$/.test(p.resultId||'')))return false;
      state.shift={...shift,phase:'handoff',resultId:p.resultId};break;
    case 'sign':
      if(shift.phase!=='handoff')return false;
      state.campus.xp+=shiftReward(shift);
      state.shift={...shift,phase:'signed'};break;
    default:throw Error('ไม่พบขั้นตอนนี้ในเวร');
  }
  return true;
}