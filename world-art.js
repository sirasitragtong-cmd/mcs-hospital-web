import {GROUND,VIEW_WIDTH,VIEW_HEIGHT,projectPoint,buildingMatrix} from './campus-projection.js';
// Architecture is drawn in a three-quarter view. Doors and the feet of each character
// stay in the same world coordinates as the navigation mesh.
const W=1200,H=720,ink='#263446',cream='#fff2cb',trim='#43536b';
const cache=new Map();
const districts={
 Emergency:['#f15450','#983e53','#ffbf8a','ER','kit'],
 Treatment:['#3ecfce','#246c90','#b5f3ec','TREATMENT','bandage'],
 Registration:['#f2aa42','#a65f44','#ffe493','REGISTRATION','board'],
 Information:['#f2706a','#a24b58','#ffc6a0','INFORMATION','cross'],
 Pharmacy:['#27b992','#236c6a','#98eac1','PHARMACY','pill'],
 OPD:['#5cc5ed','#376998','#c4f3f7','OUTPATIENT','scope'],
 Ward:['#638cce','#4a5587','#bed4f5','WARD','moon'],
 Storage:['#4bba8f','#34696d','#b5eab0','MEDICINE STORE','bottle'],
 Dental:['#f580a8','#a6507b','#ffd5d7','DENTAL','tooth'],
 Meeting:['#cca3ed','#715588','#ead5ff','MEETING','speech'],
 Lab:['#9e8bdc','#635682','#ded1ff','LABORATORY','flask']
};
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





function shape(c,fill,edge,width=1.7){
  if(fill){c.fillStyle=fill;c.fill();}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
}
function box(c,x,y,w,h,fill,edge,r=2,width=1.7){
  c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2));shape(c,fill,edge,width);
}
function oval(c,x,y,rx,ry,fill,edge,width=1.3){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);shape(c,fill,edge,width);}
function poly(c,pts,fill,edge,width=1.5,closed=true){
  c.beginPath();c.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
  if(closed)c.closePath();shape(c,fill,edge,width);
}
function line(c,pts,color,width=1.4){poly(c,pts,null,color,width,false);}
function at(c,x,y,s,draw){c.save();c.translate(x,y);c.scale(s,s);draw();c.restore();}
function text(c,s,x,y,size,color,weight=700,limit){
  c.font=weight+' '+size+'px "Noto Thai",Tahoma,sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=color;if(limit)c.fillText(s,x,y,limit);else c.fillText(s,x,y);
}
function cross(c,x,y,s,fill,edge){
  const a=s*.34;poly(c,[x-a,y-s,x+a,y-s,x+a,y-a,x+s,y-a,x+s,y+a,x+a,y+a,x+a,y+s,x-a,y+s,x-a,y+a,x-s,y+a,x-s,y-a,x-a,y-a],fill,edge,2);
}
function prism(c,x,y,w,h,dx,dy,front,roof,side,stroke=ink,width=1.8){
  poly(c,[x,y,x+dx,y-dy,x+w+dx,y-dy,x+w,y],roof,stroke,width);
  poly(c,[x+w,y,x+w+dx,y-dy,x+w+dx,y+h-dy,x+w,y+h],side,stroke,width);
  box(c,x,y,w,h,front,stroke,0,width);
}
function path(c,d,fill,stroke,width=2){
  const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}
