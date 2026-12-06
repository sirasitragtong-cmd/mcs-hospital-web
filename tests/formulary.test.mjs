import test from 'node:test';
import assert from 'node:assert/strict';
import {MEDICINES, FORM_LABELS, medicineById, findMedicines} from '../formulary-data.js';

test('each stocked presentation has a unique ID, strength, form and label source',()=>{
  assert.equal(new Set(MEDICINES.map(m => m.id)).size, MEDICINES.length);
  for (const m of MEDICINES) {
    assert.equal(medicineById(m.id), m);
    assert.ok(FORM_LABELS[m.category] && m.name && m.thai && m.form && m.strength);
    assert.match(m.source, /^https:\/\/(?:ndi\.fda\.moph\.go\.th|dailymed\.nlm\.nih\.gov)\//);
  }
});
test('search indexes Thai and English aliases, strength and form, including Thai numbers',()=>{
  assert.deepEqual(findMedicines('acetaminophen ๕๐๐ มก.').map(m=>m.id), ['paracetamol-500-tablet']);
  assert.deepEqual(findMedicines('อะมอกซิซิลลิน', 'liquid').map(m=>m.id), ['amoxicillin-250-suspension']);
  assert.deepEqual(findMedicines('2.5mg').map(m=>m.id), ['methotrexate-2-5-tablet']);
  assert.deepEqual(findMedicines('25mg'), []);
  assert.equal(findMedicines('').length, MEDICINES.length);
});
