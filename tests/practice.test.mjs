import test from 'node:test';
import assert from 'node:assert/strict';
import {createPracticeModel,checkPracticeCase,cleanPracticeProgress} from '../practice.js';
import {getMode,setMode} from '../engine.js';
import {restorePracticeProgress,exportPracticeProgress,getPracticeSummary} from '../practice.js';

const item={id:'training-a',title:'ใบงาน ก',category:'การตรวจรายการ',level:'พื้นฐาน',minutes:3,
  kind:'simulation',setting:'จุดฝึก',brief:'ทบทวนรายการบนใบงาน',context:[{label:'ใบงาน',value:'ตัวอย่าง'}],
  steps:[{prompt:'เลือกหนึ่ง',options:['ก','ข','ค'],answer:1,rationale:'อ้างอิงเอกสารฝึก',sourceIndices:[0]},
    {prompt:'เลือกสอง',options:['ก','ข'],answer:0,rationale:'อ้างอิงเงื่อนไขบนใบงาน'}],
  sources:[{title:'เอกสาร',url:'https://example.org/source',section:'บทฝึก'}]};
function setup(){
  const items=new Map(),storage={getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v)};
  let seq=0;
  return {db:createPracticeModel({storage,now:()=>100,makeId:()=>'run-'+(++seq)}),storage};
}
function complete(model,c,answers){
  const id=model.act('start',c).drafts[c.id].id;
  answers.forEach((choice,index)=>{
    if(index)model.act('move',c,{id,index});
    model.act('answer',c,{id,index,choice});
  });
  model.act('review',c,{id});
  return {id,state:model.act('submit',c,{id})};
}
test('catalog schema validates choices, answer indices, provenance and secure source URLs',()=>{
  assert.equal(checkPracticeCase(item),item);
  for(const change of [
    c=>{c.steps[0].answer=7},c=>{c.steps[0].sourceIndices=[2]},c=>{c.sources[0].url='javascript:alert(1)'},c=>{c.steps[0].options=['ก','ก']},
  ]){
    const c=structuredClone(item);change(c);assert.throws(()=>checkPracticeCase(c));
  }
});
test('attempt can resume and edit before submission; duplicate submission gives one result',()=>{
  const {db,storage}=setup(),c=item;
  let state=db.act('start',c);const id=state.drafts[c.id].id;
  assert.equal(db.act('start',c).drafts[c.id].id,id);
  assert.throws(()=>db.act('review',c,{id}));assert.throws(()=>db.act('answer',c,{id,index:0,choice:6}));
  db.act('answer',c,{id,index:0,choice:2});db.act('move',c,{id,index:1});db.act('answer',c,{id,index:1,choice:0});
  const reopened=createPracticeModel({storage});
  assert.deepEqual(reopened.read().drafts[c.id].answers,[2,0]);
  assert.throws(()=>reopened.act('submit',c,{id}));
  reopened.act('review',c,{id});assert.throws(()=>reopened.act('answer',c,{id,index:1,choice:1}));
  reopened.act('move',c,{id,index:0});reopened.act('answer',c,{id,index:0,choice:1});reopened.act('review',c,{id});
  state=reopened.act('submit',c,{id});
  assert.equal(state.history[0].correct,2);assert.equal(state.stats[c.id].attempts,1);assert.equal(state.drafts[c.id],undefined);
  assert.deepEqual(reopened.act('submit',c,{id}),state);
});
test('catalog revision prevents scoring stale drafts; bounded history retains independent totals',()=>{
  const {db}=setup();const c=structuredClone(item);
  const old=db.act('start',c).drafts[c.id].id;
  c.steps[0].answer=2;
  assert.throws(()=>db.act('answer',c,{id:old,index:0,choice:1}));
  for(let i=0;i<11;i++)complete(db,c,[i%3,0]);
  const s=db.read();assert.equal(s.history.length,10);assert.equal(s.stats[c.id].attempts,11);assert.equal(s.stats[c.id].best,100);
});
test('portable progress sanitizes state and rejects unsafe keys, malformed answer arrays and repeated history IDs',()=>{
  const {db}=setup();const {state}=complete(db,item,[0,1]);const portable=structuredClone(state);
  portable.unused={secret:'deleted'};portable.history[0].rationale='injected';portable.history[0].sources=[{url:'javascript:alert(1)'}];
  assert.deepEqual(cleanPracticeProgress(portable),state);
  assert.equal(cleanPracticeProgress(null).history.length,0);
  const duplicate=structuredClone(state);duplicate.history.push(duplicate.history[0]);assert.throws(()=>cleanPracticeProgress(duplicate));
  const bad=structuredClone(state);bad.stats.constructor=Object.values(bad.stats)[0];assert.throws(()=>cleanPracticeProgress(bad));
  const bounds=structuredClone(state);bounds.history[0].answers[0]=100;assert.throws(()=>cleanPracticeProgress(bounds));
  const target=createPracticeModel();target.restore(state);assert.deepEqual(target.read(),state);
});
test('imported draft with a mismatched number of questions or choices restarts safely',()=>{
  const {db}=setup();
  for(const answers of [[null,null,null],[7,null]]){
    const s=db.act('start',item),a=s.drafts[item.id];a.answers=answers;a.index=answers.length-1;
    db.restore(s);
    assert.throws(()=>db.act('move',item,{id:a.id,index:0}));
    const fresh=db.act('start',item).drafts[item.id];
    assert.notEqual(fresh.id,a.id);assert.deepEqual(fresh.answers,[null,null]);assert.equal(fresh.index,0);
  }
});
test('summary isolates guest and device; guest state never changes export of device profile',()=>{
  const originalMode=getMode(),orig=exportPracticeProgress();
  try{
    setMode('device');const {db}=setup();complete(db,item,[1,0]);restorePracticeProgress(db.read());
    const device=getPracticeSummary();assert.equal(device.completed,1);assert.equal(device.bestScore,100);
    setMode('guest');restorePracticeProgress(null);assert.equal(getPracticeSummary().completed,0);
    setMode('device');assert.deepEqual(getPracticeSummary(),device);
  }finally{setMode(originalMode);restorePracticeProgress(orig)}
});
