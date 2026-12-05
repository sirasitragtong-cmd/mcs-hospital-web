import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkPracticeCase,cleanPracticeProgress,createPracticeModel,parseQuantity} from '../practice.js';

const bank=JSON.parse(readFileSync(new URL('../data/practice-cases.json',import.meta.url),'utf8'));
const worksheet=checkPracticeCase(bank.find(c=>c.id==='amoxicillin-volume'));

function finish(model,id){
  model.act('move',worksheet,{id,index:1});
  model.act('answer',worksheet,{id,index:1,choice:worksheet.steps[1].answer});
  model.act('review',worksheet,{id});
  return model.act('submit',worksheet,{id});
}

test('decimal volumes accept Thai and Arabic numerals with optional trailing zeroes',()=>{
  for(const raw of ['๗.๕๐','7.50','7.5',' 7.500 '])assert.equal(parseQuantity(raw),7.5);
  for(const raw of ['','7.5 mL','7,5','NaN','Infinity','-7.5','1e3','๗..๕',null])assert.equal(parseQuantity(raw),null);
});

test('free-entry calculation preserves the typed quantity through review, portable backups and retry',()=>{
  let seq=0;
  const model=createPracticeModel({makeId:()=>'run-'+(++seq)});
  for(const [raw,score] of [['2.37',1],['๗.๕๐',2],['7.50',2]]){
    const id=model.act('start',worksheet).drafts[worksheet.id].id;
    const snapshot=model.act('quantity',worksheet,{id,index:0,raw});
    assert.equal(snapshot.drafts[worksheet.id].quantities[0],raw);
    const roundTrip=createPracticeModel();
    roundTrip.restore(cleanPracticeProgress(snapshot));
    const saved=finish(roundTrip,id);
    assert.equal(saved.history[0].correct,score);
    assert.equal(saved.history[0].quantities[0],raw);
    model.restore(cleanPracticeProgress(saved));
  }
  assert.deepEqual(model.read().stats[worksheet.id],{attempts:3,best:100,sum:250});
});

test('clearing a number blocks grading and invalid imports cannot smuggle markup as a quantity',()=>{
  const model=createPracticeModel();
  const id=model.act('start',worksheet).drafts[worksheet.id].id;
  const valid=model.act('quantity',worksheet,{id,index:0,raw:'7.5'});
  const bad=structuredClone(valid);bad.drafts[worksheet.id].quantities[0]='<script>';
  assert.throws(()=>cleanPracticeProgress(bad));
  model.act('quantity',worksheet,{id,index:0,raw:''});
  assert.throws(()=>finish(model,id));
});

test('a draft from the previous multiple-choice widget resumes with its original selection',()=>{
  const old=structuredClone(worksheet);delete old.steps[0].inputUnit;
  const model=createPracticeModel(),id=model.act('start',old).drafts[old.id].id;
  model.act('answer',old,{id,index:0,choice:old.steps[0].answer});
  assert.equal(model.act('start',worksheet).drafts[worksheet.id].id,id);
  assert.equal(finish(model,id).history[0].correct,2);
});
