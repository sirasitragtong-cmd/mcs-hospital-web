import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleDraft } from '../clinical-rules.js';
import { makeAssessment,openWork,sealResponse,scoreResponse,plainReport } from '../assessment.js';
function reviewed(){
  const model=sampleDraft();
  model.status='published';model.reviewer='Private reviewer';model.rationale.strength='Private official reason';
  model.order[0].privateHint='do not leak';
  model.critical=[{field:'strength',when:'equals',value:'ป้ายระดับ 2',effect:'fail',reason:'Private critical reason'}];
  return model;
}
test('learner packet contains only whitelisted fields; teacher-only grade survives a JSON file exchange',async()=>{
  const c=reviewed();const p=await makeAssessment(c,'exercise-001');
  const serialized=JSON.stringify(p.work);
  for(const token of ['reviewer','Private','answers','critical','rationale','weights','privateHint','do not leak','"xp"','"rp"'])assert.equal(serialized.includes(token),false,token);
  const imported=await openWork(JSON.parse(serialized));
  const res=await sealResponse(imported,imported.worksheet.seed,'class-demo');
  const score=await scoreResponse(JSON.parse(JSON.stringify(p.master)),JSON.parse(JSON.stringify(res)));
  assert.equal(score.score,80);assert.equal(score.passed,false);assert.equal(score.flags[0].reason,'Private critical reason');
  assert(plainReport(score).includes('class-demo'));assert(plainReport(score).includes('Private official reason'));
  const correct=await sealResponse(imported,imported.worksheet.order);
  assert.equal((await scoreResponse(p.master,correct)).score,100);
});
test('tampered public/private packets, wrong assignment, extra rows fields and unsigned invalid selections are rejected',async()=>{
  const a=await makeAssessment(reviewed(),'set-a'), b=await makeAssessment(reviewed(),'set-b');
  const res=await sealResponse(a.work,a.work.worksheet.seed);
  await assert.rejects(scoreResponse(b.master,res),/คนละชุด/);
  const changed=structuredClone(a.work);changed.worksheet.order[0].qty=5;
  await assert.rejects(openWork(changed),/ไฟล์โจทย์เปลี่ยน/);
  const modified=structuredClone(a.master);modified.case.weights.qty=2;
  await assert.rejects(scoreResponse(modified,res),/เกณฑ์ตรวจ/);
  const invalid=structuredClone(res);invalid.rows[0].qty=-3;
  await assert.rejects(scoreResponse(a.master,invalid));
  const extraneous=structuredClone(a.work);extraneous.worksheet.answers=[];
  await assert.rejects(openWork(extraneous));
  await assert.rejects(openWork(a.master));await assert.rejects(makeAssessment(sampleDraft()));
});
