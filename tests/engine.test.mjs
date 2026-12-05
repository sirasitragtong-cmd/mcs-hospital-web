import test from 'node:test';
import assert from 'node:assert/strict';
import { CASES, campusProgress, createEngine, LIMITS, getMode, setMode, act, getState } from '../engine.js';

function setup() {
  const memory = new Map();
  const storage = { getItem: k => memory.get(k) ?? null, setItem: (k, v) => memory.set(k, v) };
  let clock = Date.UTC(2026, 0, 5, 4);
  let sequence = 0;
  const options = { storage, now: () => clock, makeId: p => p + String(++sequence) };
  return { ...createEngine(options), later: amount => { clock += amount; }, reload: () => createEngine(options) };
}

function fill(engine, caseId) {
  const q = engine.getState().queue.find(x => x.caseId === caseId);
  const worksheet = CASES.find(x => x.id === caseId);
  engine.act('start', { id: q.id });
  engine.act('draft', { rows: worksheet.order });
  return q.id;
}

function approved(engine, lines) {
  const submitted = engine.act('request', { lines }).requests[0];
  assert.equal(submitted.status, 'pending');
  engine.later(LIMITS.delayMs);
  return engine.getState().requests[0];
}

function delivery(engine, id) {
  engine.act('inspect', { id });
  const r = engine.act('correct', { id }).requests[0];
  return Object.fromEntries(r.lines.filter(l => l.approved).map(l => [l.item, l.delivered]));
}

test('queue, editable worksheet, one preliminary check, review/confirm, daily count, reload and replay', () => {
  const engine = setup();
  const entry = engine.getState().queue[0];
  const initial = engine.act('start', { id: entry.id });
  assert.notDeepEqual(initial.active.draft, CASES[0].order);
  assert.throws(() => engine.act('confirm', { id: entry.id }));
  assert.equal(engine.act('precheck').active.checked, true);
  assert.throws(() => engine.act('precheck'));
  assert.throws(() => engine.act('draft', { rows: [{ ...CASES[0].order[0], qty: 0 }] }));
  engine.act('draft', { rows: CASES[0].order });
  engine.act('review');
  assert.throws(() => engine.act('draft', { rows: [] }));
  const done = engine.reload().act('confirm', { id: entry.id });
  assert.equal(done.daily.completed, 1);
  assert.equal(done.history[0].score, 100);
  assert.equal(done.history[0].details.length, 5);
  assert.deepEqual(done.stock, { A: 0, B: 0 });
  assert.deepEqual(engine.act('confirm', { id: entry.id }).ledger, done.ledger);
});

test('a shortage preserves the draft across pause, inspection, rejected receipts, reload, and resume', () => {
  const engine = setup();
  const id = fill(engine, 'quantity');
  assert.throws(() => engine.act('review'), /ขาด 2/);
  assert.throws(() => engine.act('request', { lines: { B: 2 } }), /พักใบงาน/);
  engine.act('pause');
  const request = approved(engine, { B: 2 });
  assert.equal(request.status, 'approved');
  let state = engine.act('inspect', { id: request.id });
  const incorrect = state.requests[0].lines[0].delivered;
  assert.throws(() => engine.act('receive', { id: request.id, lines: { B: incorrect } }), /เจ้าหน้าที่/);
  state = engine.act('correct', { id: request.id });
  const correct = state.requests[0].lines[0].delivered;
  for (const f of ['label', 'strength', 'qty', 'expiry']) {
    assert.throws(() => engine.act('receive', { id: request.id, lines: { B: { ...correct, [f]: 'bad' } } }), /ผลตรวจรับ/);
  }
  assert.equal(engine.getState().stock.B, 0);
  const receipt = { id: request.id, lines: { B: correct } };
  assert.equal(engine.act('receive', receipt).daily.received, 2);
  assert.equal(engine.reload().act('receive', receipt).ledger.length, 1);
  engine.act('resume');
  assert.deepEqual(engine.act('review').active.draft, CASES[1].order);
  const finished = engine.act('confirm', { id });
  assert.equal(finished.history[0].passed, true);
  assert.deepEqual(finished.ledger.map(x => x.delta), [-2, 2]);
  assert.equal(finished.stock.B, 0);
});

test('positive integer checks, partial approvals, capacity, daily quotas and day rollover', () => {
  const engine = setup();
  assert.throws(() => engine.act('request', { lines: { A: -1 } }));
  assert.throws(() => engine.act('request', { lines: { A: 0.1 } }));
  assert.throws(() => engine.act('request', { lines: { B: 0 } }));
  let req = approved(engine, { A: 3, B: 6 });
  assert.equal(req.status, 'partial');
  assert.deepEqual(req.lines.map(l => l.approved), [3, 1]);
  assert.throws(() => engine.act('request', { lines: { A: 1 } }));
  let lines = delivery(engine, req.id);
  engine.act('receive', { id: req.id, lines });
  assert.throws(() => engine.act('request', { lines: { B: 1 } }), /วินาที/);
  engine.later(LIMITS.cooldownMs);
  req = approved(engine, { B: 4 });
  lines = delivery(engine, req.id);
  engine.act('receive', { id: req.id, lines });
  engine.later(LIMITS.cooldownMs);
  req = approved(engine, { A: 1 });
  assert.equal(req.status, 'rejected');
  assert.throws(() => engine.act('inspect', { id: req.id }));
  engine.later(86400000);
  assert.equal(engine.getState().daily.received, 0);
  assert.equal(approved(engine, { A: 5 }).lines[0].approved, 2);
});

