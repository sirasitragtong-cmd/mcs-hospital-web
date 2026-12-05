import test from 'node:test';
import assert from 'node:assert/strict';
import { reviewedCatalog, retireCatalog } from '../authoring.js';
import { sampleDraft } from '../clinical-rules.js';

test('candidate catalogue export preserves past templates and requires a named reviewer',()=>{
  const draft=sampleDraft(),catalog={schema:1,cases:[]};
  assert.throws(()=>reviewedCatalog(catalog,draft,''),/ผู้ตรวจ/);
  const v1=reviewedCatalog(catalog,draft,'Fixture reviewer');
  assert.equal(v1.cases[0].status,'published');
  assert.equal(draft.status,'draft');
  assert.equal(catalog.cases.length,0);
  assert.throws(()=>reviewedCatalog(v1,{...draft,title:'changed'},'Fixture reviewer'),/รุ่นใหม่/);
  const archived=retireCatalog(v1,'triangle-label@1');
  assert.deepEqual(archived.cases,v1.cases);
  assert.deepEqual(archived.archived,['triangle-label@1']);
  const v2=reviewedCatalog(archived,{...draft,version:2},'Reviewer two');
  assert.equal(v2.cases.length,2);assert.deepEqual(v2.cases[0],v1.cases[0]);
  assert.equal(v2.cases[1].reviewer,'Reviewer two');assert.deepEqual(v2.archived,archived.archived);
  assert.throws(()=>retireCatalog(v2,'unknown@1'));
});
