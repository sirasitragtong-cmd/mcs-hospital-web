// Canvas scenery uses the same metre-to-screen coordinates as movement and collisions.
const W = 1200, H = 720;
const ink = '#312f59', trim = '#6075a1';
const rooms = {
  Emergency:['#db5975','#ffe3e4','EMERGENCY','cross'], Treatment:['#549cb2','#daf2f4','TREATMENT','bandage'],
  Registration:['#6a91bb','#deebff','REGISTRATION','clipboard'], Pharmacy:['#418f83','#d8f7e7','PHARMACY','bowl'],
  Information:['#9272ae','#f2e6fc','INFORMATION','info'], Entrance:['#478fab','#e1f5ff','MAIN ENTRANCE','cross'],
  OPD:['#4b92ae','#daedf7','OUTPATIENT','scope'], Ward:['#687ba7','#e5e9ff','INPATIENT WARD','bed'],
  Storage:['#4f9d86','#d8f5e6','DRUG STORAGE','capsule'], Lounge:['#a278a8','#f2e5f3','WAITING LOUNGE','cross'],
  Meeting:['#8786bd','#e9e7fb','MEETING ROOM','people'], Dental:['#4aa4a9','#dcf6f3','DENTAL CLINIC','tooth'],
  Lab:['#8c7fbb','#eae3fb','LABORATORY','flask']
};
const cache = new Map();
// The same solid outlines are used by point-and-click routing and direct controls.
const prop = (kind,x,y,w,h) => Object.freeze({kind,x,y,w,h});
export const SCENERY=Object.freeze({
  1:Object.freeze([
    prop('bench',114,536,96,25),prop('planter',234,529,32,34),prop('bench',286,536,96,25),
    prop('bench',818,536,96,25),prop('planter',934,529,32,34),prop('bench',990,536,96,25),
    prop('glassGarden',76,612,298,39),prop('glassGarden',826,612,298,39),
    prop('blossom',395,619,47,39),prop('blossom',758,619,47,39)
  ]),
  2:Object.freeze([
    prop('planter',452,396,31,32),prop('planter',717,396,31,32),
    prop('bench',486,419,64,21),prop('bench',650,419,64,21),
    prop('atrium',509,524,182,67),prop('glassGarden',115,641,239,26),prop('glassGarden',846,641,239,26)
  ])
});

