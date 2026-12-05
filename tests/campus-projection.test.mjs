import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS} from '../world-play.js';
import {buildingMatrix,groundPoint,projectPoint,roomAtScene,transformPoint} from '../campus-projection.js';

test('taps round-trip between campus streets and the angled view',()=>{
  for(const x of [35,260,600,1165])for(const y of [40,323,680]){
    const p=groundPoint(projectPoint({x,y}));
    assert.ok(Math.abs(p.x-x)<1e-8 && Math.abs(p.y-y)<1e-8);
  }
});
test('every department sign targets its own room and service desks stay anchored',()=>{
  for(const rooms of Object.values(ROOMS))for(const room of rooms){
    const matrix=buildingMatrix(room);
    const sign={x:room.x+room.w*.55,y:room.y+room.h*.31};
    assert.equal(roomAtScene(rooms,transformPoint(matrix,sign))?.id,room.id);
    const desk={x:room.doorX,y:room.y+room.h*.92};
    const actual=transformPoint(matrix,desk),expected=projectPoint(desk);
    assert.ok(Math.hypot(actual.x-expected.x,actual.y-expected.y)<1e-8);
  }
});

test('raised department landmarks can be tapped above the roof',()=>{
  for(const id of ['Emergency','Pharmacy','Storage','Dental','Lab']){
    const room=Object.values(ROOMS).flat().find(r=>r.id===id);
    const landmark={x:room.x+room.w*.19,y:room.y-room.h*.19};
    assert.equal(roomAtScene(ROOMS[room.floor],transformPoint(buildingMatrix(room),landmark))?.id,id);
  }
});