test('grading matches rows irrespective of order and permits a deliberate empty submission', () => {
  const engine = setup();
  const r = approved(engine, { B: 1 });
  engine.act('receive', { id: r.id, lines: delivery(engine, r.id) });
  const id = fill(engine, 'mixed');
  engine.act('draft', { rows: CASES[2].order.slice().reverse() });
  engine.act('review');
  assert.equal(engine.act('confirm', { id }).history[0].score, 100);
  const second = fill(engine, 'label');
  engine.act('draft', { rows: [] });
  engine.act('review');
  const result = engine.act('confirm', { id: second });
  assert.equal(result.history[0].score, 0);
  assert.equal(result.history[0].details[0].actual, '—');
  assert.equal(result.daily.completed, 2);
  const replenished = engine.act('enqueue', { caseId: 'mixed' });
  assert.equal(replenished.queue.at(-1).caseId, 'mixed');
});

test('mission counts can predate acceptance, carry over midnight and never pay twice',()=>{
  const e=setup();
  e.act('visit',{id:'Information'});
  e.act('visit',{id:'Information'});
  e.act('visit',{id:'Pharmacy'});
  e.act('registerMission',{id:'all'});
  assert.equal(e.getState().campus.stats.visits,2);
  e.later(86400000);
  let view=campusProgress(e.reload().getState());
  assert.equal(view.missions.find(m=>m.id==='information').carried,1);
  assert.equal(view.missions.find(m=>m.id==='storage').carried,0);
  view=campusProgress(e.act('claimMission',{id:'all'}));
  assert.equal(view.xp,180);assert.equal(view.rp,45);
  assert.throws(()=>e.act('claimMission',{id:'information'}));
  assert(view.badges.find(b=>b.id==='first_visit').unlocked);
  e.act('visit',{id:'Storage'});
  assert.equal(e.getState().campus.stats.visits,3);
});

test('daily hero includes three worksheets and one receiving transaction, plus expected badge counters',()=>{
  const e=setup();e.act('registerMission',{id:'all'});
  for(const id of ['Information','Pharmacy','Storage'])e.act('visit',{id});
  const r=approved(e,{A:3});
  e.act('receive',{id:r.id,lines:delivery(e,r.id)});
  for(let i=0;i<3;i++){
    if(i)e.act('enqueue',{caseId:'label'});
    const id=fill(e,'label');e.act('review');e.act('confirm',{id});
  }
  const v=campusProgress(e.act('claimMission',{id:'all'}));
  assert.equal(v.stats.receipts,1);assert.equal(v.stats.completedDays,1);
  assert(v.missions.every(m=>m.claimed));
  assert(v.badges.find(b=>b.id==='daily_hero').unlocked);
  assert.equal(v.badges.find(b=>b.id==='case_10').count,3);
});

test('case group, adaptive preference, observed mismatches and restoring settings',()=>{
  const e=setup();
  const id=fill(e,'label');
  e.act('draft',{rows:[]}); e.act('review'); e.act('confirm',{id});
  e.act('setLearningMode',{mode:'adaptive'});
  assert.notEqual(e.act('enqueue',{}).queue.at(-1).caseId,'label');
  e.act('setGroup',{group:'inventory'});
  let restored=e.reload().getState();assert.equal(restored.learning.label.errors.item,1);
  restored=e.restoreState(restored);assert.equal(restored.learningMode,'adaptive');
  assert.equal(e.act('enqueue',{}).queue.at(-1).caseId,'quantity');
  e.act('setLearningMode',{mode:'random'});
  assert.equal(e.act('enqueue',{}).queue.at(-1).caseId,'quantity');
  const prior=e.getState();assert.throws(()=>e.restoreState({bad:true}));assert.deepEqual(e.getState(),prior);
});

test('guest changes never replace device progression and leaving Guest clears it',()=>{
  assert.equal(getMode(),'device');
  act('visit',{id:'Lab'});
  setMode('guest');assert.equal(getState().campus.visits.Lab,undefined);
  act('visit',{id:'Ward'});
  setMode('device');assert.equal(getState().campus.visits.Lab,true);assert.equal(getState().campus.visits.Ward,undefined);
  setMode('guest');assert.equal(getState().campus.visits.Ward,undefined);setMode('device');
});