function shape(c,fill,edge,width=1.7) {
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function box(c,x,y,w,h,fill,edge,r=2,width=1.7) {
  c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));shape(c,fill,edge,width);
}
function oval(c,x,y,rx,ry,fill,edge,width=1.3) {
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);shape(c,fill,edge,width);
}
function poly(c,pts,fill,edge,width=1.5,closed=true) {
  c.beginPath();c.moveTo(pts[0],pts[1]);
  for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  if(closed)c.closePath();
  shape(c,fill,edge,width);
}
function line(c,pts,color,width=1.4) {poly(c,pts,null,color,width,false);}
function grad(c,y,h,top,bottom) {
  const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,top);g.addColorStop(1,bottom);return g;
}
function at(c,x,y,s,draw) {c.save();c.translate(x,y);c.scale(s,s);draw();c.restore();}
function text(c,s,x,y,size,color,weight=680) {
  c.font=weight+' '+size+'px "Noto Thai",Tahoma,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,x,y);
}
function cross(c,x,y,s,fill,edge) {
  const a=s*.32;
  poly(c,[x-a,y-s,x+a,y-s,x+a,y-a,x+s,y-a,x+s,y+a,x+a,y+a,x+a,y+s,x-a,y+s,x-a,y+a,x-s,y+a,x-s,y-a,x-a,y-a],fill,edge,1.4);
}
function emblem(c,icon,x,y,scale=1) {
  at(c,x,y,scale,()=>{
    if(icon==='cross'){cross(c,0,0,7,'#ed6472','#8d465a');return;}
    if(icon==='bowl'){
      line(c,[0,0,6,-8],'#345d68',4);line(c,[0,-1,6,-8],'#a8dbc7',2);
      c.beginPath();c.arc(0,-1,8,0,Math.PI);c.closePath();shape(c,'#6fc09b','#38685c');
      box(c,-8,-2,16,2.6,'#e3ffe9','#427668',1,.8);box(c,-4,6,8,2,'#448a76',null);return;
    }
    if(icon==='clipboard'){box(c,-6,-7,12,15,'#d4e9ff','#48618b');box(c,-3,-9,6,4,'#ffda76','#746284',1,1);line(c,[-3,-1,3,-1],'#5b7c9f');line(c,[-3,3,2,3],'#5b7c9f');return;}
    if(icon==='capsule'||icon==='bandage'){c.rotate(-.72);box(c,-9,-4.4,18,9,'#f9fffb','#4f6786',5);box(c,-8,-3.5,8,7,icon==='capsule'?'#72cda6':'#99cfea',null,3);line(c,[0,-4,0,4],'#536883',1);return;}
    if(icon==='info'){oval(c,0,0,8.3,8.3,'#75b3e6','#455d8a');text(c,'i',0,1,13,'#fff',800);return;}
    if(icon==='bed'){box(c,-8,-1,16,5,'#8fb4e3','#485479');box(c,-7,-4,6,3,'#fff',trim,1,1);line(c,[-8,-6,-8,6],'#485479',2);line(c,[8,-2,8,6],'#485479',2);return;}
    if(icon==='flask'){poly(c,[-3,-7,3,-7,3,-2,8,6,6,8,-7,8,-8,6,-3,-2],'#e8ebfd','#665694');poly(c,[-4,2,4,2,6,6,-6,6],'#ab8bd1');return;}
    if(icon==='tooth'){c.beginPath();c.moveTo(0,-5);c.bezierCurveTo(-13,-12,-9,4,-5,8);c.bezierCurveTo(-2,11,-3,-1,0,1);c.bezierCurveTo(3,0,2,12,5,8);c.bezierCurveTo(11,-2,10,-11,0,-5);shape(c,'#fffefa','#4c9096');return;}
    if(icon==='people'){for(const k of [-4,4]){oval(c,k,3,4.6,3.4,'#9da5e0','#62618e',1);oval(c,k,-3.5,3,3.3,'#c3c7fa','#62618e',1);}return;}
    c.beginPath();c.arc(-2,-2,5,0,Math.PI);c.lineTo(-7,-7);shape(c,null,'#487f94',1.7);line(c,[3,-7,3,-2],'#487f94');line(c,[-2,3,-2,6,3,8,6,4],'#487f94');oval(c,6,2,2,2,'#eafafd','#487f94');
  });
}
function plant(c,x,bottom,s=1) {
  at(c,x,bottom,s,()=>{
    oval(c,2,-1,11,3,'#544a762a');
    poly(c,[-8,-14,8,-14,6,0,-5,0],'#cdc0e6','#61567d',1.2);
    box(c,-9,-15,18,4,'#f7e6fc','#786990',2,1.1);
    line(c,[0,-14,0,-31],'#887451',2);
    const leaves=[[-5,-19,6,5],[-8,-24,6,5],[5,-24,7,6],[2,-30,6,6],[-3,-29,6,6],[0,-35,4,5]];
    for(const [lx,ly,rx,ry] of leaves)oval(c,lx,ly,rx,ry,'#63b979','#40856a',.95);
    oval(c,-3,-30,3.8,3.2,'#b6dd6c');oval(c,3,-33,2.7,3.1,'#d6eb82');oval(c,-7,-24,2.6,2.5,'#a1d363');
  });
}
const flowColors=['#fff3aa','#fbd7e4','#f7a9c8','#fff8db'];
function flower(c,x,y,s,col) {
  for(let k=0;k<5;k++){let a=k*Math.PI*.4;oval(c,x+Math.cos(a)*s*.68,y+Math.sin(a)*s*.64,s*.65,s*.60,col);}
  oval(c,x,y,s*.44,s*.44,'#eeb952');
}
function hedge(c,x,y,w,h,flowers=true) {
  box(c,x+2,y+4,w,h,'#645b893a',null,h*.38);
  box(c,x,y,w,h,'#5ea369','#3e785b',h*.4,1.4);
  for(let i=6;i<w-3;i+=10){
    const n=Math.sin(i*2.51+x*.07),k=y+h*.37+n*2;
    oval(c,x+i,k,6,Math.min(h*.33,5.6),i%3?'#83c56c':'#66b76b');
    oval(c,x+i-1,k-2,3.8,2.7,'#b7dc6f');
    if(flowers&&i%20===6)flower(c,x+i+2,k+1,2.4,flowColors[(i+Math.round(x))%4]);
  }
}
function tree(c,x,y,s,blossom=false) {
  at(c,x,y,s,()=>{
    oval(c,3,1,24,6,'#68588224');
    line(c,[-1,0,0,-27,-10,-38],'#8f715e',6);line(c,[0,-18,11,-31],'#9b775b',4);
    const dark=blossom?'#b470a0':'#498761',mid=blossom?'#e892bd':'#70b766',bright=blossom?'#ffc4df':'#aae07b';
    for(const [lx,ly,r] of [[-16,-31,12],[-7,-43,15],[9,-42,15],[19,-33,12],[3,-32,17],[-5,-51,10]]){
      oval(c,lx,ly,r,r*.83,mid,dark,1.2);oval(c,lx-2,ly-3,r*.75,r*.55,bright);
      if(blossom){flower(c,lx+3,ly-2,2.4,'#fff0f4');flower(c,lx-3,ly+4,2.2,'#ffc0d9');}
    }
  });
}
function glass(c,x,y,w,h) {
  box(c,x,y,w,h,grad(c,y,h,'#428acb','#8bd7ed'),'#516294',2,1.4);
  c.save();c.beginPath();c.rect(x+1,y+1,w-2,h-2);c.clip();
  poly(c,[x+1,y+h*.7,x+w*.38,y,x+w*.53,y,x+w*.06,y+h],'#ffffff60');
  poly(c,[x+w*.55,y+h,x+w,y+h*.12,x+w,y+h*.33,x+w*.72,y+h],'#ffffff52');
  line(c,[x,y+h*.61,x+w,y+h*.61],'#b9dfed',.8);c.restore();
}
function bench(c,x,y,w) {
  oval(c,x+w*.54,y+11,w*.58,6,'#886c9833');
  box(c,x+3,y+4,w,10,'#806f9830',null,4);
  for(const d of [6,w-10])box(c,x+d,y+3,4,13,'#9f8290','#6c5b6d',1,1);
  box(c,x,y-12,w,12,grad(c,y-12,12,'#dbc9ff','#9679bd'),'#675382',3,1.65);
  box(c,x-2,y,w+4,7,'#b799d8','#645078',3,1.45);
  line(c,[x+3,y+1,x+w-3,y+1],'#f7e7ff',1);
  for(const d of [2,w-5]){box(c,x+d,y-4,4.5,9,'#a78965','#795d65',1.3,1);}
}
function gardenBox(c,x,y,w,h) {
  box(c,x+3,y+5,w,h,'#816a8740',null,5);
  poly(c,[x,y+h*.28,x+w,y+h*.28,x+w-3,y+h,x+4,y+h],grad(c,y,h,'#e5e0f3','#a79dc8'),'#655d88',1.5);
  box(c,x-1,y+h*.24,w+2,h*.22,'#edebfa','#9082a7',3,1.1);
  hedge(c,x+3,y,w-6,h*.48);
}
function wallLamp(c,x,y,s=1) {
  at(c,x,y,s,()=>{
    const g=c.createRadialGradient(0,0,1,0,0,13);g.addColorStop(0,'#ffe383b0');g.addColorStop(1,'#ffe38300');
    oval(c,0,0,13,13,g);
    box(c,-3,-8,6,14,'#73616d','#594e68',2,.8);
    box(c,-4,-6,8,10,grad(c,-6,10,'#fff9c3','#ffd263'),'#a67f45',3,.9);box(c,-3.3,-8,6.6,2.4,'#ac8753','#74626c',.5,.6);
  });
}
function glassRail(c,x,y,w,h) {
  box(c,x+3,y+4,w,h,'#8f72953d',null,3);
  box(c,x,y+h*.84,w,h*.21,'#b4aacb','#776c9a',2,1.3);
  const count=Math.max(3,Math.round(w/53));
  for(let i=0;i<count;i++){
    const px=x+i*w/count,pw=w/count;
    glass(c,px+2,y+2,pw-4,h*.68);gardenBox(c,px+3,y+h*.52,pw-6,h*.45);
    box(c,px-2,y+1,6,h*.95,'#d6cae8','#7f759c',1.3,.85);
    box(c,px-3,y,8,3,'#f5f2fb','#9690ac',1,.65);
  }
  box(c,x+w-4,y,6,h,'#dad2e7','#827699',1.4,1);
  line(c,[x,y+2,x+w,y+2],'#eef9ff',1.7);
}
function atrium(c,r) {
  const {x,y,w,h}=r;
  const arch=(dx,dy,fill,edge,width)=>{
    c.beginPath();c.moveTo(x+dx,y+h-2);
    c.bezierCurveTo(x+dx,y-h*.19+dy,x+w-dx,y-h*.19+dy,x+w-dx,y+h-2);
    c.closePath();shape(c,fill,edge,width);
  };
  oval(c,x+w*.5,y+h,w*.51,4,'#75628742');
  arch(0,0,'#cfb481','#775e77',2.4);arch(5,4,'#f8dc96','#a48374',1);
  arch(9,10,grad(c,y,h,'#64a8df','#9bddec'),'#56739a',2.2);
  for(const t of [.25,.5,.75]){
    const topY=y+h*(t===.5?.27:.41);
    line(c,[x+w*t,topY,x+w*t,y+h-4],'#50799f',2);line(c,[x+w*t+2,topY,x+w*t+2,y+h-5],'#d9f5fd',1);
  }
  line(c,[x+5,y+h*.77,x+w-5,y+h*.77],'#628da9',1.8);
  for(const f of [.10,.22,.79,.9]){const by=y+h-2;tree(c,x+w*f,by,.32+(f===.22?.08:0));}
  box(c,x-2,y+h-4,w+4,6,'#d5c7da','#7a708f',2,1.2);
}
function fixedScenery(c,r) {
  const {x,y,w,h}=r;
  if(r.kind==='glassGarden'){glassRail(c,x,y,w,h);return;}
  if(r.kind==='atrium'){atrium(c,r);return;}
  if(r.kind==='bench'){
    c.save();c.translate(x+2,y);c.scale((w-4)/94,h/28);bench(c,0,13,94);c.restore();return;
  }
  gardenBox(c,x,y+h*.46,w,h*.55);
  tree(c,x+w*.49,y+h*.61,w/(r.kind==='blossom'?52:66),r.kind==='blossom');
}
function gardenBorder(c) {
  for (const x of [0,W-32]){
    box(c,x,0,32,H,'#a4cf9b',null,0);
    box(c,x===0?29:x-1,0,4,H,'#d3c5db','#a596ad',1,.7);
    for(let y=25,i=0;y<690;y+=37,i++){
      tree(c,x+15+5*Math.sin(i*9.7),y+24,.49+(i%3)*.1, i%6===0 || i%6===1);
      if(i%4===2){wallLamp(c,x+17,y+13,.72);}
      if(i%3===1)flower(c,x+14,y+25,2.9,'#fff0a8');
    }
  }
  box(c,22,3,W-44,30,'#cbc6e0','#8179a0',4);
  for(let x=32,i=0;x<1140;x+=92,i++){
    if(i%4===2){glass(c,x+3,5,80,19);line(c,[x+41,5,x+41,24],'#f0f6ff',2);}
    else {hedge(c,x+1,3,86,20);for(let b=9;b<85;b+=22)flower(c,x+b,12+((i+b)%6),3.1,b%3?'#ffe979':'#f7a3c0');}
    box(c,x+2,24,83,6,'#d3c8df','#8e84a7',1.4,.8);
  }
  box(c,27,675,1146,22,grad(c,675,22,'#f4e8ee','#c4bddc'),'#a99db6',3);
  for(let x=37;x<1166;x+=105){glass(c,x,665,86,15);hedge(c,x,675,86,17);box(c,x+89,661,11,33,'#ede6f3','#9489aa',2,1.1);}
  for(const x of [52,1147]){tree(c,x,671,.9,true);tree(c,x,82,.72,true);}
}
function floorTiles(c,floor) {
  c.fillStyle=grad(c,0,H,'#efe3d7','#f4dce4');c.fillRect(0,0,W,H);
  for(let row=0,y=0;y<H;y+=28,row++){
    for(let col=-1,x=row%2?-23:0;x<W;x+=47,col++){
      const tint=(row*7+col*13)%9;
      c.fillStyle=tint===1?'#fae7dc':tint===4?'#f0dcd8':tint===6?'#f6dfe3':'#f8e5dd';
      c.fillRect(x,y,46.5,27.3);
      if(tint===2)line(c,[x+5,y+22,x+12,y+23,x+21,y+22],'#eadbd938',.55);
    }
  }
  c.save();c.strokeStyle='#eac77b';c.lineWidth=4;c.setLineDash([11,8]);
  const lanes=floor===1?[[425,478,425,264,777,264,777,478]]:[[430,625,430,221,766,221,766,625]];
  for(const path of lanes)line(c,path,'#efc968',3);c.restore();
  const cy=floor===1?481:450;
  oval(c,600,cy,47,24,'#f9eeea','#d8bfce',2);
  at(c,600,cy,.95,()=>{c.scale(1,.66);cross(c,0,0,15,'#d995a0','#bf818e');});
  gardenBorder(c);
  for(const r of SCENERY[floor])fixedScenery(c,r);
}
function bottle(c,x,y,w=8,h=14,color='#8fcbb6',type=0) {
  if(type===1){box(c,x,y,w,h,'#feefd4','#a39087',1,.8);box(c,x+1,y+2,w-2,Math.max(2,h*.28),color,null,.4);line(c,[x+2,y+h*.73,x+w-2,y+h*.73],'#ada2a3',.65);return;}
  box(c,x+w*.12,y+2,w*.76,h-2,grad(c,y,h,'#fffaf3','#d5e3e1'),'#849095',1.4,.65);
  box(c,x+w*.2,y,w*.6,3,color,'#71838b',.6,.55);box(c,x+w*.15,y+h*.46,w*.7,h*.31,color,null,.4);
}
const labelColors=['#80cfae','#dca0b3','#a7a1df','#8bc6dc','#e8bb82','#b5d183'];
function shelf(c,x,y,w,h,seed=0) {
  box(c,x+2,y+3,w,h,'#81739042',null,2);box(c,x,y,w,h,'#a398b8','#6e6888',2,1.3);
  box(c,x+3,y+3,w-6,h-6,'#e8e3ed',null,1);
  for(let row=0;row<2;row++){
    const bottom=y+(row+1)*(h-3)/2, count=Math.max(3,Math.floor((w-6)/10)),pitch=(w-7)/count;
    for(let j=0;j<count;j++){
      const b=(j*7+row*13+seed)%labelColors.length,bh=Math.min((h-5)/2-3,7+(j*2+row+seed)%6);
      bottle(c,x+4+j*pitch,bottom-bh,pitch*.88,bh,labelColors[b],(seed+j+row)%2);
    }
    box(c,x+1,bottom,w-2,3,'#bcabc5','#857993',.4,.7);
  }
}
function cabinet(c,x,y,w,h,color='#e7ebfa') {
  box(c,x+2,y+3,w,h,'#746a8d35',null,2);
  box(c,x,y,w,h,color,'#7a7894',2,1.25);
  box(c,x-2,y-2,w+4,4,'#f9f3fa','#89809a',2,1);
  for(let i=0;i<2;i++){box(c,x+3+i*(w/2),y+4,w/2-5,h-8,'#eeeff8','#a6a1b2',1,.7);line(c,[x+w*.25+i*w*.5-2,y+7,x+w*.25+i*w*.5+2,y+7],'#88849b',1.2);}
}
function monitor(c,x,y,w=23,h=16,trace=false) {
  box(c,x+w*.46,y+h,2.7,4,'#787791',null,1);box(c,x+w*.25,y+h+3,w*.52,2.5,'#858399','#68617f',1,.7);
  box(c,x,y,w,h,'#777e97','#575775',2,1.1);
  box(c,x+2,y+2,w-4,h-4,trace?'#386978':grad(c,y,h,'#a4dded','#83b6de'),null,1);
  if(trace)line(c,[x+3,y+h*.56,x+w*.27,y+h*.56,x+w*.36,y+h*.32,x+w*.44,y+h*.73,x+w*.54,y+h*.43,x+w*.63,y+h*.55,x+w-3,y+h*.55],'#92efbd',1.2);
  else {line(c,[x+5,y+4,x+w*.8,y+4],'#e9f9ff',1);line(c,[x+5,y+7,x+w*.56,y+7],'#c9ebff',.85);}
}
function bed(c,x,y,w=60,color='#8ac5de') {
  oval(c,x+w*.5,y+15,w*.56,6,'#675d8523');
  for(const d of [4,w-8]){box(c,x+d,y+4,3.5,11,'#a4adc2','#72768b',1,.8);oval(c,x+d+1.5,y+15,2.4,2.3,'#666879');}
  box(c,x,y-9,w,14,'#f0f4f6','#70819b',3,1.5);
  poly(c,[x+1,y-9,x+7,y-19,x+w-2,y-19,x+w,y-9],'#d4e8ed','#8294a3',1.1);
  box(c,x+4,y-15,w*.23,8,'#fffdfa','#b7c7c8',3,.85);
  poly(c,[x+w*.32,y-17,x+w-3,y-17,x+w,y-6,x+w*.29,y-6],color,'#7b97a7',1.1);
  box(c,x+w*.28,y-7,w*.71,8,color,'#7c9aab',1,.9);
  for(const k of [.39,.65,.85])line(c,[x+w*k,y-14,x+w*k-1,y-8,x+w*k+1,y-3],'#f2fcff80',.9);
  line(c,[x+4,y-1,x+w-3,y-1],'#f6faf8',.9);
  line(c,[x+w*.12,y+4,x+w*.12,y+7,x+w*.88,y+7,x+w*.88,y+3],'#788fa7',1.35);
  line(c,[x,y+3,x,y-12],'#738199',2.3);line(c,[x+w,y+3,x+w,y-9],'#738199',2.3);
}
function drip(c,x,y) {
  line(c,[x,y-48,x,y,x-6,y+3],'#72859a',1.8);line(c,[x,y,x+6,y+3],'#72859a',1.5);
  line(c,[x-6,y-47,x+6,y-47],'#718499',1.8);
  box(c,x-7,y-44,6,10,'#d8f3f5','#789fac',2,.85);line(c,[x-4,y-34,x-4,y-22,x+3,y-19],'#8bbcc4',.8);
}
function framed(c,x,y,w,h,kind=0) {
  box(c,x,y,w,h,'#c3bfd6','#827993',1.4,.9);
  box(c,x+2,y+2,w-4,h-4,kind===0?'#dceefa':'#fff5df',null,.5);
  if(kind===0){poly(c,[x+3,y+h-3,x+w*.36,y+h*.42,x+w*.58,y+h*.72,x+w*.76,y+h*.5,x+w-3,y+h-3],'#9cc7ce');oval(c,x+w*.7,y+h*.34,2,2,'#f8d58a');}
  else{cross(c,x+w*.33,y+h*.48,2.5,'#d894a2');line(c,[x+w*.52,y+h*.4,x+w-3,y+h*.4],'#a19bb3',.8);line(c,[x+w*.52,y+h*.6,x+w-4,y+h*.6],'#aaa4b7',.8);}
}
function curtain(c,x,y,w,h) {
  line(c,[x-2,y-2,x+w+2,y-2],'#7985a0',2.2);
  for(let i=0;i<6;i++) {
    const pitch=w/6;
    box(c,x+pitch*i,y,pitch+1,h-i%2*2,i%2?'#75bdc5':'#ace4df','#5b9da8',1.8,.7);
    line(c,[x+pitch*i+1.6,y+2,x+pitch*i+1.6,y+h-3],'#effff99c',.7);
  }
}
function cart(c,x,y) {
  for(const bx of [x+3,x+24]){line(c,[bx,y-19,bx,y],'#77809a',1.8);oval(c,bx,y+1,2.5,2.2,'#626482');}
  box(c,x,y-16,27,5,'#99b2c4','#697990',1.7,1);
  box(c,x,y-3,27,4,'#bdc9d2','#7d8198',1.5,.85);
  box(c,x+4,y-8,9,5,'#ead6c9','#a995a8',.8,.7);
  bottle(c,x+3,y-26,7,10,'#cb9aba');bottle(c,x+14,y-28,7,12,'#86bfba');
}
function clock(c,x,y) {
  oval(c,x,y,6,6,'#fbf6ea','#827996',1.2);line(c,[x,y-3.8,x,y,x+2.6,y+1],'#736e81',1.1);
}
function chair(c,x,y,col='#acc6e5') {
  for(const n of [-6,5])line(c,[x+n,y+1,x+n,y+7],'#78758e',1.5);
  box(c,x-8,y-13,16,12,col,'#817d98',3,1.1);box(c,x-9,y-1,18,4,col,'#817d98',2,.9);
}
function counter(c,type) {
  const width=type==='Information'?153:141, x=(300-width)/2, y=117;
  box(c,x+2,y+14,width,6,'#88739042',null,3);
  box(c,x,y,width,20,grad(c,y,20,'#f6e0d5','#d7b5ba'),'#8c7291',4,1.35);
  box(c,x+5,y+4,width-10,12,'#f1d7cd','#bb9da5',3,.8);
  for(const f of [.26,.73])line(c,[x+width*f,y+6,x+width*f,y+15],'#b89ba6',1);
  box(c,x-3,y-4,width+6,8,grad(c,y-4,8,'#fff2de','#e4c7be'),'#9c8195',4,1.2);
  at(c,x+width*.5,y+11,.65,()=>emblem(c,rooms[type][3],0,0));
}
function roomShell(c,color,airy='#f5e3db') {
  box(c,7,12,290,130,'#745d8b60',null,6);
  box(c,3,11,294,128,grad(c,11,128,'#b7ade1','#8d829f'),'#37355c',6,2);
  box(c,9,11,282,117,grad(c,11,117,airy,'#f6dfd3'),'#a999b2',2,1.3);
  // Window bays and chamfered columns give a cutaway view into the booth.
  for(let k=0;k<6;k++)line(c,[16+k*47,13,16+k*47,86],'#d1bdc139',1);
  box(c,10,86,280,5,'#bfadbd',null);
  // Inner returns and cornice cast a narrow shadow on the rear plaster.
  poly(c,[11,15,34,19,34,80,15,92],'#d1c2ca','#bcaebc',.7);
  poly(c,[287,15,267,20,267,80,287,92],'#ddcfd1','#c4afb5',.7);
  box(c,16,17,268,6,grad(c,17,6,'#94789961','#b19bae08'),null,0);
  poly(c,[11,91,288,91,294,129,6,129],'#e8d7cf','#beaeb9',1);
  for(let k=0;k<6;k++)line(c,[22+k*48,94,17+k*50,127],'#d6c0bd',.8);
  for(const py of [101,117])line(c,[9,py,291,py],'#d6c0bd',.8);
  for(const x of [0,283]){
    box(c,x,8,16,123,grad(c,8,122,'#abc0f1','#e3ddf6'),'#5c5c91',3,1.8);
    box(c,x+2,12,9,9,'#faf4fa','#b3a8c6',1,.8);
    for(let k=0;k<3;k++)line(c,[x+2,44+k*30,x+13,44+k*30],'#a7a0be',1);
    box(c,x-1,120,18,15,'#b1afd8','#62618c',2,1.5);
  }
  box(c,-1,4,300,14,grad(c,4,14,'#f7effd','#b0b1df'),'#514f7a',3.5,2);
  box(c,12,3,274,3.5,color,null,1);
  line(c,[3,9,295,9],'#faf9ff',1.4);
  for(const x of [5,240]){glass(c,x+11,6,38,7);line(c,[x+26,6,x+26,13],'#e1f1fb',1.1);}
  for(const x of [8,290])wallLamp(c,x,42,.67);
}
function sign(c,room,palette) {
  const [accent,tint,en,glyph]=palette;
  const label=room.name;
  c.font='bold 17px "Noto Thai",Tahoma,sans-serif';
  const signWidth=Math.min(241,Math.max(132,c.measureText(label).width+53,en.length*5.3+37)),x=(300-signWidth)/2;
  box(c,x+1,15,signWidth,37,'#78588067',null,13);
  box(c,x,12,signWidth,36,grad(c,12,36,'#fffdf7',tint),'#514878',13,1.9);
  box(c,x+4,16,signWidth-8,28,null,'#ffffffb3',10,1);
  oval(c,x+19,30,11,10.4,'#fffbf6',accent,1);emblem(c,glyph,x+19,30,.94);
  text(c,label,154+7,26,16.5,'#3a3557',780);
  text(c,en,159,39.5,7.4,accent,790);
}
function medicalRoom(c,type) {
  if(type==='Ward'){
    for(const d of [35,145]){glass(c,d,53,87,26);bed(c,d+8,106,77,'#719fdb');}
    drip(c,245,111);cabinet(c,253,89,26,26);return;
  }
  glass(c,29,51,50,29);framed(c,87,57,27,17);clock(c,248,61);
  if(type==='Emergency'){
    monitor(c,128,56,42,25,true);bed(c,100,109,85,'#65b4c8');drip(c,198,110);
    cabinet(c,30,91,42,24);bottle(c,43,79,8,12,'#e3a5b9');
    box(c,230,76,36,37,'#e67e8c','#896281',4,1.3);
    for(const py of [86,97,106]){line(c,[234,py,260,py],'#ba7c92',1);line(c,[242,py-2,252,py-2],'#f8e4e2',1.6);}
    box(c,228,72,40,6,'#e8d8da','#997b90',2,1);
    box(c,215,52,19,15,'#fff3eb','#ab7d8a',2,1);cross(c,224,59,4.4,'#db697b');return;
  }
  if(type==='Treatment'){curtain(c,28,51,48,33);cart(c,50,113);bed(c,109,107,78);drip(c,211,110);shelf(c,237,69,36,43,2);return;}
  cabinet(c,29,95,65,22);monitor(c,46,75,30,18);
  bed(c,164,108,80,'#90c4e7');framed(c,181,55,36,21,1);plant(c,261,117,.72);
}
function dental(c) {
  glass(c,30,52,58,25);cabinet(c,25,97,51,20);bottle(c,40,85,8,10,'#8acad9');
  line(c,[188,112,188,78,167,65,154,70],'#8594a4',3.4);
  oval(c,151,71,9,4,'#faf0bf','#889399',1);
  box(c,102,112,39,5,'#b6bdd0','#7c829e',2);
  box(c,118,99,8,13,'#c7cada','#88899f',2);
  poly(c,[98,88,109,83,130,97,153,96,162,103,129,107,117,104],'#7ec4d4','#6190a3',1.7);
  poly(c,[95,82,101,78,116,89,109,96],'#93d2da','#668fa3',1.3);
  oval(c,97,79,9,4,'#bce0e4','#739bad',1);
  box(c,215,79,52,34,'#d9e9f2','#8193ac',3);monitor(c,228,64,26,15);
}
function lab(c) {
  glass(c,29,55,55,22);shelf(c,221,48,50,34,3);monitor(c,101,57,37,22,true);
  cabinet(c,24,98,244,19,'#d4d9ee');
  for(let j=0;j<5;j++){const x=45+j*7;box(c,x,83,4,12,'#e6f2f2','#879bb2',2,.8);box(c,x+1,90,2,4,labelColors[j],null,.5);}
  box(c,41,93,43,3,'#a886ac','#817593',1,.8);
  for(const x of [148,177]){poly(c,[x-2,78,x+2,78,x+2,85,x+8,95,x-8,95,x-2,85],'#e0eff1','#939bb8',.9);poly(c,[x-4,89,x+4,89,x+7,94,x-7,94],x===148?'#a99bd5':'#a1d0c2');}
  box(c,224,81,15,13,'#b8c5d6','#7688a0',2,1);line(c,[231,83,241,75,236,70],'#757898',3);box(c,223,94,23,3,'#a7aec2','#7c7e97',1,.7);
}
function deskRoom(c,type) {
  if(type==='Pharmacy'){
    shelf(c,24,52,74,56,0);shelf(c,198,52,75,56,2);shelf(c,105,54,85,26,1);clock(c,260,39);
  }else{
    glass(c,32,54,52,25);framed(c,212,55,37,23,1);clock(c,262,61);
    box(c,106,53,84,18,type==='Information'?'#c1dfee':'#c4d4e5','#99a3b9',3,1);
    for(let j=0;j<3;j++)line(c,[113,57+j*4,161+j*6,57+j*4],'#f4f5fa',1.35);
    if(type==='Registration'){
      box(c,31,91,18,25,'#c9c8e1','#8478a0',2,1.25);
      box(c,30,87,20,12,'#657aa0','#635976',2,1);
      box(c,33,89,14,6,'#9ae0db',null,1);line(c,[35,105,44,105],'#8e8296',1);
    }
  }
  plant(c,type==='Registration'?66:31,122,.7);plant(c,269,122,.7);
  chair(c,151,112);counter(c,type);monitor(c,97,94,24,17);
  box(c,191,103,16,8,'#c5bbd3','#837792',2,.85);box(c,194,100,11,5,'#fffdf5','#a69bae',1,.7);
}
function meeting(c) {
  box(c,83,50,137,36,'#e6e9fb','#8b87ab',2,1.5);
  glass(c,87,53,129,29);line(c,[102,73,118,70,132,72,147,63,160,66,176,58],'#758daf',1.5);
  for(const x of [99,147,195])chair(c,x,95,'#a398ce');
  oval(c,148,102,77,11,'#9a82a6','#877294',1.3);oval(c,148,98,77,10,'#d2b6c9','#a98ea8',1.2);
  for(const x of [101,151,200])chair(c,x,116,'#b8a9d5');
  plant(c,260,114,.88);
}
function store(c) {
  for(const [x,w,i] of [[25,72,1],[104,72,2],[184,72,3]])shelf(c,x,53,w,54,i);
  for(let i=0;i<4;i++){let x=30+i*20;box(c,x,105,18,13,'#dab99a','#937d82',2,1);box(c,x+7,105,4,13,'#f0d8aa',null,0);}
  cabinet(c,167,105,95,13);bottle(c,231,91,8,14,'#80beb5',1);
}
function lift(c,floor) {
  for(const x of [1,205]){
    box(c,x+2,19,90,117,'#7e65965c',null,5);
    poly(c,[x+3,131,x+14,40,x+78,40,x+90,131],'#baa8ad','#7b7187',1.7);
    for(let i=0;i<9;i++){
      const j=i/9,y=49+i*8.9,edge=11-j*7,w=65+13*j;
      box(c,x+edge,y,w,8.4,grad(c,y,8,'#e1c8d4','#9e819f'),'#9b8298',1,.75);
      line(c,[x+edge,y+1,x+edge+w,y+1],'#f6e2d5',1);
    }
    for(const side of [0,1]){const sx=side?x+79:x+12,ex=side?x+90:x+1;
      line(c,[sx,40,ex,119],'#8b777e',5);line(c,[sx,39,ex,118],'#f2c57b',3);}
    hedge(c,x+1,14,91,25);box(c,x+9,22,75,28,grad(c,22,28,'#fff2b3','#ffe5ae'),'#9e855b',9,1.3);
    text(c,floor===1?'ขึ้นชั้น 2':'ลงชั้น 1',x+46,35,11.2,'#78513b',800);
    wallLamp(c,x+5,57,.69);wallLamp(c,x+87,57,.69);
  }
  box(c,99,28,102,106,grad(c,28,106,'#ded5e8','#aaa5c4'),'#777190',4,1.5);
  box(c,112,58,76,72,'#606b89','#626784',2,1.5);
  for(const x of [115,151]){glass(c,x,61,33,65);line(c,[x+4,122,x+27,122],'#7bb5ce',1);}
  box(c,128,49,44,6,'#5e6f89','#606a81',2,1);
  box(c,191,86,6,15,'#f1d7a4','#89829b',2,.9);oval(c,194,91,1.6,1.6,'#95d5ae');
  box(c,103,19,94,27,'#e1eaff','#7b78a1',10,1.7);
  text(c,'ลิฟต์',151,32,15,'#47436f',800);
  for(const x of [98,201])plant(c,x,135,.61);
}
function entrance(c,r){
  const {x,y,w,h}=r;
  c.save();c.translate(x,y);c.scale(w/222,h/74);
  box(c,3,8,216,62,'#b4a5cd','#665d88',4,1.6);
  box(c,6,11,210,54,grad(c,11,54,'#efe7fa','#c5c3e3'),'#887fa3',3,1.2);
  for(const sx of [11,165]){glass(c,sx,30,46,31);line(c,[sx+21,30,sx+21,61],'#c8dcf0',2);}
  box(c,64,23,94,42,'#6d87b0','#536384',2,1.4);
  for(const sx of [67,112]){glass(c,sx,25,42,35);cross(c,sx+22,43,5,'#fff5eb','#cb7891');}
  box(c,109,39,2,9,'#d9e8f3',null,1);box(c,114,39,2,9,'#d9e8f3',null,1);
  for(let i=0;i<3;i++)box(c,61-i*4,62+i*3.6,100+i*8,4.4,i===1?'#c4c4e1':'#e9e4f2','#8e88a7',1,.8);
  for(const dx of [9,173]){gardenBox(c,dx,52,39,13);tree(c,dx+21,55,.42,true);}
  box(c,40,4,142,23,grad(c,4,23,'#fffcf8','#dce5f5'),'#574c78',10,1.7);
  cross(c,53,15,6,'#e97687','#914c66');
  text(c,'ทางเข้าหลัก',116,14.5,13.8,'#423761',780);
  line(c,[43,26,180,26],'#9e93bb',2);
  c.restore();
}
function lounge(c) {
  box(c,8,9,285,124,grad(c,9,123,'#f8ebe4','#f0dce1'),'#bdaabe',10,1.4);
  bench(c,21,104,72);bench(c,205,104,72);
  hedge(c,99,94,102,25);plant(c,22,84,.77);plant(c,278,84,.77);
}
function booth(c,r,floor) {
  const type=rooms[r.kind]?r.kind:r.id;
  if(type==='Entrance'){entrance(c,r);return;}
  c.save();c.translate(r.x,r.y);c.scale(r.w/300,r.h/140);
  if(r.kind==='lift'||r.id==='Core1'||r.id==='Core2')lift(c,floor);
  else if(rooms[type]){
    const palette=rooms[type];
    if(type==='Lounge')lounge(c);
    else {
      roomShell(c,palette[0],floor===1?'#fbebda':'#f6e8e2');
      if(['Emergency','Treatment','OPD','Ward'].includes(type))medicalRoom(c,type);
      else if(type==='Dental')dental(c);
      else if(type==='Lab')lab(c);
      else if(type==='Storage')store(c);
      else if(type==='Meeting')meeting(c);
      else deskRoom(c,type);
    }
  }
  c.restore();
  if(rooms[type]){
    const s=Math.min(1.08,Math.max(.89,r.w/300));
    c.save();c.translate(r.x+r.w*.5,r.y+Math.min(17,r.h*.102));c.scale(s,s);c.translate(-150,-12);
    sign(c,r,rooms[type]);c.restore();
  }
}
function makeSurface(width,height) {
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(width,height);
  const surface=document.createElement('canvas');surface.width=width;surface.height=height;return surface;
}
function staticLayer(floor,objects) {
  const fontReady=typeof document==='undefined'||document.fonts?.check('700 17px "Noto Thai"');
  const key=floor+':'+fontReady+':'+objects.map(r=>[r.id,r.x,r.y,r.w,r.h,r.name].join(',')).join('|');
  if(cache.has(key))return cache.get(key);
  const ratio=1.6,surface=makeSurface(W*ratio,H*ratio),c=surface.getContext('2d');
  c.scale(ratio,ratio);c.lineCap='round';c.lineJoin='round';
  floorTiles(c,floor);
  for(const r of objects)booth(c,r,floor);
  // Apply the illustrated palette to the cached architecture once, before drawing live actors.
  if('filter' in c) {
    c.save();c.resetTransform();c.filter='saturate(1.25) contrast(1.08)';c.drawImage(surface,0,0);c.restore();
  }
  if(cache.size>=4)cache.delete(cache.keys().next().value);
  cache.set(key,surface);return surface;
}

