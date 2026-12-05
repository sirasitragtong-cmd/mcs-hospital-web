import test from 'node:test';
import assert from 'node:assert/strict';
import {createEngine} from '../engine.js';
import {currentShift,shiftCase,packetCode,validateShift} from '../shift.js';
import {validateBackup} from '../profile.js';

test('a shift requires the correct folder and a newly completed assigned case before sign-off',()=>{
  let now=10000;const engine=createEngine({now:()=>now});
  const run=(action,p={})=>engine.act('hospitalShift',{number:1,action,...p});
  const read=()=>currentShift(engine.getState());
  assert.equal(read().phase,'ready');
  run('accept');assert.equal(read().phase,'collect');
  assert.throws(()=>run('collect',{code:'RX-XXX'}));
  run('sign');assert.equal(engine.getState().campus.xp,0);
  run('collect',{code:packetCode(1)});now++;run('open');
  const proof={resultId:'attempt-1',caseId:shiftCase(read()),at:now};
  run('review',{...proof,at:now-1});run('review',{...proof,caseId:'different'});assert.equal(read().phase,'consult');
  run('review',proof);assert.equal(read().phase,'handoff');
  run('sign');run('sign');assert.equal(read().phase,'signed');assert.equal(engine.getState().campus.xp,30);
  const restored=validateBackup({format:'mcs-hospital-training-backup',version:1,exportedAt:now,profile:null,workspace:engine.getState()});
  const other=createEngine({now:()=>now});other.restoreState(restored.workspace);
  assert.deepEqual(currentShift(other.getState()),read());
  run('accept');assert.equal(read().number,2);run('collect',{code:packetCode(1)});assert.equal(read().phase,'collect');
});
test('existing profiles can enter a new shift, malformed saved phases are rejected',()=>{
  const state=createEngine({now:()=>15000}).getState();
  assert.equal(currentShift(state).number,1);
  assert.throws(()=>validateShift({...currentShift(state),phase:'signed'}));
  assert.throws(()=>validateShift({...currentShift(state),number:0}));
});