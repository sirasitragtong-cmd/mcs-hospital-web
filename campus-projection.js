// Logical floor coordinates stay fixed for saves, collisions and cross-floor routes.
export const VIEW_WIDTH=1790;
export const VIEW_HEIGHT=865;
export const GROUND=Object.freeze([.98,.24,-.76,.66,580,65]);

export function transformPoint([a,b,c,d,e,f],p){
  return {x:a*p.x+c*p.y+e,y:b*p.x+d*p.y+f};
}
export function inversePoint([a,b,c,d,e,f],p){
  const det=a*d-b*c,x=p.x-e,y=p.y-f;
  return {x:(d*x-c*y)/det,y:(a*y-b*x)/det};
}
export const projectPoint=p=>transformPoint(GROUND,p);
export const groundPoint=p=>inversePoint(GROUND,p);

// Front counters and staff share an anchor. Keep vertical walls upright while the street slopes.
export function buildingMatrix(room){
  const x=room.x+room.w/2,y=room.y+room.h*.92;
  const anchor=projectPoint({x,y});
  const a=.96,b=.235,c=-.06,d=1.02;
  return [a,b,c,d,anchor.x-a*x-c*y,anchor.y-b*x-d*y];
}
const roofLandmarks=new Set(['Emergency','Registration','Treatment','Pharmacy','Information','OPD','Ward','Lab','Storage','Meeting','Dental']);
export function roomAtScene(rooms,p){
  // The nearest façade is painted last, so it also receives the first tap.
  const byDepth=[...rooms].sort((a,b)=>projectPoint({x:b.doorX,y:b.doorY}).y-projectPoint({x:a.doorX,y:a.doorY}).y);
  return byDepth.find(room=>{
    const q=inversePoint(buildingMatrix(room),p);
    const x=(q.x-room.x)/room.w,y=(q.y-room.y)/room.h;
    if(x>=0 && x<=1 && y>=-.065 && y<=1)return true;
    return roofLandmarks.has(room.id) && Math.hypot((x-.19)/.15,(y+.12)/.31)<=1;
  });
}