function mix(a,b,t){
  const n=parseInt(a.slice(1),16),m=parseInt(b.slice(1),16);
  return 'rgb('+[16,8,0].map(k=>Math.round(((n>>k)&255)*(1-t)+((m>>k)&255)*t)).join(',')+')';
}
function windowPane(c,x,y,w,h,divisions=2,night=false){
  box(c,x,y,w,h,night?'#5d759d':'#64c3d8',ink,1.5,2);
  c.save();c.beginPath();c.rect(x+1.2,y+1.2,w-2.4,h-2.4);c.clip();
  poly(c,[x,y+h*.7,x+w*.37,y,x+w*.57,y,x+w*.13,y+h],night?'#9fb2df':'#c0f2e6');
  poly(c,[x+w*.59,y+h,x+w,y+h*.12,x+w,y+h*.36,x+w*.74,y+h],night?'#91aacc':'#a4e6e7');
  line(c,[x,y+h-3,x+w,y+h-3],night?'#4e6081':'#539cad',2);
  c.restore();for(let k=1;k<divisions;k++)line(c,[x+w*k/divisions,y,x+w*k/divisions,y+h],ink,1.8);
}
function tree(c,x,y,s,kind='lime'){
  at(c,x,y,s,()=>{
    const cherry=kind==='sakura',spruce=kind==='pine';
    oval(c,6,2,21,6,'#355a5b4d');
    poly(c,[-4,0,-3,-29,3,-29,5,0],'#975638',ink,1.7);
    line(c,[0,-17,-9,-26],'#594b46',3.1);
    if(spruce){
      for(const [ty,tw] of [[-25,19],[-39,14],[-50,9]]){
        poly(c,[-tw,ty+11,-1,ty-14,tw,ty+10,7,ty+15,-3,ty+13,-10,ty+15],'#308866',ink,1.7);
        poly(c,[-tw+2,ty+10,-2,ty-10,0,ty+9,-8,ty+12],'#86bd69');
      }return;
    }
    const dark=cherry?'#ba5f88':'#348360',mid=cherry?'#ed83a6':'#58a95d',bright=cherry?'#ffc6cf':'#a8d65e';
    path(c,'M-17 -24 Q-31 -25 -27 -38 Q-31 -51 -17 -52 Q-19 -65 -7 -65 Q-1 -75 9 -65 Q23 -65 24 -54 Q35 -49 28 -39 Q34 -29 24 -24 Q18 -15 9 -20 Q-2 -12 -9 -19 Q-16 -17 -17 -24Z',dark,ink,2.4);
    path(c,'M-17 -31 Q-27 -33 -23 -44 Q-24 -51 -15 -51 Q-15 -63 -5 -62 Q2 -71 10 -61 Q20 -62 21 -51 Q30 -44 22 -37 Q20 -27 10 -30 Q2 -22 -6 -27 Q-13 -24 -17 -31Z',mid);
    path(c,'M-19 -43 Q-23 -49 -15 -51 Q-14 -63 -5 -61 Q3 -69 10 -60 Q17 -58 14 -52 Q3 -53 1 -45 Q-10 -49 -13 -40Z',bright);
    for(const [px,py] of [[-17,-44],[-8,-55],[5,-57],[17,-42],[4,-33]]){
      if(cherry){flower(c,px,py,2.6,'#ffded9');}else line(c,[px,py,px+3,py-2,px+6,py-2],'#c2e985',1.8);
    }
  });
}
function flower(c,x,y,s,col){
  for(let k=0;k<5;k++){const a=k*Math.PI*.4;oval(c,x+Math.cos(a)*s*.68,y+Math.sin(a)*s*.64,s*.65,s*.61,col);}
  oval(c,x,y,s*.42,s*.42,'#f9ba3f');
}
function grass(c,x,y,w,h){
  box(c,x,y,w,h,'#85c969','#50785c',Math.min(14,h/2),1.35);
  c.save();c.beginPath();c.roundRect(x+1,y+1,w-2,h-2,Math.min(13,(h-2)/2));c.clip();
  for(let yy=4;yy<h;yy+=12)for(let xx=4;xx<w;xx+=16){const n=(Math.round(xx*1.7+yy*3+x))%7;
    if(n<2)poly(c,[x+xx,y+yy,x+xx+2,y+yy-3,x+xx+4,y+yy,x+xx+6,y+yy-2,x+xx+7,y+yy],n?'#69b56b':'#aad66d');
    else if(n===2)oval(c,x+xx,y+yy,2.4,1.1,'#a9d87c');
  }c.restore();
}
function hedge(c,x,y,w,h){
  box(c,x,y+3,w,h,'#3b805c',ink,Math.min(7,h*.38),1.5);box(c,x+1,y,w-2,h*.78,'#76b95c',null,5);
  for(let k=5;k<w-3;k+=10){
    const yy=y+3+3*Math.sin(x*.4+k);oval(c,x+k,yy,4.8,2.5,'#a9d86a');
    if(k%30===5)flower(c,x+k+1,yy+3,2.2,k%20===5?'#ffe677':'#ffaad0');
  }
}
function bench(c,x,y,w,col='#df835c'){
  oval(c,x+w/2+4,y+13,w*.56,5,'#4654653b');
  for(const i of [8,w-9])prism(c,x+i,y+1,3,12,2,1,'#445769','#89979d','#334856',ink,.95);
  for(let k=0;k<2;k++)prism(c,x+2,y-12+k*5.9,w-4,4,2,1.2,col,'#ffce8b','#a66d56',ink,.95);
  prism(c,x-1,y+1,w+2,5,4,3,col,'#ffc58f','#ae6b54',ink,1.35);
}
function planter(c,x,y,w,h){
  prism(c,x,y+h*.48,w-5,h*.48,5,4,'#e7cfa1','#fff5cb','#a7ac91',ink,1.5);hedge(c,x+2,y,w-7,h*.52);
}
function windowGarden(c,x,y,w,h){
  prism(c,x+1,y+h*.68,w-7,h*.26,6,3,'#dbc8a3','#f9eaca','#a7a5a3',ink,1.5);
  const count=Math.max(3,Math.round(w/52));
  for(let i=0;i<count;i++){const px=x+i*w/count,pw=w/count;windowPane(c,px+4,y+1,pw-7,h*.63,1);
    box(c,px+1,y-1,5,h*.73,'#eddec2',ink,1,1.1);hedge(c,px+3,y+h*.5,pw-6,h*.3);}
  line(c,[x+2,y,x+w-2,y],'#fdf0ce',2);
}
function scenery(c,r){
  const {x,y,w,h}=r;
  if(r.kind==='glassGarden'){windowGarden(c,x,y,w,h);return;}
  if(r.kind==='bench'){bench(c,x+2,y+h*.46,w-5);return;}
  if(r.kind==='atrium'){
    const cx=x+w*.5,by=y+h-4,rx=w*.49,ry=h*.86;
    oval(c,cx+7,by+2,rx+3,7,'#4f587047');
    c.beginPath();c.ellipse(cx,by,rx,ry,0,Math.PI,2*Math.PI);c.closePath();shape(c,'#55b4bf',ink,2.7);
    c.save();c.clip();for(let j=0;j<7;j++){const tx=x+w*j/6;tree(c,tx,by+13,.30+(j%3)*.1);}
    for(const t of [.22,.5,.78]){line(c,[x+w*t,y,x+w*t,by],ink,3);}
    line(c,[x,by-h*.32,x+w,by-h*.32],'#dae2bd',3);c.restore();
    prism(c,x,by,w-2,5,2,2,'#dea866','#f8d998','#93765e',ink,1.4);return;
  }
  planter(c,x,y+h*.48,w,h*.55);tree(c,x+w*.48,y+h*.55,w/(r.kind==='blossom'?47:48),r.kind==='blossom'?'sakura':'lime');
}
const island=[35,38,62,23,1119,22,1168,47,1173,652,1145,677,76,680,29,655];
function surface(c,floor){
  const roof=floor===2;
  poly(c,island.map((v,i)=>i%2?v+16:v+4),roof?'#578db0':'#168d9e');
  poly(c,island.map((v,i)=>i%2?v+10:v),roof?'#9f7d87':'#b58f69',ink,2.4);
  for(let x=80;x<1130;x+=22)line(c,[x,676,x+2,686],roof?'#735c73':'#91775c',1.1);
  poly(c,island,roof?'#a6c88b':'#8bc969',ink,2.9);
  // Small planted verges between concrete sidewalks and the outside of the campus.
  for(let xi=0;xi<2;xi++){
    const x=xi?1143:36;
    for(let i=0;i<15;i++){
      const y=59+i*40,dx=(i*7)%15;
      if(i%3===0)grass(c,x-3,y+15,23,13);
      else if(i%3===1)hedge(c,x-2,y,21,11);
      else{for(let j=0;j<4;j++)flower(c,x+3+j*3.1,y+j%2*5,2.5,j%2?'#fff3b1':'#f88d92');}
    }
  }
  for(let x=70;x<1130;x+=56){
    const n=Math.round(x/56)%3;if(n%2)hedge(c,x,27,43,10);else for(let k=0;k<4;k++)flower(c,x+6+k*9,32+k%2*2,2.7,n?'#ffb0aa':'#fff3a7');
  }
  const px=55,py=44,pw=1090,ph=610;
  box(c,px,py+5,pw,ph,roof?'#8a959c':'#929c87',ink,13,2.4);
  box(c,px,py,pw,ph,roof?'#ebceab':'#eed5ad','#6c7771',13,1.65);
  c.save();c.beginPath();c.roundRect(px+2,py+2,pw-4,ph-4,12);c.clip();
  const pave=roof?'#cbb69b':'#d9bc98';
  for(let y=py+4,i=0;y<py+ph;y+=23,i++){
    line(c,[px,y,px+pw,y],pave,.75);
    for(let x=px+(i%2)*26;x<px+pw;x+=51)line(c,[x,y,x,y+23],pave,.75);
  }
  c.restore();
  if(roof){
    pocketPark(c,67,201,335,28,true);pocketPark(c,798,205,331,29,true);
    pocketPark(c,482,392,236,44,true);pocketPark(c,489,514,220,93,true);
    pocketPark(c,72,622,313,28,true);pocketPark(c,808,622,310,29,true);
  }else{
    pocketPark(c,81,518,309,65,false);pocketPark(c,809,518,309,65,false);
    pocketPark(c,64,600,319,45,false);pocketPark(c,814,600,318,45,false);
    pocketPark(c,465,359,22,60,false);pocketPark(c,709,359,25,59,false);
  }
  if(roof){
    promenade(c,[[600,205],[600,227],[239,227],[239,242]],38,true);
    promenade(c,[[748,616],[748,221],[449,221],[449,616]],38,true);
    promenade(c,[[98,448],[1100,448]],32,true);
    promenade(c,[[470,622],[737,622]],31,true);
  }else{
    promenade(c,[[58,253],[1143,253]],44,false);
    promenade(c,[[56,487],[1144,487]],42,false);
    promenade(c,[[433,91],[433,488],[433,597]],39,false);
    promenade(c,[[766,85],[766,488],[766,597]],39,false);
    // Keep circulation lanes continuous at the polished terrazzo junctions.
    for(const x of [433,766])for(const y of [253,487])box(c,x-19.5,y-21,39,42,'#b8c5ad',null,1);
  }
  for(const y of roof?[221,448]:[253,487]){
    const width=roof?33:40;for(const x of (roof?[408,785]:[401,800]))tileInsets(c,x,y,width,roof);
  }
  if(!roof){tileInsets(c,600,487,39,false);tileInsets(c,600,253,41,false);}
  const center=roof?[600,459]:[600,517];
  tileBadge(c,center[0],center[1],roof);
  // Short parapets on the outer ledge leave the playable lawn and footpaths open.
  for(let x=55;x<1146;x+=79){
    const w=Math.min(73,1145-x);if(w<7)continue;
    prism(c,x,662,w,7,4,3,roof?'#dfc2a0':'#ebc799',cream,'#a19c82',ink,1.4);
    if(x%3===1)hedge(c,x+4,657,w-8,7);
  }
}
function promenade(c,pts,w,roof) {
  const flat=pts.flat();c.save();c.lineCap='butt';c.lineJoin='round';
  const field=roof?'#a2c1ad':'#b8c5ad';
  line(c,flat,roof?'#728d83':'#879e8d',w+7);
  line(c,flat,roof?'#d3debc':'#eedbb7',w+4);line(c,flat,field,w);
  for(let i=1;i<pts.length;i++){
    const [x,y]=pts[i-1],[xx,yy]=pts[i],len=Math.hypot(xx-x,yy-y);
    if(!len)continue;
    const dx=(xx-x)/len,dy=(yy-y)/len,half=w*.46;
    for(let v=26;v<len;v+=33){
      const px=x+v*dx,py=y+v*dy;
      line(c,[px-dy*half,py+dx*half,px+dy*half,py-dx*half],roof?'#90ad9c':'#a3b39e',.9);
      line(c,[px-dy*4,py+dx*4,px+dx*4,py+dy*4,px+dy*4,py-dx*4,px-dx*4,py-dy*4,px-dy*4,py+dx*4],roof?'#b4cbb3':'#cbd2b7',.82);
    }
  }
  c.restore();
}
function tileInsets(c,x,y,w,roof){
  const color=roof?'#dce7c7':'#e9d59d';
  for(let i=-1;i<=1;i++){
    const yy=y+i*w*.23;
    poly(c,[x-5,yy,x,yy-3,x+5,yy,x,yy+3],color,roof?'#7d9d8c':'#a39d7c',.64);
  }
}
function tileBadge(c,x,y,roof){
  at(c,x,y,1,()=>{c.scale(1,.55);
    oval(c,0,0,29,29,roof?'#c0cbb4':'#ebd0a1',roof?'#91a69a':'#bb9b78',2);
    oval(c,0,0,23,23,null,roof?'#e7e4c8':'#ffe7b6',1.5);
    cross(c,0,0,12,roof?'#90aaa0':'#d89c73');});
}

