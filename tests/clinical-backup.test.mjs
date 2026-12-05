import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanClinical,clinicalForRestore} from '../clinical-backup.js';
import {sampleDraft,markCase} from '../clinical-rules.js';

const blank=()=>({attempt:null,awards:{},results:[]});
const published=()=>({...sampleDraft(),id:'reviewed-example',version:2,status:'published',reviewer:'Example reviewer',xp:8,rp:3});
const attempt=(c,source)=>({id:'attempt-1',case:c,source,rows:c.seed,phase:'review',checked:true,feedback:'ควรทบทวนรายการ'});
const result=c=>({...markCase(c,c.order),source:'official',title:c.title,group:c.group,id:'result-1',caseId:c.id,
  version:c.version,at:Date.now(),xp:8,rp:3});
test('portable official worksheet excludes supplied answer keys and resolves only against active published version',async()=>{
  const c=published();const fake={...c,reviewer:'Injected',answers:[],rationale:{},title:'Not deployed'};
  const s={...blank(),attempt:attempt(fake,'official')};
  const portable=cleanClinical(s);
  assert.equal(portable.attempt.template,undefined);assert.equal(portable.attempt.case,undefined);
  const prepared=await clinicalForRestore(portable,async()=>[c]);
  assert.deepEqual(prepared.state.attempt.case,c);assert.deepEqual(prepared.state.attempt.rows,c.seed);
  const missing=await clinicalForRestore(portable,async()=>[{...c,version:3}]);
  assert.equal(missing.state.attempt,null);assert.equal(missing.messages.length,1);
});
test('backup archive keeps scores and details, protects award values and identifiers',async()=>{
  const c=published();
  const r=result(c);
  const payload={...blank(),awards:{[c.id]:{xp:800,rp:300}},results:[r]};
  const restored=await clinicalForRestore(payload,async()=>[c]);
  assert.deepEqual(restored.state.awards,{});
  assert.equal(restored.state.results[0].source,'imported');
  assert.equal(restored.state.results[0].xp,0);
  assert.deepEqual(restored.state.results[0].recordedReward,{xp:8,rp:3});
  assert.equal(restored.state.results[0].score,r.score);assert.deepEqual(restored.state.results[0].details,r.details);
  assert.throws(()=>cleanClinical({...payload,results:[{...r,passed:false}]}));
  assert.throws(()=>cleanClinical({...payload,results:[{...r,score:Infinity}]}));
  assert.throws(()=>cleanClinical({...payload,results:[{...r,details:[{...r.details[0],actual:null}]}]}));
});
test('sample is canonical and unpublished previews cannot grant clinical rewards or leak private author metadata',async()=>{
  const c=published();
  const local=await clinicalForRestore({...blank(),attempt:attempt({...c,privateNotes:'not part of exercise'},'local')});
  assert.equal(local.state.attempt.case.status,'draft');assert.equal(local.state.attempt.case.xp,0);
  assert.equal(local.state.attempt.case.privateNotes,undefined);assert.equal(local.state.attempt.case.reviewer,'');
  const sample=sampleDraft();
  const demo=await clinicalForRestore({...blank(),attempt:attempt({...sample,title:'changed'},'demo')});
  assert.deepEqual(demo.state.attempt.case,sample);
  assert.throws(()=>cleanClinical({...blank(),attempt:{...attempt(c,'local'),rows:[{...c.seed[0],qty:-5}]}}));
});
