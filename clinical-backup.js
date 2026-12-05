import {checkCase,checkRows,fields,names,sampleDraft} from './clinical-rules.js';
import {getPublishedCases} from './library.js';

export const CLINICAL_KEY='mcs-clinical-work-v1';
const fail=()=>{throw new Error('ข้อมูลใบงานคลินิกในไฟล์สำรองไม่ถูกต้อง')};
const must=(ok,value)=>{if(!ok)fail();return value};
const obj=v=>must(v && Object.getPrototypeOf(v)===Object.prototype,v);
const integer=(v,min,max)=>must(Number.isSafeInteger(v)&&v>=min&&v<=max,v);
const str=(v,max)=>must(typeof v==='string'&&v.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(v),v);
const bool=v=>must(typeof v==='boolean',v);
const one=(v,variants)=>must(variants.includes(v),v);
const list=(v,max,parse)=>must(Array.isArray(v)&&v.length<=max,v).map(parse);
const token=v=>must(typeof v==='string'&&/^[a-z0-9][a-z0-9._-]{0,47}$/i.test(v),v);
const ident=v=>must(typeof v==='string'&&/^[a-z0-9-]{1,96}$/i.test(v),v);
const version=v=>integer(v,1,99999);
const each=(keys,get)=>Object.fromEntries(keys.map(k=>[k,get(k)]));
const shortFields=fields.filter(f=>f!=='qty');
function row(raw) {
  const r=obj(raw);
  return each(fields,k=>k==='qty'?integer(r[k],1,999):str(r[k],100));
}
const rows=raw=>list(raw,8,row);
function localTemplate(raw) {
  const c=obj(raw);
  // A portable author preview is always an unpublished exercise and carries no reward.
  const result={id:token(c.id),version:version(c.version),status:'draft',reviewer:'',xp:0,rp:0,
    title:str(c.title,180),group:str(c.group,180),profile:str(c.profile,1200),
    choices:each(shortFields,k=>list(obj(c.choices)[k],50,v=>str(v,100))),
    order:rows(c.order),seed:rows(c.seed),answers:list(c.answers,12,rows),
    weights:each(fields,k=>integer(obj(c.weights)[k],1,100)),rationale:{},
    critical:list(c.critical,20,rawRule=>{
      const r=obj(rawRule),f=one(r.field,fields),when=one(r.when,['equals','missing-item']),effect=one(r.effect,['warn','deduct','fail']);
      const val=f==='qty'&&when==='equals'?integer(r.value,1,999):str(r.value,100);
      const rule={when,field:f,effect,value:val,reason:str(r.reason,600)};
      if(effect==='deduct')rule.points=integer(r.points,1,100);
      return rule;
    })};
  for(const k of fields)if(c.rationale?.[k]!=null)result.rationale[k]=str(c.rationale[k],600);
  return checkCase(result);
}
function portableAttempt(raw) {
  if(raw==null)return null;
  const a=obj(raw),source=one(a.source,['demo','local','official']);
  const caseId=token(a.caseId??a.case?.id),caseVersion=version(a.caseVersion??a.case?.version);
  const result={id:ident(a.id),source,caseId,caseVersion,rows:rows(a.rows),checked:bool(a.checked),phase:one(a.phase,['edit','review']),
    feedback:one(a.feedback,['','รายการสอดคล้องกับต้นฉบับ','ควรทบทวนรายการ'])};
  if(!result.checked && result.feedback)fail();
  let template;
  if(source==='local'){
    template=localTemplate(a.template??a.case);
    result.template=template;
  }else if(source==='demo')template=sampleDraft();
  if(template){must(template.id===caseId&&template.version===caseVersion,true);checkRows(template,result.rows)}
  return result;
}
function resultEntry(raw) {
  const r=obj(raw),src=one(r.source,['official','demo','local','imported']);
  const flags=list(r.flags,20,v=>{
    const f=obj(v),effect=one(f.effect,['warn','deduct','fail']);
    return {effect,points:effect==='deduct'?integer(f.points,1,100):integer(f.points,0,0),reason:str(f.reason,600)};
  });
  const score=must(Number.isFinite(r.score)&&r.score>=0&&r.score<=100&&Math.abs(Math.round(r.score*10)-r.score*10)<1e-7,r.score);
  const details=list(r.details,80,v=>{
    const d=obj(v),field=one(d.field,Object.values(names));
    const value=x=>field===names.qty&&x!=='—'?integer(x,1,999):str(x,100);
    const detail={line:d.line==='เกิน'?'เกิน':integer(d.line,1,8),field,actual:value(d.actual),expected:value(d.expected),match:bool(d.match),reason:str(d.reason,600)};
    if(detail.match&&detail.actual!==detail.expected)fail();
    return detail;
  });
  if(bool(r.passed)!==(score>=80&&!flags.some(f=>f.effect==='fail')))fail();
  const result={id:ident(r.id),caseId:token(r.caseId),version:version(r.version),title:str(r.title,180),group:str(r.group,180),source:src,
    at:integer(r.at,0,253402300799999),score,passed:r.passed,flags,details,
    xp:integer(r.xp,0,10000),rp:integer(r.rp,0,10000)};
  if(src==='imported' && r.recordedReward!=null){
    const a=obj(r.recordedReward);result.recordedReward={xp:integer(a.xp,0,10000),rp:integer(a.rp,0,10000)};
  }
  return result;
}
export function cleanClinical(raw) {
  const s=obj(raw),results=list(s.results,10,resultEntry),awards=obj(s.awards);
  if(new Set(results.map(r=>r.id)).size!==results.length||Object.keys(awards).length>512)fail();
  const attempt=portableAttempt(s.attempt);
  if(attempt&&results.some(r=>r.id===attempt.id))fail();
  const normalized={attempt,results,awards:Object.fromEntries(Object.entries(awards).map(([id,v])=>{
    const a=obj(v);
    return [token(id),{xp:integer(a.xp,0,10000),rp:integer(a.rp,0,10000)}];
  }))};
  if(s.skippedAttempt==='invalid-draft')normalized.skippedAttempt=s.skippedAttempt;
  return normalized;
}
export function clinicalForExport() {
  const raw=localStorage.getItem(CLINICAL_KEY);
  if(!raw)return {attempt:null,results:[],awards:{}};
  const s=obj(JSON.parse(raw));let attempt;
  try{attempt=portableAttempt(s.attempt)}
  catch {return cleanClinical({...s,attempt:null,skippedAttempt:'invalid-draft'})}
  return cleanClinical({...s,attempt});
}
export async function clinicalForRestore(input, loadCatalog=getPublishedCases) {
  const s=cleanClinical(input);
  let published=[];
  const needsCatalog=s.attempt?.source==='official'||Object.keys(s.awards).length>0;
  if(needsCatalog){
    try{published=(await loadCatalog()).map(c=>checkCase(c,true))}
    catch{/* A backup can still restore local exercises when the deployed catalog is unavailable. */}
  }
  const bank=new Map(published.map(c=>[c.id,c])),messages=[];
  let attempt=null;
  if(s.attempt){
    const a=s.attempt, c=a.source==='demo'?sampleDraft():a.source==='local'?a.template:bank.get(a.caseId);
    let usable=!!c&&c.version===a.caseVersion;
    if(usable){try{checkRows(c,a.rows)}catch{usable=false}}
    if(usable)attempt={id:a.id,source:a.source,case:c,rows:a.rows,checked:a.checked,phase:a.phase,feedback:a.feedback};
    else messages.push('ใบงานที่พักไว้ไม่ตรงกับแม่แบบที่เผยแพร่บนเว็บนี้ กรุณาเลือกใบงานจากคลังใหม่');
  }
  if(s.skippedAttempt)messages.push('ใบงานเดิมที่กรอกไม่ครบถูกข้าม');
  const results=s.results.map(r=>{
    const record={...r,source:r.source==='official'?'imported':r.source,xp:0,rp:0};
    if(r.source==='official'&&(r.xp||r.rp))record.recordedReward={xp:r.xp,rp:r.rp};
    return record;
  });
  // The file is learner-controlled. Keep the claim receipt, but derive its value only from the deployed catalog.
  const awards=Object.fromEntries(Object.entries(s.awards).flatMap(([id,claim])=>{
    const c=bank.get(id);
    return c&&c.xp===claim.xp&&c.rp===claim.rp?[[id,{xp:c.xp,rp:c.rp}]]:[];
  }));
  return {state:{attempt,results,awards},messages};
}