// Little parks mark the informal waiting areas. Only their existing seats and planters are solid.
function pocketPark(c,x,y,w,h,roof){
  box(c,x+3,y+4,w,h,'#98a487',null,13);
  box(c,x,y,w,h,roof?'#d7c2a2':'#e7bf8f',ink,13,1.55);
  grass(c,x+4,y+4,w-8,h-8);
  c.save();c.beginPath();c.roundRect(x+5,y+5,w-10,h-10,9);c.clip();
  for(let j=0;j<19;j++){
    const px=x+9+((j*37+14)%(w-22)),py=y+9+((j*19+8)%(h-19));
    if(j%5===0)flower(c,px,py,2.9,j%2?'#ffc8b5':'#fff2ac');
    else if(j%2===0){line(c,[px-1,py+1,px+1,py-2,px+3,py+1],'#549164',1.25);}
  }
  for(let k=0;k<3;k++){
    const py=y+h/2+k%2,px=x+w*.28+k*w*.19;
    oval(c,px+1,py+2,9,4,'#619d67');
    oval(c,px,py,9,3.7,'#e5cea4','#95987d',.75);
  }c.restore();
}
function streetLight(c,x,y,s,blue=false) {
  at(c,x,y,s,()=>{
    oval(c,5,2,11,3,'#3c5c6740');prism(c,-4,-3,8,4,2,1,trim,'#a6aeb0','#324960',ink,1.2);
    line(c,[0,-4,0,-40,3,-46,12,-46],ink,3.5);
    line(c,[0,-5,0,-39,3,-44,11,-44],'#91a497',1.2);
    path(c,'M5 -42 Q7 -49 12 -49 Q17 -49 19 -42Z',blue?'#5da7a2':'#ee9464',ink,1.6);
    path(c,'M7 -42 L18 -42 Q16 -34 12 -34 Q8 -35 7 -42Z','#ffdf82',ink,1.25);
  });
}
function interiorMural(c,id,p){
  box(c,20,100,229,16,mix(p[2],'#b9bca3',.4),null,0);
  line(c,[21,100,248,100],mix(p[1],'#e9dfbb',.57),1.25);
  for(let j=0;j<2;j++)for(let k=0;k<9;k++){
    const x=24+k*26+j*8;line(c,[x,103+j*7,x+4,103+j*7],mix(p[2],p[1],.24),.9);
  }
  if(['Emergency','OPD','Treatment','Ward'].includes(id)){
    box(c,87,71,72,24,cream,mix(p[1],'#f2d9a1',.37),1.5,1.2);
    line(c,[92,85,105,85,109,80,114,90,120,77,124,85,133,85,137,81,142,85,154,85],p[1],1.45);
    for(let i=0;i<3;i++)box(c,95+i*7,75,4,1.5,p[0],null,.2);
  }else{
    oval(c,149,74,7,7,cream,ink,1.3);line(c,[149,69,149,74,153,76],ink,1.1);
  }
}
function vent(c,x,y,p){
  prism(c,x,y,23,9,6,4,'#89a7aa','#d0e0c9','#657b85',ink,1.3);
  for(let xx=x+3;xx<x+21;xx+=3)line(c,[xx,y+2,xx,y+6],p[1],.9);
}

