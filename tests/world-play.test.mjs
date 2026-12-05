import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS,clearSegment,findPath,isWalkable,manualStep,nearRoom} from '../world-play.js';

const door=r=>({x:r.doorX,y:r.doorY});
function traverse(a,b,floor) {
  const steps=findPath(a,b,floor);
  assert.ok(steps.length,`no route on floor ${floor} from ${JSON.stringify(a)} to ${JSON.stringify(b)}`);
  let from=a;
  for(const p of steps){
    assert.ok(clearSegment(from,p,floor));
    for(let i=0;i<=40;i++){
      const ratio=i/40;
      assert.ok(isWalkable({x:from.x+(p.x-from.x)*ratio,y:from.y+(p.y-from.y)*ratio},floor));
    }
    from=p;
  }
  return from;
}

test('every service is reachable on foot from every other station, including both elevator doors',()=>{
  for(const floor of [1,2]){
    for(const a of ROOMS[floor])for(const b of ROOMS[floor]){
      const target=door(b);
      assert.deepEqual(traverse(door(a),target,floor),target);
      assert.equal(nearRoom(target,floor).id,b.id);
    }
  }
  assert.deepEqual(traverse({x:600,y:650},door(ROOMS[1][1]),1),door(ROOMS[1][1]));
});
test('walking cannot cut across booths or the world boundary even for a long manual step',()=>{
  const rx=ROOMS[1].find(r=>r.id==='Pharmacy');
  let p=manualStep(door(rx),0,-450,1);
  assert.ok(isWalkable(p,1));
  assert.ok(p.y>=rx.y+rx.h+9);
  assert.ok(nearRoom(p,1).id==='Pharmacy');
  p=manualStep({x:42,y:674},-450,0,1);
  assert.ok(isWalkable(p,1));assert.ok(p.x>=35);
});
test('routes to the side of a locked wall turn corners, and a tap inside the wall resolves to walkable ground',()=>{
  const a={x:700,y:510},b={x:1100,y:246};
  assert.equal(clearSegment(a,b,1),false);
  assert.deepEqual(traverse(a,b,1),b);
  const r=ROOMS[1].find(x=>x.id==='Pharmacy');
  const end=traverse(a,{x:r.x+31,y:r.y+40},1);
  assert.ok(isWalkable(end,1));assert.notDeepEqual(end,{x:r.x+31,y:r.y+40});
  assert.deepEqual(findPath(a,{x:NaN,y:0},1),[]);
});