export function drawWorld(c,floor,t,objects) {
  c.save();
  c.drawImage(staticLayer(floor,objects),0,0,W,H);
  const liftRoom=objects.find(r=>r.kind==='lift'||r.id==='Core1'||r.id==='Core2');
  if(liftRoom) {
    c.translate(liftRoom.x,liftRoom.y);c.scale(liftRoom.w/300,liftRoom.h/140);
    for(let j=0;j<4;j++)box(c,132+9*j,51,5,2.5,'rgba(169,245,205,'+(.42+.55*(.5+.5*Math.sin(t*2-j*.8)))+')',null,1);
  }
  c.restore();
}
export function drawWorldForeground(c,floor,t,objects) {
  c.save();c.lineCap='round';c.lineJoin='round';
  for(const r of objects){
    const type=rooms[r.kind]?r.kind:r.id;
    if(!['Registration','Information','Pharmacy'].includes(type))continue;
    c.save();c.translate(r.x,r.y);c.scale(r.w/300,r.h/140);counter(c,type);
    monitor(c,97,94,24,17);box(c,191,103,16,8,'#c5bbd3','#837792',2,.85);box(c,194,100,11,5,'#fffdf5','#a69bae',1,.7);
    c.restore();
  }
  // Petals drift only along the garden edges so interactive signs and records stay readable.
  for(let k=0;k<18;k++) {
    const phase=t*(10+k%4)+k*51,y=(phase%650)+31;
    const position=k%2?1158-k%6*4:13+k%8*3;
    const x=position+Math.sin(t*.6+k*8+y*.03)*11;
    c.save();c.translate(x,y);c.rotate(Math.sin(t*.8+k)*1.6);oval(c,0,0,3,1.6,k%3?'#ffadd1':'#ffe8ef','#d893ad',.45);c.restore();
  }
  c.restore();
}