function palm(c,x,y,s){
  at(c,x,y,s,()=>{
    oval(c,5,3,19,6,'#2e696957');
    path(c,'M-3 2 Q5 -15 3 -42 L8 -44 Q12 -18 4 3Z','#bf9060',ink,1.65);
    for(let j=0;j<4;j++)line(c,[2+j*.65,-3-j*7,6+j*.56,-5-j*7],'#826955',1);
    for(const [rot,col] of [[-1.22,'#438d66'],[-.65,'#52a668'],[-.12,'#8ec363'],[.55,'#348d69'],[1.15,'#67b362']]){
      c.save();c.translate(5,-42);c.rotate(rot);
      path(c,'M0 0 Q-11 -12 -23 -10 Q-34 -7 -36 8 Q-30 0 -22 1 L-22 -2 L-16 -1 L-14 -4 Q-9 -3 0 0Z',col,ink,1.35);
      c.restore();
    }
    oval(c,4,-41,3,3,'#bd7751',ink,.8);
  });
}
function boathouse(c,x,y,s,coral){
  at(c,x,y,s,()=>{
    const wall=coral?'#ffbc80':'#a1e1cc',roof=coral?'#f07950':'#41a39b';
    poly(c,[-34,-2,26,11,47,-2,-13,-15],'#39706750');
    poly(c,[-28,-37,20,-25,20,8,-28,-5],wall,ink,2);
    poly(c,[20,-25,40,-41,40,-7,20,8],coral?'#c38163':'#5c9a95',ink,2);
    poly(c,[-34,-38,-10,-55,43,-42,18,-25],roof,ink,2.2);
    poly(c,[-34,-38,-23,-52,-10,-55,-22,-37],cream,ink,1.2);
    line(c,[-30,-36,19,-24,44,-42],ink,2.3);
    for(let i=0;i<5;i++)line(c,[-13+i*10,-51+i*2.5,-28+i*10,-40+i*2.5],coral?'#f39960':'#7bcbc0',1.4);
    poly(c,[-21,-29,-7,-26,-7,-15,-21,-18],'#7cd1d7',ink,1.35);
    poly(c,[1,-23,10,-21,10,5,1,2],'#94775d',ink,1.3);
  });
}
function islet(c,x,y,s,variant) {
  at(c,x,y,s,()=>{
    oval(c,6,12,97,32,'#35c5c6');oval(c,3,9,82,23,'#7bdcd1');
    path(c,'M-85 1 Q-82 -12 -55 -17 L-17 -29 Q-3 -35 15 -27 L65 -14 Q94 -5 84 7 L62 19 L14 27 Q4 30 -15 25 L-59 18 Q-80 15 -85 1Z','#c49265',ink,2);
    path(c,'M-86 -2 Q-83 -13 -55 -20 L-16 -32 Q-1 -37 16 -30 L66 -17 Q93 -9 85 3 L61 15 L14 24 Q1 26 -14 22 L-60 15 Q-78 12 -86 -2Z','#e8c184',ink,1.65);
    path(c,'M-76 -4 Q-68 -15 -44 -19 L-12 -29 Q0 -33 16 -26 L63 -14 Q80 -9 73 -3 L47 9 L11 16 Q2 17 -13 13 L-57 7Z','#88be6a','#677c53',1.2);
    for(const [xx,yy] of [[-47,-2],[33,-8],[49,1],[-12,8]]){flower(c,xx,yy,2.3,'#ffe4a8');flower(c,xx+5,yy-2,1.8,'#ffe4a8');}
    if(variant===4){lighthouse(c,-3,-8,.97);tree(c,-38,3,.44);palm(c,38,0,.46);}
    else if(variant===5){quay(c,13,3,.83);palm(c,-32,-5,.87);tree(c,9,-10,.42);}
    else if(variant===6){
      for(let i=0;i<4;i++)poly(c,[-35+i*15,2,-25+i*15,-14-i%2*13,-17+i*15,-18-i%2*11,-9+i*15,-5],i%2?'#85a190':'#acd1a1',ink,1.2);
      tree(c,35,1,.45);
    }
    else if(variant%2===0){boathouse(c,-7,-7,.76,variant===0);palm(c,39,-3,.66);tree(c,-47,1,.37);}
    else {palm(c,-24,-7,.65);palm(c,13,2,.9);tree(c,38,0,.35);}
    if(variant===0)for(let i=0;i<6;i++){const xx=41+i*6,yy=13+i*1.7;
      poly(c,[xx,yy,xx+5,yy+1,xx+11,yy-4,xx+6,yy-5],'#d69e69',ink,.9);
      if(i===5||i===1)line(c,[xx,yy,xx,yy+5],ink,1.3);
    }
  });
}
function sailboat(c,x,y,s,coral){
  at(c,x,y,s,()=>{
    oval(c,3,3,28,6,'#209ba8');
    path(c,'M-25 -4 Q-12 4 26 -3 L18 5 Q-7 11 -19 4Z',cream,ink,1.65);
    line(c,[-20,0,17,3,25,-2],coral?'#d66e58':'#367d9e',1.7);
    line(c,[0,-3,0,-36],ink,1.8);
    poly(c,[-2,-34,-18,-9,-2,-6],coral?'#ff8b67':'#f2cd70',ink,1.45);
    poly(c,[2,-29,19,-7,2,-6],cream,ink,1.3);
    line(c,[26,0,32,1,38,0],'#b1eee0',1.65);
  });
}
function panorama(c,floor) {
  const roof=floor===2;
  c.fillStyle=roof?'#93cbea':'#2bb8c7';c.fillRect(0,0,VIEW_WIDTH,VIEW_HEIGHT);
  if(roof){
    // The elevated ward looks down on the same coast; distant buildings stand on land.
    for(const [x,y,z,v] of [[168,139,.82,1],[318,709,1.04,4],[1495,163,1.1,5],[1632,772,.84,2],[1069,73,.64,6],[71,630,.45,6]]){
      c.save();c.globalAlpha=.72;islet(c,x,y,z,v);c.restore();
    }
    for(let row=0;row<24;row++)for(let col=0;col<30;col++){
      const x=col*62+(row%2)*27,y=row*39+(col%3)*4;
      if((row*7+col*3)%5===0)line(c,[x-6,y,x,y+1,x+10,y-1],'#acd7e4',1.15);
    }
  }else{
    for(let row=0;row<32;row++)for(let col=0;col<46;col++){
      const k=row*7+col*3,x=col*40+((row%2)*17)+5*Math.sin(k*.9),y=12+row*30+6*Math.sin(k*3.2);
      if(k%3===0)line(c,[x-5,y,x+1,y+1,x+6,y,x+10,y-2],k%5?'#6ad5d0':'#209faa',1.75);
      else if(k%7===0)oval(c,x,y,5.5,1,'#56cac8');
    }
    for(const [x,y,s,i] of [[230,172,1.09,4],[120,377,.67,1],[1047,48,.53,6],[1502,149,1.07,5],[1697,190,.42,6],[1676,737,1.04,0],[460,756,.65,1],[74,801,.79,2]]){
      islet(c,x,y,s,i);
    }
    for(const [x,y,s,v] of [[341,118,.65,true],[112,271,.75,false],[1258,129,.62,false],[1722,785,.7,true],[254,706,.75,true]])sailboat(c,x,y,s,v);
  }
}
// Each skyline ornament has its own architectural support and roofline.
function roofLandmark(c,id,p){
  if(id==='Emergency'){
    // Rescue station tower. The chevrons carry across its three visible faces.
    prism(c,24,13,68,21,17,14,'#e88269','#ffc997','#ae5156',ink,2.2);
    for(let j=0;j<3;j++)poly(c,[27+j*20,15,35+j*20,15,27+j*20,29,23+j*20,29],j%2?'#fff0bd':'#ffca75');
    prism(c,19,10,78,6,18,13,'#a34e51','#ffe5ae','#d86f59',ink,2);
    for(const xx of [27,85]){box(c,xx,3,5,6,'#e54f4a',ink,2,1.3);box(c,xx-1,8,7,2,cream,ink,.4,.7);}
  }else if(id==='Pharmacy'){
    // Round glass cupola under the tilted capsule. The rim and mullions follow its curve.
    path(c,'M25 10 Q58 -4 92 9 L91 31 Q60 43 25 30Z','#50baa1',ink,2.2);
    path(c,'M28 12 Q56 22 87 13 L87 26 Q57 36 28 26Z','#74d9cd',ink,1.2);
    for(const [x,h] of [[36,3],[48,5],[63,6],[77,4]])line(c,[x,12+h,x,26+h],p[1],1.5);
    oval(c,58,9,34,8,'#d3efc3',ink,2.1);
    path(c,'M24 27 Q59 41 93 27 L93 32 Q63 46 25 32Z',p[1],ink,1.35);
  }else if(id==='Lab'){
    path(c,'M123 25 Q125 -15 159 -20 Q194 -17 200 24Z','#a6bad5',ink,2.4);
    path(c,'M129 20 Q135 -10 157 -15 Q146 -6 143 21Z','#c4e5e1');
    path(c,'M154 -16 Q145 -2 145 22 M164 -15 Q178 0 181 22',null,'#667e9c',1.7);
    prism(c,121,23,80,6,5,4,p[1],p[2],p[0],ink,1.9);
    line(c,[159,-21,159,-27],ink,1.65);oval(c,159,-28,3,3,'#f5a769',ink,.95);
  }else if(id==='Ward'){
    prism(c,27,16,58,14,9,8,p[1],p[2],p[0],ink,2);
    for(const xx of [32,45,58,71]){box(c,xx,18,8,8,'#f0d7a4',ink,2,.95);}
  }else if(id==='OPD'){
    path(c,'M19 26 L23 10 Q56 -3 84 7 L94 25Z','#51badd',ink,2);
    for(const xx of [31,48,64,80])line(c,[xx,12,xx+2,24],'#b3f1e1',2);
  }else if(id==='Dental'){
    for(let i=0;i<3;i++)prism(c,29+i*18,19-(i%2)*6,14,12+(i%2)*6,7,4,p[0],cream,p[1],ink,1.5);
  }
}
function lighthouse(c,x,y,s){
  at(c,x,y,s,()=>{
    oval(c,7,4,28,6,'#4a7c714f');
    path(c,'M-15 1 L-9 -41 L8 -41 L15 1 Q1 8 -15 1Z','#fff0c5',ink,1.55);
    path(c,'M-12 -15 L-11 -23 Q0 -21 11 -24 L12 -16 Q0 -12 -12 -15Z','#eb7057',ink,.75);
    box(c,-10,-52,20,12,'#acd9cd',ink,1,1.45);
    for(const xx of [-6,0,6])line(c,[xx,-52,xx,-41],ink,1);
    box(c,-13,-42,26,3,'#546779',ink,.5,1.2);
    poly(c,[-14,-53,0,-62,14,-53],'#ec7155',ink,1.55);
    line(c,[0,-62,0,-65],ink,1.3);
    box(c,-3,-5,6,8,'#657781',ink,1.6,.9);
  });
}
function quay(c,x,y,s){
  at(c,x,y,s,()=>{
    // Pontoon and its pilings follow the same bearing as the campus's long shore.
    for(let k=0;k<13;k++){
      const xx=k*5.6,yy=k*1.5;
      poly(c,[xx,yy,xx+5,yy+1.4,xx+12,yy-6,xx+7,yy-7.5],k%3?'#dcaa73':'#e6b97e',ink,.8);
      if(k%4===0){box(c,xx+1,yy-2,2.7,8,'#9e7254',ink,.5,.65);}
    }
    line(c,[6,-10,32,-3,55,3,74,8],'#805d4f',.9);
    for(const k of [1,5,9,12]){const xx=k*5.6,yy=k*1.5;line(c,[xx+1,yy+1,xx+1,yy-8],ink,1.75);}
    sailboat(c,45,19,.6,true);
  });
}
// Oversized roof sculptures let players identify a destination before reading its sign.
function sculpture(c,glyph,x,y,s=1){
  at(c,x,y,s,()=>{
    c.lineJoin='round';c.lineCap='round';
    oval(c,4,3,31,6,'#34445155');
    if(glyph==='kit'){
      c.rotate(-.09);
      path(c,'M-15 -39 L-15 -49 Q-15 -55 -8 -55 L9 -55 Q15 -55 15 -49 L15 -41 L9 -41 L9 -48 L-9 -48 L-9 -39Z','#fcbe71',ink,3);
      poly(c,[-30,-39,-18,-47,32,-47,22,-39],'#ff9e7a',ink,2.7);
      poly(c,[22,-39,32,-47,33,-11,24,-4],'#9d4553',ink,2.7);
      box(c,-31,-40,56,37,'#f46656',ink,5,3);
      cross(c,-3,-22,12,'#fff4d8',ink);
      for(const k of [-24,17]){box(c,k,-36,4,6,'#ffe2a1',ink,.8,1.2);line(c,[k,-8,k+3,-8],'#c64f50',1.5);}
    }else if(glyph==='pill'){
      c.rotate(-.51);c.translate(1,-19);
      box(c,-37,-15,74,31,'#f8e9cc',ink,15,3.1);
      c.save();c.beginPath();c.roundRect(-37,-15,74,31,15);c.clip();
      box(c,-38,-17,39,35,'#fc7759',null,0);
      poly(c,[-40,4,37,-1,39,17,-40,17],'#78645945');
      line(c,[-26,-9,-12,-9],'#ffd7ad',3.3);line(c,[8,-9,20,-9],'#fffdf0',3.4);c.restore();
      line(c,[.5,-13,.5,13],ink,2.3);
    }else if(glyph==='board'){
      c.rotate(.12);prism(c,-20,-50,38,46,6,4,'#ffcd58','#ffe9a1','#c28455',ink,2.8);
      box(c,-15,-44,29,34,'#fff3d6',ink,1.4,1.7);
      box(c,-8,-55,17,9,'#6cbbc0',ink,2.5,2);
      for(let i=0;i<3;i++){line(c,[-11,-35+i*8, -9,-33+i*8,-5,-38+i*8],'#247d78',1.7);line(c,[-2,-35+i*8,10,-35+i*8],'#7c7d73',1.3);}
      c.translate(19,-15);c.rotate(.34);box(c,-3,-26,6,29,'#f47867',ink,1,1.5);poly(c,[-3,3,3,3,0,10],'#ffc987',ink,1.3);
    }else if(glyph==='bandage'){
      c.rotate(-.37);box(c,-34,-31,67,26,'#f7bb78',ink,12,2.8);box(c,-9,-30,21,24,'#ffe5a8','#b27e64',4,1.8);
      for(let a=-25;a<28;a+=8){if(a>-12&&a<14)continue;for(let b of [-23,-15])oval(c,a,b,1.6,1.6,'#a1785d');}
      for(let a=-5;a<10;a+=4)line(c,[a,-25,a,-13],'#e3b781',.8);
    }else if(glyph==='cross'){
      c.save();c.translate(0,-22);c.rotate(-.07);cross(c,4,2,24,'#b85151',ink);cross(c,-1,-2,24,'#fc6658',ink);
      line(c,[-6,-21,5,-21],'#ffbf8d',2.6);line(c,[-20,-6,-12,-6],'#ffbf8d',2.6);c.restore();
    }else if(glyph==='scope'){
      path(c,'M-23 -43 Q-29 -14 -10 -15 Q9 -17 2 -41',null,ink,8);
      path(c,'M-23 -43 Q-29 -14 -10 -15 Q9 -17 2 -41',null,'#58c9bb',4);
      path(c,'M-10 -14 Q-9 1 6 -3 Q18 -4 19 -22',null,ink,6);
      path(c,'M-10 -14 Q-9 1 6 -3 Q18 -4 19 -22',null,'#ffcd65',2.8);
      for(let bx of [-23,2]){box(c,bx-3,-47,6,10,'#fff6dc',ink,3,1.8);}
      oval(c,20,-27,8,7,'#b3ded3',ink,2.4);oval(c,20,-27,4,3.5,'#748ea2',ink,1);
    }else if(glyph==='bottle'){
      c.rotate(-.11);
      box(c,-18,-47,36,42,'#d76c43',ink,6,2.6);
      box(c,-21,-52,41,12,'#85cfb2',ink,2.8,2.3);
      for(let xx=-15;xx<16;xx+=5)line(c,[xx,-50,xx,-43],'#488d82',1.2);
      box(c,-17,-35,34,20,'#fff0b9',ink,1.5,1.2);cross(c,0,-25,6.4,'#ec705b');
      line(c,[-14,-10,7,-9],'#ee9a62',2.3);
    }else if(glyph==='tooth'){
      c.rotate(.09);
      path(c,'M1 -46 Q-17 -58 -26 -39 Q-31 -24 -19 -9 Q-9 8 -5 -10 Q-2 -22 1 -20 Q5 -20 7 -8 Q10 7 17 -6 Q32 -34 24 -45 Q17 -55 1 -46Z','#fff5d9',ink,3.1);
      path(c,'M17 -44 Q24 -35 16 -18 Q8 -4 13 -4 Q25 -14 26 -31 Q27 -42 21 -46Z','#a3d9d1');
      path(c,'M-17 -36 Q-15 -43 -8 -42',null,'#fff',3.4);path(c,'M-4 -44 Q2 -39 8 -43',null,'#bfad98',1.6);
    }else if(glyph==='flask'){
      c.rotate(.085);
      path(c,'M-8 -55 L9 -55 L9 -49 L6 -48 L6 -34 L25 -11 Q29 -5 22 -3 L-23 -3 Q-29 -5 -26 -11 L-6 -34 L-6 -48 L-9 -48Z','#c0eaf0',ink,2.8);
      path(c,'M-17 -19 Q-8 -24 1 -19 Q9 -15 16 -19 L23 -9 Q25 -6 20 -6 L-20 -6 Q-24 -6 -22 -10Z','#8f6ce1');
      for(const [a,b] of [[-12,-12],[2,-11],[-1,-27],[4,-37]])oval(c,a,b,1.8,1.8,'#f2edff');
      line(c,[-7,-52,7,-52],'#fff5d9',2.4);line(c,[-13,-24,-6,-33],'#fff9d9',2.2);
    }else if(glyph==='moon'){
      path(c,'M3 -54 Q-20 -48 -24 -28 Q-24 -5 -1 -3 Q17 -4 25 -20 Q9 -13 0 -24 Q-8 -36 3 -54Z','#ffce5e',ink,2.6);
      for(const [sx,sy,sz] of [[15,-37,6],[27,-48,4]])poly(c,[sx,sy-sz,sx+2,sy-2,sx+sz,sy,sx+2,sy+2,sx,sy+sz,sx-2,sy+2,sx-sz,sy,sx-2,sy-2],'#fff0a1',ink,1);
    }else if(glyph==='speech'){
      path(c,'M-24 -45 Q-32 -42 -31 -34 L-30 -23 Q-29 -17 -22 -16 L-16 -16 L-16 -7 L-5 -16 L8 -16 Q16 -16 16 -24 L15 -37 Q15 -45 7 -45Z','#fdad79',ink,2.8);
      path(c,'M-3 -33 Q-10 -33 -9 -25 L-8 -16 Q-8 -10 0 -10 L10 -10 L18 -3 L18 -11 L22 -11 Q29 -12 28 -18 L28 -26 Q26 -33 21 -33Z','#a3d4e5',ink,2.5);
      for(const xx of [-22,-15,-8])oval(c,xx,-31,2,2,ink);for(const xx of [.5,8,15])oval(c,xx,-21,1.8,1.8,ink);
    }
  });
}
// Sidewalls, roof ridges and window reflections all recede toward the same vanishing direction.
function sidewall(c,x,y,h,d,dy,p) {
  poly(c,[x,y,x+d,y-dy,x+d,y+h-dy,x,y+h],p[1],ink,2.3);
  for(let k=5;k<d-3;k+=9){
    const z=k*dy/d;
    poly(c,[x+k,y+16-z,x+k+6,y+16-z-6*dy/d,x+k+6,y+40-z-6*dy/d,x+k,y+40-z],'#65a7b3',ink,1.3);
    line(c,[x+k+1,y+20-z,x+k+4,y+17-z],'#b6eaeb',1.5);
  }
  line(c,[x+d-3,y+3-dy,x+d-3,y+h-5-dy,x+d-1,y+h-5-dy],mix(p[0],'#ffffff',.4),2.1);
}
function awning(c,x,y,w,p) {
  const n=9,pitch=w/n;
  for(let j=0;j<n;j++){
    const top=j%2?cream:p[0],bot=j%2?'#e8c892':p[1];
    poly(c,[x+j*pitch+4,y,x+(j+1)*pitch+4,y,x+(j+1)*pitch,y+9,x+j*pitch,y+9],top,ink,.85);
    box(c,x+j*pitch,y+8.6,pitch,5,bot,ink,1.8,1.1);
  }
  line(c,[x+4,y,x+w+4,y],ink,1.8);
}
function stock(c,x,y,w,h,seed) {
  prism(c,x,y,w,h,3,3,'#736d65','#d1c198','#72636a',ink,1.45);
  const colors=['#f69264','#69cfb9','#dab9ea','#ffd273','#7abbe1','#f2e5bf'];
  for(let j=0;j<2;j++) {
    const base=y+(j+1)*(h-1)/2;
    box(c,x+2,base-2,w-4,2,'#e6c498',ink,0,.7);
    for(let k=0;k<Math.floor((w-4)/8);k++){
      const a=x+3+k*8,b=(k*3+j*7+seed)%11,hh=6+b*.46;
      box(c,a,base-2-hh,5.8,hh,colors[(k+j+seed)%6],ink,1,.75);
      if((k+j)%2){box(c,a+1,base-3-hh,3.8,2.2,cream,ink,.4,.5);}
      else line(c,[a+.7,base-2-hh*.57,a+4.7,base-2-hh*.57],cream,1.6);
    }
  }
}
function roof(c,id,p) {
  const [a,side,tint]=p,dx=25,dy=18;
  if(id==='Registration'||id==='Meeting'){
    const ridge=id==='Meeting'?22:17;
    poly(c,[8,43,33,25,49+25,ridge-18,262+25,ridge-18,260,43],a,ink,2.4);
    poly(c,[8,43,49,ridge,253,ridge,261,43],tint,ink,2.3);
    for(let k=23;k<247;k+=17)line(c,[k,40,Math.max(k+2,50),ridge+2],mix(a,side,.2),1.2);
    poly(c,[258,43,253,ridge,278,ridge-18,286,25],side,ink,1.8);
  }else if(id==='Lab'||id==='Storage'){
    const tooth=id==='Lab'?3:4,step=246/tooth;
    for(let k=0;k<tooth;k++){
      const x=13+step*k;
      poly(c,[x,42,x+23,22,x+step+23,5,x+step,23],a,ink,1.9);
      poly(c,[x,42,x+step,23,x+step,42],tint,ink,1.7);
      line(c,[x+step*.48,38,x+step-6,29,x+step-6,37],side,1.2);
    }
  }else if(id==='Ward'||id==='Dental'){
    path(c,'M8 42 Q10 16 36 16 L240 16 Q259 16 263 42 Z',tint,ink,2.5);
    path(c,'M8 42 Q10 16 36 16 L60 -1 L260 -1 Q276 0 287 22 L263 42 Q259 16 240 16 L36 16 Q16 16 8 42Z',a,ink,2.1);
    for(let xx=60;xx<250;xx+=32)line(c,[xx,13,xx+15,2],side,1);
  }else{
    prism(c,7,34,255,10,dx,dy,side,tint,a,ink,2.4);
    poly(c,[15,31,33,18,276,18,258,31],a,ink,1.3);
    for(let x=42;x<250;x+=33)line(c,[x,29,x+12,20],mix(a,side,.2),1.25);
    if(id==='Emergency'||id==='OPD'){
      prism(c,151,19,67,8,13,10,a,cream,side,ink,1.9);
      for(let x=157;x<211;x+=9)line(c,[x,21,x+5,21],side,1.6);
    }
  }
  prism(c,6,43,258,7,24,18,p[0],p[2],side,ink,2);
}
function nameboard(c,r,p,x=99,y=22,w=157) {
  const h=32;
  poly(c,[x+4,y+4,x+w-3,y+4,x+w+2,y+10,x+w+2,y+h+3,x+3,y+h+3],p[1],ink,1.7);
  box(c,x,y,w,h,cream,ink,5,2.5);
  for(const px of [x+6,x+w-6])oval(c,px,y+6,1.1,1.1,'#ac825a');
  text(c,r.name,x+w/2,y+11.8,17.5,ink,800,w-16);
  text(c,p[3],x+w/2,y+25.3,6.3,p[1],800,w-19);
}
function screen(c,x,y,w=22,h=14){
  prism(c,x,y,w,h,2,2,'#415669','#9cc6c9','#536477',ink,1.5);
  box(c,x+2,y+2,w-4,h-4,'#338394',null,1);
  line(c,[x+3,y+h*.55,x+w*.3,y+h*.55,x+w*.4,y+h*.32,x+w*.53,y+h*.76,x+w*.63,y+h*.45,x+w-3,y+h*.45],'#a0f2cb',1);
  box(c,x+w*.44,y+h,3,4,ink);box(c,x+w*.26,y+h+3.2,w*.43,1.7,ink);
}
function cot(c,x,y,w,p){
  for(const xx of [x+3,x+w-7]){box(c,xx,y+5,3,9,'#aeb5ad',ink,1,.9);oval(c,xx+2,y+14,2.7,2.5,ink);}
  prism(c,x,y,w,7,8,8,'#bbc9c4',cream,'#839caa',ink,1.7);
  poly(c,[x+13,y-1,x+17,y-8,x+w+7,y-8,x+w,y+1],p[0],ink,1.2);
  box(c,x+3,y-9,13,6,cream,ink,2,.85);
  line(c,[x+w-1,y+1,x+w-1,y-6],ink,1.7);
}
function exhibits(c,id,p) {
  // The centre bay remains open so the moving staff are legible against a quiet back wall.
  const clinical=['Emergency','Treatment','OPD','Ward'].includes(id);
  if(clinical){
    windowPane(c,23,69,57,28,3,id==='Ward');
    prism(c,22,104,56,15,4,3,'#afc9c0',cream,'#779c9e',ink,1.3);
    screen(c,26,94);cot(c,179,112,64,p);
    line(c,[247,109,247,73,237,73],ink,1.7);box(c,235,75,7,10,'#a9ded4',ink,1.7,1);line(c,[239,85,239,95,245,102],'#477f88',.9);
    windowPane(c,176,68,62,26,3,id==='Ward');
  }else if(id==='Registration'){
    windowPane(c,22,70,50,32,2);prism(c,22,107,48,13,3,3,p[0],p[2],p[1],ink,1.3);
    box(c,199,69,45,41,'#bf8753',ink,2,1.4);
    for(let j=0;j<3;j++){const x=204+j*12,y=75+j%2*7;box(c,x,y,9,15,cream,ink,.7,.8);line(c,[x+2,y+5,x+7,y+5],'#8e8b87',.8);}

  }else if(id==='Dental'){
    windowPane(c,25,69,52,34,2);screen(c,202,70,34,21);
    line(c,[170,111,184,99,183,82,175,81],ink,3);oval(c,173,83,7,3,'#f6ba60',ink,1.2);
    prism(c,188,117,40,4,4,3,'#79929f',cream,'#9fb3b2',ink,1.2);
    path(c,'M185 93 Q184 87 190 86 Q195 86 197 92 L202 104 L223 105 Q231 105 231 110 L206 113 Q201 113 198 108 Z',p[0],ink,1.6);
  }else if(id==='Lab'){
    stock(c,24,67,44,41,5);prism(c,176,104,69,13,4,3,'#a8b5c4',cream,'#6f8194',ink,1.5);screen(c,212,84);
    for(let i=0;i<3;i++){const x=183+i*8;line(c,[x,91,x,98],ink,2.4);poly(c,[x-1,95,x-4,103,x+4,103,x+1,95],i%2?'#64c6c6':'#edac72',ink,.8);}
  }else if(id==='Meeting'){
    windowPane(c,24,67,48,30,2);box(c,185,65,59,29,'#c9ead6',ink,1,1.5);
    for(let i=0;i<3;i++)box(c,192+i*8,82-i*3,5,8+i*3,p[1],null,.5);
    for(let j=0;j<3;j++)box(c,188+j*17,105,12,12,'#d19cbf',ink,3,1);
    prism(c,179,103,61,5,6,4,'#bf875e','#efbc82','#9c6c50',ink,1.3);
  }
}
// Both pharmacy rooms use the same amber glass, paper labels and teal joinery as the review counter.
function medicineBay(c,x,y,w,h){
  // Shelves have a deep back, slim rails and alternating silhouettes for bottles, cartons and foil strips.
  prism(c,x,y,w,h,4,4,'#4b706b','#bed0ac','#385858',ink,1.35);
  box(c,x+3,y+3,w-6,h-5,'#a9ba9d',null,.5);
  const n=Math.floor((w-6)/11);
  for(let row=0;row<2;row++){
    const rail=y+Math.round((h-3)*(row+1)/2);
    for(let j=0;j<n;j++){
      const xx=x+5+j*(w-9)/n,kind=(row+j*2)%4;
      if(kind===0){
        path(c,`M${xx} ${rail-3}v-7q0-2 2-3v-2h4v2q2 1 2 3v7Z`,'#b57240',ink,.7);
        box(c,xx+1.5,rail-16,5,2.9,'#f5dfab',ink,.55,.65);
        box(c,xx+.7,rail-9,6.6,4,'#fff2cc',null,.3);
      }else if(kind===1){
        prism(c,xx,rail-15,7.1,12,2,1.6,'#f3e6c5','#fff5d8','#b9c7bb',ink,.67);
        box(c,xx+.6,rail-13.6,5.9,3.2,'#72b2aa',null,.2);
      }else if(kind===2){
        box(c,xx,rail-12,8,9,'#e1e1ca',ink,.7,.65);
        for(const dx of [2.1,5.6])for(const dy of [9.6,6.2])oval(c,xx+dx,rail-dy,1.1,1.1,'#96b8ad','#637c77',.4);
      }else{
        box(c,xx,rail-12,7.6,9,'#f1dfbd',ink,1.3,.65);
        box(c,xx+.4,rail-14,6.8,3,'#d39069',ink,.5,.64);
        box(c,xx+.7,rail-8.7,6,2,'#f8f4da',null,.3);
      }
    }
    prism(c,x+1,rail-2,w-2,2.7,2,1,'#d8bd8d','#f5dfad','#8d8975',ink,.73);
  }
}
function prescriptionPaper(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);c.rotate(-.12);
  poly(c,[0,0,13,-1,17,8,4,9],cream,ink,1);
  line(c,[4,2,8,1.7,8.5,3.5,5.2,4.2,7.2,1.9,6.4,6.5],ink,.76);
  line(c,[9.7,3.4,13,3, 13.8,4.7,10.3,5.1],'#799e8d',.64);
  c.restore();
}
function dispensary(c,r){
  const p=districts.Pharmacy;
  // A low contemporary public counter under a sweeping curved canopy.
  poly(c,[3,130,29,105,293,106,303,117,278,140,15,140],'#415a5548');
  prism(c,8,128,253,7,30,23,'#c09b71','#f6dfac','#9c916f',ink,1.6);
  prism(c,23,53,231,72,26,20,'#e8e4bc','#d5e5bd','#568e87',ink,2.25);
  box(c,29,60,215,42,'#d3e0c3',null,0);
  for(let xx=35;xx<245;xx+=17)line(c,[xx,61,xx,99],'#bdceb6',.55);
  for(let yy=66;yy<100;yy+=10)line(c,[30,yy,245,yy],'#bdceb6',.55);
  medicineBay(c,37,67,54,44);medicineBay(c,194,68,45,41);
  box(c,106,66,48,19,'#f3edcf','#799b86',2,1);
  text(c,'℞',116,75,13,'#26736b',800);
  line(c,[128,72,148,72,148,75,128,75],'#9ab7a3',1);
  line(c,[129,79,141,79],'#9ab7a3',1);
  for(const x of [23,245])prism(c,x,55,7,69,4,4,'#b99766','#e0c587','#937959',ink,1.1);
  for(let x=266;x<280;x+=3)line(c,[x,63-(x-266)*.65,x,113-(x-266)*.65],'#386e69',1.25);
  path(c,'M8 48Q11 32 30 28L248 28 278 11 294 18 270 47 255 59H26Q13 59 8 54Z','#26786e',ink,2.4);
  path(c,'M8 47Q12 32 29 28L251 28 279 10Q289 8 293 16L264 37Q259 40 250 40H28Q19 41 15 48Z','#76c0aa',ink,1.6);
  line(c,[18,49,245,49,258,47,281,31],'#ecd27e',2.5);
  roofLandmark(c,'Pharmacy',p);sculpture(c,'pill',55,11,1.32);
  nameboard(c,r,p,100,19,150);
  // Hanging ticket clip and an illuminated review window, clear of the staff at x=150.
  line(c,[174,60,174,65,187,65,187,60],'#37635d',1);
  box(c,174,65,13,8,'#f6d88c',ink,.9,.75);line(c,[177,69,184,69],'#478472',.95);
  planter(c,16,124,22,8);planter(c,236,123,20,8);
}
function medicineStore(c,r){
  const p=districts.Storage;
  poly(c,[3,132,31,110,293,106,302,116,276,139,12,139],'#415a5548');
  prism(c,7,127,251,8,31,22,'#b79e7b','#ece0ba','#9b977e',ink,1.8);
  prism(c,19,44,235,80,27,21,'#b9c7ad','#dae3c1','#69897f',ink,2.35);
  box(c,25,59,222,64,'#819f95',null,0);
  for(let x=25;x<243;x+=18)line(c,[x,60,x,117],'#91aaa0',.65);
  // A glass-fronted cabinet for refrigerated items alongside the open medicine shelving.
  prism(c,25,63,41,58,7,4,'#ede6cc','#f7efd5','#99aaa0',ink,1.5);
  box(c,28,67,32,44,'#7dbcb9',ink,1.5,.85);
  for(let row=0;row<2;row++){
    const y=82+row*19;
    for(let j=0;j<3;j++){
      box(c,31+j*8,y-6,5,9,j%2?'#b3d1bb':'#cadfc6','#69968a',1,.45);
      box(c,31.5+j*8,y-7.5,4,2,'#e0e8ce',null,.4);
    }
    line(c,[29,y+4,59,y+4],'#416f6f',1.1);
  }
  poly(c,[28,83,40,68,49,68,30,92],'#edf8dd65');
  line(c,[62,82,62,96],ink,1.2);line(c,[31,115,54,115],'#8da199',1);
  medicineBay(c,75,66,50,51);medicineBay(c,177,66,63,51);
  prism(c,137,74,20,30,3,3,'#eddfb2','#fdf1cd','#9eae98',ink,.9);
  line(c,[141,80,154,80,154,84,141,84],'#8ba994',.8);line(c,[142,89,151,89],'#8ba994',.8);
  // Asymmetric clerestory exposes the long aisle and its steel supports.
  poly(c,[7,49,31,27,238,9,284,-2,294,8,265,33],'#b1c5a9',ink,2.45);
  poly(c,[8,49,26,32,243,14,263,31,254,48],'#93c0b4',ink,2.1);
  for(let x=34;x<242;x+=33){const y=30-(x-34)*.072;
    poly(c,[x,y,x+24,y-2,x+27,y+6,x+3,y+9],'#cee3c7','#628e86',.85);
  }
  prism(c,9,46,247,8,33,20,'#426f6a','#c4d5ac','#617e70',ink,2.05);
  for(const x of [20,245])prism(c,x,53,6,70,4,3,'#5b887e','#c5d5ae','#486f6e',ink,1.35);
  nameboard(c,r,p,101,20,148);
  prism(c,29,22,55,9,12,8,'#3f756b','#d1d9a5','#45736d',ink,1.5);
  sculpture(c,'bottle',56,20,1.25);
  planter(c,232,126,20,6);
}

