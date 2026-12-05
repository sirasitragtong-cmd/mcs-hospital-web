import test from 'node:test';
import assert from 'node:assert/strict';

const records=new Map();
let rejectOnce;
const storage={
  getItem(key){return records.get(key)??null;},
  setItem(key,value){
    if(key===rejectOnce){rejectOnce=null;throw new Error('Storage quota');}
    records.set(key,value);
  },
  removeItem(key){records.delete(key);},
};
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:storage});
const {makeBackup,applyBackup,validateBackup}=await import('../profile.js');
const {restoreState,getState,setMode}=await import('../engine.js');
const {PRACTICE_STORAGE_KEY,exportPracticeProgress,restorePracticeProgress}=await import('../practice.js');
const {clinicalForRestore}=await import('../clinical-backup.js');
const workspaceKey='mcs-hospital-workspace-v1';
const profileKey='mcs-hospital-profile-v1';
const progress={
  version:1,
  drafts:{'case-a':{id:'draft-a',caseId:'case-a',revision:'abcd1234',answers:[1,null],index:1,phase:'answer',updated:1}},
  history:[{id:'result-a',caseId:'case-a',revision:'abcd1234',answers:[1,0],title:'ฝึกเภสัชกรรม',correct:2,at:1}],
  stats:{'case-a':{attempts:1,best:100,sum:100}},
};
const empty={version:1,drafts:{},history:[],stats:{}};
function seed(){
  records.clear();rejectOnce=null;setMode('device');
  restoreState(getState());
  storage.setItem(profileKey,JSON.stringify({version:1,name:'เดิม',createdAt:11}));
  restorePracticeProgress(progress);
  return makeBackup();
}

test('portable profile restores saved questions, answers, recent results and totals after a device transfer',async()=>{
  const backup=JSON.parse(JSON.stringify(seed()));
  assert.deepEqual(backup.practice,progress);
  restorePracticeProgress(empty);
  applyBackup(backup,await clinicalForRestore(backup.clinical));
  assert.deepEqual(exportPracticeProgress(),progress);
  assert.deepEqual(JSON.parse(storage.getItem(PRACTICE_STORAGE_KEY)),progress);
  assert.deepEqual(makeBackup().practice,progress);
  const cleared={...backup,practice:empty};
  applyBackup(cleared,await clinicalForRestore(cleared.clinical));
  assert.deepEqual(exportPracticeProgress(),empty);
});

test('older backups leave existing practice progress alone, and invalid supplied fields never replace it',()=>{
  const backup=seed();
  delete backup.clinical;
  delete backup.practice;
  assert.equal(Object.hasOwn(validateBackup(backup),'practice'),false);
  applyBackup(backup);
  assert.deepEqual(exportPracticeProgress(),progress);
  const before=new Map(records);
  for(const practice of [null,[],{...progress,history:[{},{}]}]){
    assert.throws(()=>applyBackup({...backup,practice}));
    assert.deepEqual(records,before);
  }
});

test('failure to store practice restores the previous workspace, profile, clinical state and practice',async()=>{
  const backup=seed(),before=new Map(records);
  backup.profile={name:'ใหม่',createdAt:12};
  backup.workspace.group=backup.workspace.group==='labels'?'inventory':'labels';
  backup.practice=empty;
  rejectOnce=PRACTICE_STORAGE_KEY;
  assert.throws(()=>applyBackup(backup,{state:{attempt:null,awards:{},results:[]}}),/ตรวจพื้นที่จัดเก็บ/);
  assert.deepEqual(records,before);
  assert.deepEqual(exportPracticeProgress(),progress);
  assert.equal(getState().group,JSON.parse(before.get(workspaceKey)).group);
});

test('guest mode cannot overwrite the device profile using a backup',()=>{
  const backup=seed(),before=new Map(records);
  setMode('guest');
  try {
    assert.throws(()=>makeBackup(),/โปรไฟล์ประจำเครื่อง/);
    assert.throws(()=>applyBackup(backup),/โปรไฟล์ประจำเครื่อง/);
    assert.deepEqual(records,before);
  } finally {
    setMode('device');
  }
});
