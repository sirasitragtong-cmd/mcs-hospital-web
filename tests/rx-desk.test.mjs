import test from 'node:test';
import assert from 'node:assert/strict';
import {RX_ORDERS,checkMarks,orderFields} from '../rx-orders.js';
import {medicineById} from '../formulary-data.js';
import {readDeskProgress} from '../rx-desk.js';

test('every prescription references products on the formulary and annotates real source fields',()=>{
  for(const order of RX_ORDERS){
    for(const line of order.lines)assert.ok(medicineById(line.drug),line.drug);
    const fields=orderFields(order),expected=order.findings.map(f=>f.fields[0]);
    for(const group of order.findings)for(const key of group.fields)assert.ok(fields.includes(key));
    assert.equal(checkMarks(order,expected).ok,true);
    assert.equal(checkMarks(order,[]).ok,order.findings.length===0);
  }
});
test('either duplicate can be marked, while unrelated and incomplete annotations require revision',()=>{
  const duplicate=RX_ORDERS.find(o=>o.id==='OP-4104');
  for(const marks of [['0-name'],['1-name'],['0-name','1-name']])assert.equal(checkMarks(duplicate,marks).ok,true);
  const multiple=RX_ORDERS.find(o=>o.id==='OP-4107');
  assert.equal(checkMarks(multiple,['signature']).ok,false);
  assert.equal(checkMarks(multiple,['signature','1-qty','0-name']).ok,false);
  assert.equal(checkMarks(multiple,['1-qty','signature']).ok,true);
});
test('a restored desk keeps valid marks and rechecks completed decisions',()=>{
  const progress=readDeskProgress({current:'OP-4103',orders:{
    'OP-4101':{marks:['0-strength','0-strength','obsolete'],reviewed:true},
    'OP-4102':{marks:[],reviewed:true},'OP-4103':{marks:[],reviewed:true},
    'bogus':{marks:[],reviewed:true}
  }});
  assert.equal(progress.current,'OP-4103');
  assert.deepEqual(progress.orders['OP-4101'],{marks:['0-strength'],reviewed:true});
  assert.equal(progress.orders['OP-4102'].reviewed,true);
  assert.equal(progress.orders['OP-4103'].reviewed,false);
  assert.equal(progress.orders.bogus,undefined);
});