function department(c,r,p){
  const id=r.id,[a,side,tint]=p;
  poly(c,[4,130,34,108,295,108,302,116,273,138,6,138],'#54657649');
  prism(c,6,128,255,7,29,21,'#c0aa8f','#ffe3b0','#9c987d',ink,1.7);
  sidewall(c,258,43,84,26,20,p);
  box(c,12,45,246,81,tint,ink,1.5,2.2);
  box(c,19,60,231,60,mix(tint,'#eee3be',.57),ink,2,1.6);
  box(c,20,61,229,6,mix(tint,side,.30),null,0);
  for(let k=27;k<247;k+=14)line(c,[k,114,k-6,121],mix(tint,side,.23),.75);
  box(c,20,119,230,5,p[0],ink,1,1.3);
  for(const x of [14,249])prism(c,x,57,7,67,3,3,cream,tint,p[1],ink,1.35);
  interiorMural(c,id,p);
  roof(c,id,p);exhibits(c,id,p);
  if(['Emergency','Treatment','OPD','Storage','Lab'].includes(id))vent(c,211,20,p);
  if(id==='Registration'||id==='Pharmacy'||id==='Dental')awning(c,18,55,232,p);
  else{prism(c,11,54,244,5,5,4,a,tint,side,ink,1.35);}
  for(const x of [14,246]){box(c,x,66,6,8,'#ffd478',ink,1.3,1);line(c,[x-1,65,x+7,65],ink,1.5);}
  prism(c,31,29,45,5,8,5,side,tint,a,ink,1.5);
  roofLandmark(c,id,p);
  const special=id==='Emergency'||id==='Pharmacy';
  sculpture(c,p[4],56,special?10:24,id==='Lab'?1.20:special?1.28:1.19);
  nameboard(c,r,p);
  if(['Emergency','Treatment','OPD','Ward','Lab','Meeting','Storage','Dental'].includes(id)){
    planter(c,12,123,21,8);planter(c,230,123,21,8);
  }
}
function counter(c,type){
  const p=districts[type],w=type==='Information'?129:141,x=(300-w)/2;
  if(type==='Pharmacy'){
    prism(c,66,111,151,18,9,6,'#328a7d','#f8dfac','#356c67',ink,1.8);
    box(c,69,115,144,11,'#e5d5a2',ink,1.1,.85);
    for(let x=75;x<210;x+=10)line(c,[x,116,x,125],'#c7b98e',.75);
    path(c,'M62 109Q63 106 70 105L217 105 227 99 229 103 219 111H68Q63 113 62 109Z','#f7e5ba',ink,1.6);
    prism(c,78,92,22,14,2.6,2.2,'#356663','#9ab9a1','#4b6f67',ink,1.2);
    box(c,80,94,17,9,'#c7dfc0',null,.55);line(c,[82,97,93,97,93,99,82,99],'#669f90',.68);
    prescriptionPaper(c,166,102,.9);line(c,[173,103,181,100],'#455d56',1);
    box(c,198,92,11,10,'#ae733f',ink,1.8,1);box(c,199,91,9,2,'#eee2b9',ink,.5,.75);
    box(c,199,96,9,3,'#e7e2bd',null,.45);
    return;
  }

  prism(c,x,112,w,18,7,6,p[0],cream,p[1],ink,2);
  box(c,x+5,116,w-10,9,p[2],ink,2,1);
  for(const xx of [x+9,x+w-14])box(c,xx,118,4,5,p[0],null,1);
  line(c,[x+12,127,x+w-9,127],p[1],1.3);
  if(type==='Information')cross(c,151,120,5,p[0],ink);
  else {screen(c,x+9,98,19,12);box(c,x+w-24,106,13,4,cream,ink,1,1);}
}
function rotunda(c,r){
  const p=districts.Information;
  oval(c,154,124,143,12,'#62634f45');prism(c,20,127,236,6,24,15,'#e5b28b','#ffe0a7','#b38d78',ink,1.6);
  prism(c,28,54,216,71,25,16,'#d8d69f','#fff2c5','#927b73',ink,2.3);
  windowPane(c,37,68,42,43,2);windowPane(c,193,68,41,43,2);
  box(c,84,68,101,52,'#f8dfad',ink,2,1.6);
  for(const x of [30,79,185,235])prism(c,x,57,6,66,3,3,cream,p[2],p[1],ink,1.4);
  path(c,'M12 55 Q21 18 71 12 L212 12 Q252 12 270 42 L260 57Z','#ffab7d',ink,2.5);
  path(c,'M33 40 Q51 20 81 18 L204 18 Q227 18 245 37 L228 44 L52 48Z','#ffd79f',ink,1.5);
  for(const x of [32,80,185,222])line(c,[x,50,x+15,22],p[1],1.4);
  prism(c,10,54,250,8,18,13,p[0],p[2],p[1],ink,2.1);
  sculpture(c,'cross',64,19,1.10);
  nameboard(c,r,p,101,29,147);
}
function elevator(c,floor){
  const a=floor===2?'#7784c8':'#379aa7',s='#43617a',light='#c2eadb';
  poly(c,[3,135,29,112,295,111,302,119,279,138,4,138],'#47656a47');
  for(const x of [6,205]){
    prism(c,x+5,118,75,10,15,13,'#d2ae84',cream,'#849699',ink,1.5);
    poly(c,[x+2,116,x+32,65,x+83,65,x+67,116],'#c3986d',ink,2);
    for(let j=0;j<8;j++){const yy=113-j*6.2,l=x+5+j*3.38,r=x+68+j*1.72;
      poly(c,[l,yy,r,yy,r+1.6,yy-3.5,l+2,yy-3.5],j%2?'#f5d297':'#ffe6b5',ink,.8);}
    line(c,[x+1,115,x+27,63,x+29,48],ink,3.1);line(c,[x+68,115,x+84,63,x+84,48],ink,3.1);
    line(c,[x+1,111,x+27,59,x+29,46],'#efb954',2);line(c,[x+69,111,x+84,59,x+84,47],'#efb954',2);
  }
  prism(c,94,39,108,88,23,17,s,light,'#476d80',ink,2.7);
  prism(c,91,34,115,8,24,18,a,light,s,ink,2.3);
  for(const x of [96,193])prism(c,x,46,5,80,2,2,light,cream,a,ink,1.3);
  box(c,108,54,82,74,'#3a5067',ink,2,2);
  windowPane(c,113,59,74,68,2);line(c,[151,59,151,126],ink,2.4);
  for(const x of [144,156])line(c,[x,89,x,98],cream,2);
  box(c,128,46,47,8,'#395266',ink,1.6,1.2);
  prism(c,100,117,3,7,2,1,a,cream,s,ink,.8);
  box(c,114,8,72,27,cream,ink,5,2.3);text(c,'ลิฟต์',150,20,17,ink,800);
  for(const x of [7,209]){
    box(c,x+3,41,76,18,'#ffe298',ink,3,1.7);
    text(c,floor===2?'ลงชั้น 1':'ขึ้นชั้น 2',x+41,49,10.5,ink,800);
  }
  for(const x of [8,270])planter(c,x,122,21,9);
}
function entrance(c,r){
  const p=['#35a8a7','#32677d','#a7e7d6','MAIN ENTRANCE'];
  poly(c,[0,126,30,106,289,107,300,120,275,138,3,138],'#3f566646');
  prism(c,8,125,254,9,34,21,'#dfb585',cream,'#9b9c83',ink,2);
  prism(c,17,46,27,80,19,14,'#e8bf80','#ffe7aa','#ad8b69',ink,2.4);
  prism(c,230,46,27,80,20,14,'#e8bf80','#ffe7aa','#ad8b69',ink,2.4);
  path(c,'M10 54 Q30 -5 137 -9 Q237 -12 267 39 L248 60 Q228 13 142 13 Q61 13 32 62Z',p[0],ink,3);
  path(c,'M17 42 Q39 -4 140 -7 Q222 -8 254 29 Q203 -3 144 1 Q62 2 28 43Z',p[2],ink,1.5);
  windowPane(c,46,71,38,48,2);windowPane(c,190,71,36,48,2);
  for(const x of [18,232]){box(c,x,47,25,10,'#75c6c0',ink,2,1.4);box(c,x+1,69,23,6,'#f6d597',ink,1,1);}
  nameboard(c,r,p,69,29,140);
  for(const x of [7,239])planter(c,x,119,32,14);
}
function lounge(c,r){
  const p=['#7cab6d','#49766c','#d2e693','SKY GARDEN'];
  prism(c,11,116,241,13,32,21,'#a5b89b','#daecc2','#7c928b',ink,2.2);
  for(const x of [15,236])prism(c,x,56,7,59,6,4,'#f4c585',cream,'#ac8b69',ink,1.5);
  prism(c,7,44,248,7,27,19,p[0],p[2],p[1],ink,2.1);
  for(let x=9;x<253;x+=22)prism(c,x,40,6,5,29,22,'#d79f6c','#ffe0a3','#a68966',ink,1.1);
  for(const x of [19,206]){planter(c,x,94,38,14);tree(c,x+19,99,.51,'lime');}
  bench(c,56,104,44);bench(c,164,104,44);nameboard(c,r,p,79,25,125);
}
function building(c,r,floor){
  c.save();c.translate(r.x,r.y);c.scale(r.w/300,r.h/140);
  if(r.kind==='lift'||r.id.startsWith('Core'))elevator(c,floor);
  else if(r.id==='Lounge')lounge(c,r);
  else if(r.id==='Entrance')entrance(c,r);
  else if(r.id==='Information')rotunda(c,r);
  else if(r.id==='Pharmacy')dispensary(c,r);
  else if(r.id==='Storage')medicineStore(c,r);
  else if(districts[r.id])department(c,r,districts[r.id]);
  c.restore();
}
function makeSurface(width,height) {
  if(typeof OffscreenCanvas==='function')return new OffscreenCanvas(width,height);
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas;
}
function lowerStorey(c,floor){
  const z=floor===2?53:17;
  const pts=[];
  for(let i=0;i<island.length;i+=2)pts.push(projectPoint({x:island[i],y:island[i+1]}));
  poly(c,pts.flatMap(p=>[p.x+8,p.y+z+8]),floor===2?'#6dabbf':'#1a93a1');
  for(let i=0;i<pts.length;i++){
    const a=pts[i],b=pts[(i+1)%pts.length],dx=b.x-a.x,dy=b.y-a.y;
    if(dx>=0)continue;
    poly(c,[a.x,a.y,b.x,b.y,b.x,b.y+z,a.x,a.y+z],floor===2?'#9cb9ad':'#c09a74',ink,1.6);
    if(floor!==2)continue;
    // Each window follows the projected floor line; all mullions stay vertical.
    const count=Math.max(1,Math.round(Math.hypot(dx,dy)/63));
    for(let j=0;j<count;j++){
      const start=(j+.09)/count,end=(j+.91)/count;
      const x=a.x+dx*start,y=a.y+dy*start,ex=a.x+dx*end,ey=a.y+dy*end;
      poly(c,[x,y+14,ex,ey+14,ex,ey+z-6,x,y+z-6],j%3?'#649da1':'#75b1af','#506c72',.96);
      poly(c,[x+(ex-x)*.36,y+(ey-y)*.36+15,x+(ex-x)*.5,y+(ey-y)*.5+15,x+(ex-x)*.9,y+(ey-y)*.9+z-7,x+(ex-x)*.74,y+(ey-y)*.74+z-7],'#a1d1c955');
      line(c,[(x+ex)/2,(y+ey)/2+14,(x+ex)/2,(y+ey)/2+z-6],'#496b72',1.2);
    }
    line(c,[a.x,a.y+10,b.x,b.y+10],'#e4d5b3',5);
    line(c,[a.x,a.y+z-2,b.x,b.y+z-2],'#58787b',2.5);
  }
}
function staticGround(floor){
  const key='land'+floor;
  if(cache.has(key))return cache.get(key);
  const ratio=1.3,canvas=makeSurface(Math.ceil(VIEW_WIDTH*ratio),Math.ceil(VIEW_HEIGHT*ratio)),c=canvas.getContext('2d');
  c.scale(ratio,ratio);c.lineCap='round';c.lineJoin='round';panorama(c,floor);lowerStorey(c,floor);
  c.save();c.transform(...GROUND);surface(c,floor);c.restore();
  const items=[];
  function plant(x,y,draw){const p=projectPoint({x,y});items.push({p,draw});}
  const roof=floor===2;
  for(const side of [36,1143])for(let i=0;i<15;i+=3){
    const x=side+(i*7)%15,y=84+i*40;
    plant(x,y,()=>tree(c,0,0,.6+(i%2)*.13,roof?'pine':i%6?'lime':'sakura'));
  }
  for(const [x,y,k] of [[42,127,0],[36,280,1],[40,472,0],[34,641,1],[1158,131,1],[1166,349,0],[1161,521,1],[1144,649,0],[77,58,0],[147,51,0],[330,52,1],[698,52,0],[733,65,0],[1094,52,1]]){
    plant(x,y,()=>tree(c,0,0,k?.66:.75,roof?'pine':k?'sakura':'lime'));
  }
  for(const [x,y] of (roof?[[85,231],[1110,230],[504,584],[685,583]]:[[82,582],[1113,582],[49,218],[1148,444]])){
    plant(x,y,()=>streetLight(c,0,0,.70,roof));
  }
  for(const r of SCENERY[floor]){
    const x=r.x+r.w*.5,y=r.y+r.h;
    plant(x,y,()=>{c.transform(.96,.235,-.06,1.02,0,0);scenery(c,{...r,x:-r.w*.5,y:-r.h});});
  }
  items.sort((a,b)=>a.p.y-b.p.y);
  for(const {p,draw} of items){c.save();c.translate(p.x,p.y);draw();c.restore();}
  cache.set(key,canvas);return canvas;
}
// Store upright high-resolution building sprites. The street and the signs use different planes.
function roomSprite(r,floor) {
  const ready=typeof document==='undefined'||document.fonts?.check('700 17px "Noto Thai"','ประชาสัมพันธ์');
  const key=[floor,r.id,r.name,ready].join(':');
  if(cache.has(key))return cache.get(key);
  const ratio=1.65,w=324,h=228,canvas=makeSurface(Math.ceil(w*ratio),Math.ceil(h*ratio)),c=canvas.getContext('2d');
  c.scale(ratio,ratio);c.translate(10,82);c.lineJoin='round';c.lineCap='round';
  building(c,{...r,x:0,y:0,w:300,h:140},floor);
  cache.set(key,canvas);return canvas;
}
function inFacade(c,r,draw){
  c.save();c.transform(...buildingMatrix(r));c.translate(r.x,r.y);
  c.scale(r.w/300,r.h/140);draw();c.restore();
}
export function drawGround(c,floor,t){
  c.drawImage(staticGround(floor),0,0,VIEW_WIDTH,VIEW_HEIGHT);
  if(floor===2)return;
  c.save();c.lineCap='round';
  for(const [x,y] of [[210,201],[299,701],[339,119],[1499,175],[1675,766],[1048,67],[1258,136]]){
    const dx=Math.sin(t+x*.1)*4;
    line(c,[x+dx-7,y,x+dx-3,y+1,x+dx+5,y-1],'#a0e3d6',1.4);
  }
  c.restore();
}
export function drawRoom(c,floor,r,t=0) {
  inFacade(c,r,()=>{
    c.drawImage(roomSprite(r,floor),-10,-82,324,228);
    if(r.kind==='lift')for(let i=0;i<4;i++)box(c,133+i*8,48,4.5,3,'rgba(160,245,193,'+(.39+.6*(1+Math.sin(t*2-i))/2)+')',null,.8);
  });
}
export function drawRoomFront(c,r) {
  if(r.id==='Registration'||r.id==='Information'||r.id==='Pharmacy'){
    inFacade(c,r,()=>{c.lineJoin='round';c.lineCap='round';counter(c,r.id);});
  }
}
export function drawWorld(c,floor,t,objects){
  drawGround(c,floor,t);
  const rooms=[...objects].sort((a,b)=>projectPoint({x:a.doorX,y:a.doorY}).y-projectPoint({x:b.doorX,y:b.doorY}).y);
  for(const r of rooms)drawRoom(c,floor,r,t);
}
export function drawWorldForeground(c,floor,t,objects){for(const r of objects)drawRoomFront(c,r);}
