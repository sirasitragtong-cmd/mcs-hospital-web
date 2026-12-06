import {drawActor} from './world-actors.js';

const H=500;

const TAU=Math.PI*2;
function polygon(c,coords,fill,stroke,width=1.4){
  c.beginPath();c.moveTo(coords[0],coords[1]);
  for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
  c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function oval(c,x,y,rx,ry,color,tilt=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,TAU);c.fill();}
function line(c,points,color,width=1){
  c.beginPath();c.moveTo(points[0],points[1]);for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function rounded(c,x,y,w,h,r,fill,stroke,width=1.4){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function grad(c,y1,y2,stops){
  const g=c.createLinearGradient(0,y1,0,y2);for(const [n,v] of stops)g.addColorStop(n,v);return g;
}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function cloud(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  c.beginPath();c.moveTo(-36,2);c.quadraticCurveTo(-34,-6,-25,-5);c.bezierCurveTo(-25,-15,-13,-19,-3,-13);
  c.bezierCurveTo(4,-26,24,-22,26,-9);c.quadraticCurveTo(42,-11,45,1);
  c.quadraticCurveTo(48,6,35,6);c.lineTo(-31,7);c.quadraticCurveTo(-38,6,-36,2);c.closePath();
  c.fillStyle='#fff9f4';c.fill();c.beginPath();c.moveTo(-32,4);c.quadraticCurveTo(14,8,43,2);
  c.strokeStyle='#c5e5f2';c.lineWidth=2;c.stroke();c.restore();
}
function cross(c,x,y,size,fill,edge){
  polygon(c,[x-size*.3,y-size,x+size*.3,y-size,x+size*.3,y-size*.32,x+size,y-size*.32,x+size,y+size*.32,x+size*.3,y+size*.32,x+size*.3,y+size,x-size*.3,y+size,x-size*.3,y+size*.32,x-size,y+size*.32,x-size,y-size*.32,x-size*.3,y-size*.32],fill,edge,1.25);
}

// u and v follow the streets. z is height above the paving.
const ink='#203337', cream='#fff1bd';
function point(u,v,z=0){return [(u-v)*.94,(u+v)*.40-z];}
function footprint(c,points,z,fill,stroke=null,width=1.35){
  polygon(c,points.flatMap(([u,v])=>point(u,v,z)),fill,stroke,width);
}
function plot(c,u,v,w,d,z,fill,stroke=null,width=1.2){footprint(c,[[u,v],[u+w,v],[u+w,v+d],[u,v+d]],z,fill,stroke,width);}
function seam(c,a,b,z,color,width){line(c,[...point(...a,z),...point(...b,z)],color,width);}
const shore=[[-256,-96],[-190,-157],[-126,-164],[-114,-182],[-96,-192],[-12,-183],[25,-201],[115,-183],[149,-145],[207,-137],[249,-102],[254,-32],[245,10],[248,68],[196,104],[174,140],[116,161],[51,158],[20,182],[-34,177],[-78,190],[-142,157],[-178,160],[-234,115],[-230,72],[-253,40],[-246,-27]];
function bay(c,W){
  c.fillStyle=grad(c,0,500,[[0,'#56d9ed'],[.26,'#b1efdd'],[.32,'#4bc4ca'],[.64,'#24aebd'],[1,'#087d99']]);c.fillRect(0,0,W,H);
  const r=rng(840), horizon=W>580?82:121;
  for(let n=0;n<2;n++){
    let x=-85;const p=[x,horizon+10];while(x<W+80){x+=12+r()*45;p.push(x,horizon-3-r()*26+n*3);}p.push(W+80,horizon+10);
    polygon(c,p,n?'#76c7a2':'#9cdac0');
  }
  c.fillStyle='#71dbd4';c.fillRect(0,horizon+9,W,3);
  for(let i=0;i<(W*.53);i++){const x=r()*W,y=horizon+12+r()*(H-horizon-12),w=(1.5+r()*7)*(1+(y-horizon)/140);line(c,[x,y,x+w,y],r()>.5?'#8ce6d5':'#168fa7',r()*.65+.55);}
}
function island(c){
  const rim=shore.map(([u,v])=>[u*1.038,v*1.04]);
  footprint(c,rim,-14,'#1c94a3','#abedda',3.8);footprint(c,shore,-10,'#d39259',ink,2.2);
  for(let i=0;i<shore.length;i++){
    const a=shore[i],b=shore[(i+1)%shore.length];
    if(point(...a)[0]<point(...b)[0])continue;
    polygon(c,[...point(...a),...point(...b),...point(...b,-10),...point(...a,-10)],i%3===0?'#c3895a':'#e1aa6d',ink,1.1);
    for(let j=.19;j<1;j+=.32){const x=a[0]+(b[0]-a[0])*j,y=a[1]+(b[1]-a[1])*j;line(c,[...point(x,y,-3),...point(x+1,y,-7)],'#a56e50',.8);}
  }
  footprint(c,shore,0,'#89c956',ink,1.8);footprint(c,shore.map(([u,v])=>[u*.984,v*.977]),.6,'#a8d968');
  const r=rng(81);
  for(let i=0;i<1020;i++){const u=r()*440-220,v=r()*265-132;const [x,y]=point(u,v);line(c,[x,y,x+1.6+r()*1.5,y-.8],r()>.5?'#73b849':'#c5e47d',.6);}
  function street(u,v,w,d){
    plot(c,u-4,v-4,w+8,d+8,.8,'#ebc994',ink,1.5);plot(c,u,v,w,d,1.1,'#647976',ink,1.05);
    plot(c,u+1,v+1,w-2,d-2,1.2,'#778782');
  }
  street(-239,-5,466,28);street(-38,-163,31,326);
  street(110,-143,25,245);street(-171,-101,307,21);street(-176,103,300,18);
  function dash(axis,value,lo,hi){
    for(let i=lo;i<hi-8;i+=17){const a=axis==='u'?[i,value]:[value,i],b=axis==='u'?[i+7,value]:[value,i+7];seam(c,a,b,1.55,'#f8dd94',1.55);}
  }
  dash('u',9,-234,223);dash('u',-91,-171,129);dash('u',112,-170,121);dash('v',-22,-158,159);dash('v',122,-140,102);
  for(let j=0;j<6;j++){plot(c,-36+j*4.7,26,2.4,8,1.7,'#fff1bd');plot(c,99,-4+j*4.6,8,2.5,1.7,'#fff1bd');}
  plot(c,-5,32,103,60,1,'#e6bd85',ink);plot(c,-2,35,96,54,1.4,'#f6d6a4');
  for(let i=0;i<6;i++)seam(c,[i*16,35],[i*16,89],1.5,'#d9af7b',.7);
  for(let i=0;i<4;i++)seam(c,[-2,39+i*15],[94,39+i*15],1.5,'#d9af7b',.7);
}
function foliage(c,x,y,size,kind,seed){
  c.save();c.translate(x,y);c.scale(size,size);
  const r=rng(seed),pine=kind==='pine',pink=kind==='pink';oval(c,4,0,11.8,3.9,'#42684150',-.10);
  polygon(c,[-2,1,0,-23,4,-23,3,0], '#a9633e',ink,1.25);
  if(pine){
    for(let i=0;i<3;i++){const yy=-13-i*6,w=13-i*2.9;polygon(c,[-w,yy,w-2,yy+1,1,yy-16],['#217e53','#42964b','#5dad54'][i],ink,1.1);}
  }else{
    const col=pink?['#b65770','#eb7690','#ff9d9a','#ffd4ab']:['#287e53','#57aa4b','#83c54b','#b3db73'];
    c.beginPath();c.moveTo(-12,-17);c.bezierCurveTo(-17,-23,-13,-30,-8,-31);c.bezierCurveTo(-7,-38,0,-40,6,-36);c.bezierCurveTo(14,-38,18,-29,15,-25);c.bezierCurveTo(20,-17,13,-12,6,-13);c.quadraticCurveTo(-4,-10,-12,-17);c.closePath();c.fillStyle=col[0];c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
    for(const [a,b,rr] of [[-6,-24,7.5],[0,-29,8],[7,-27,7.6],[7,-21,6],[-3,-21,7]])oval(c,a,b,rr,rr*.83,col[1]);
    for(let i=0;i<15;i++){const xx=r()*17-8,yy=-24-Math.sqrt(Math.max(0,80-xx*xx))*r();oval(c,xx-1,yy,1.1+r()*2,.8+r()*1.2,i%3?col[2]:col[3],-.30);}
    line(c,[-3,-13,1,-16,5,-21],ink,.9);
  }
  c.restore();
}
function pole(c,u,v){
  const [x,y]=point(u,v);oval(c,x+1.6,y+.2,2.6,.9,'#405d5766');line(c,[x,y,x,y-13,x+2.2,y-15,x+5.9,y-15],ink,1.65);rounded(c,x+2,y-16,5.9,2.7,.8,'#ffda80',ink,.8);
}
function facade(c,u,v,width,axis,z,paint){
  const [x,y]=point(u,v,z);c.save();c.transform(.94,axis==='u'?.40:-.40,0,1,x,y);paint(width);c.restore();
}
function facadeWindows(c,w,h,side,palette,door,levels){
  c.fillStyle=side?palette[1]:palette[0];c.fillRect(0,0,w,h);c.strokeStyle=ink;c.lineWidth=1.45;c.strokeRect(0,0,w,h);
  const cols=Math.max(2,Math.floor((w-3)/13)),cw=(w-7)/cols,rh=(h-5)/levels;
  for(let row=0;row<levels;row++){
    for(let i=0;i<cols;i++){
      const x=4+i*cw,y=3+row*rh,ww=cw-3,hh=rh-6,isDoor=door&&row===levels-1&&i===Math.floor(cols*.54);
      rounded(c,x,y,ww,isDoor?rh-2:Math.max(4,hh),.65,side?'#4799ad':'#77cdd3',ink,.86);
      line(c,[x+1.1,y+1.6,x+ww-1,y+1.6],side?'#94d8cf':'#eaf3cc',1.25);
      if(ww>6.1){line(c,[x+ww-1.2,y+2,x+2,y+Math.max(4,hh*.76)],'#b6e3d5',.65);line(c,[x+ww*.58,y+.6,x+ww*.58,y+hh-.2],'#316977',.75);}
      if(!isDoor)line(c,[x-1,y+hh+.65,x+ww+.7,y+hh+.65],side?'#485b5b':ink,.95);
    }
    if(row<levels-1)line(c,[0,(row+1)*rh+1,w,(row+1)*rh+1],side?'#965c44':'#ad7454',1.1);
  }
  for(let i=0;i<Math.floor(w/9);i++)line(c,[4+i*8.8,h-1.6,6.8+i*8.8,h-1.6],side?'#575c56':'#a87556',.8);
}
function building(c,u,v,w,d,h,palette,opt={}){
  plot(c,u+2,v+3,w,d,.9,'#56775070');plot(c,u-2,v-2,w+4,d+4,1.3,'#e2c28e',ink,1.1);
  const n=opt.levels||Math.max(1,Math.round(h/17));
  facade(c,u,v+d,w,'u',h,s=>facadeWindows(c,s,h,false,palette,!!opt.door,n));
  facade(c,u+w,v+d,d,'v',h,s=>facadeWindows(c,s,h,true,palette,false,n));
  plot(c,u-1.4,v-1.4,w+2.8,d+2.8,h+.2,palette[2],ink,1.7);plot(c,u+1.2,v+1.2,w-2.4,d-2.4,h+.5,palette[3]||palette[2],null);
  seam(c,[u,v],[u+w-1,v],h+1.1,'#fff1ad',.85);seam(c,[u,v],[u,v+d],h+1.1,'#fff1ad',.85);
  if(opt.roof){
    const a=point(u+w*.42,v,h+opt.roof),b=point(u+w*.42,v+d,h+opt.roof);
    polygon(c,[...point(u-1,v,h),...a,...b,...point(u-1,v+d,h)],palette[2],ink,1.35);
    polygon(c,[...a,...point(u+w+1,v,h),...point(u+w+1,v+d,h),...b],palette[3],ink,1.35);
    polygon(c,[...point(u-1,v+d,h),...b,...point(u+w+1,v+d,h)],palette[0],ink,1.3);
    for(let j=4;j<d;j+=5){line(c,[...point(u+w*.42,v+j,h+opt.roof),...point(u+w+1,v+j,h)],'#6e695d',.48);}
    for(let k=1;k<=2;k++){const frac=k/3;seam(c,[u+w*.42+(w*.58+1)*frac,v],[u+w*.42+(w*.58+1)*frac,v+d],h+opt.roof*(1-frac),'#b48365',.58);}
  }else if(!opt.clean){
    plot(c,u+w*.15,v+d*.22,w*.26,d*.25,h+1,'#96aaa1',ink,.9);plot(c,u+w*.15,v+d*.22,w*.26,d*.25,h+3.4,'#cce0c7',ink,.9);
    for(let j=0;j<4;j++)seam(c,[u+w*.16+j*.75,v+d*.25],[u+w*.16+j*.75,v+d*.42],h+3.6,'#698b83',.5);
  }
  if(opt.awning){
    const y=h*.48;
    for(let i=0;i<8;i++){const q=u+w*i/8;footprint(c,[[q,v+d],[q+w/8,v+d],[q+w/8,v+d+5.5],[q,v+d+5.5]],y,i%2?cream:opt.awning,ink,.5);}
    seam(c,[u,v+d+5.5],[u+w,v+d+5.5],y,ink,1.15);
  }
}
const brick=['#e18151','#b65b46','#f3b176','#cf7051'],lime=['#f2d886','#c6a767','#8dbda2','#609f87'],blue=['#75c6c6','#468e9b','#f4e4af','#c5d3b3'],coral=['#f5c485','#ce925e','#b75748','#e78255'];
function hospital(c){
  building(c,-4,-78,81,37,46,blue,{door:true,levels:3});
  building(c,45,-118,44,60,62,['#f6d99f','#dda876','#8acab8','#63a2a1'],{levels:4,clean:true});
  building(c,15,-68,34,31,61,['#fac57f','#d98f54','#fff0bf','#e5c792'],{levels:3,clean:true});
  helipad(c);canopy(c);
  const [x,y]=point(31,-53,61);line(c,[x-4,y,x-4,y-13,x+5,y-13,x+5,y],ink,2.3);
  cross(c,x+2.3,y-19,10.3,'#a84b3d',ink);cross(c,x,y-21,10.7,'#f27350',ink);
  const [ax,ay]=point(3,-40,45);
  c.save();c.transform(.94,.40,0,1,ax,ay);
  rounded(c,0,0,45,10,1.2,'#216a71',ink,1.12);
  c.font='bold 7.4px Arial';c.fillStyle='#fff3c1';c.textAlign='center';c.fillText('MCS',22.5,7.4);c.restore();
}
function capsule(c,u,v,z){
  const [x,y]=point(u,v,z);line(c,[x-4,y+1,x-4,y-10,x+4,y-10,x+4,y+1],ink,1.7);
  c.save();c.translate(x,y-14);c.scale(1.65,1.65);c.rotate(-.51);rounded(c,-11,-4.7,22,9.4,4.7,cream,ink,1.5);
  c.beginPath();c.roundRect(-11,-4.7,22,9.4,4.7);c.clip();c.fillStyle='#f37450';c.fillRect(0,-5,12,10);line(c,[0,-5,0,5],ink,1.1);line(c,[2,-2.9,7,-2.9],'#ffdba1',1.1);c.restore();
}


function palm(c,x,y,s,mirror=1){
  c.save();c.translate(x,y);c.scale(s*mirror,s);oval(c,5,1,11,2.4,'#41675545');
  c.beginPath();c.moveTo(-2,0);c.quadraticCurveTo(5,-15,1,-34);c.lineTo(4,-34);c.quadraticCurveTo(9,-16,2,1);c.closePath();c.fillStyle='#c89551';c.fill();c.strokeStyle=ink;c.lineWidth=1.05;c.stroke();
  for(let j=0;j<5;j++)line(c,[4.3,-6-j*4.4,6.3,-6.7-j*4.4],'#745739',.68);
  for(const [ex,ey,curve,shade] of [[-17,-24,-48,'#469349'],[-20,-31,-42,'#66b64a'],[-12,-43,-48,'#76bf54'],[0,-48,-51,'#80be4a'],[16,-39,-47,'#5eaa4c'],[22,-29,-44,'#6ebc50'],[15,-23,-39,'#408f48'],[-8,-21,-36,'#72bb5b']]){
    c.beginPath();c.moveTo(3,-33);c.quadraticCurveTo(ex*.66,curve,ex,ey);c.quadraticCurveTo(ex*.72,ey-5,ex*.55,ey-3);c.lineTo(ex*.53,ey-5.5);c.quadraticCurveTo(ex*.22,-36,3,-33);c.fillStyle=shade;c.fill();c.strokeStyle=ink;c.lineWidth=.8;c.stroke();
  }oval(c,2,-32.6,2,1.8,'#a26538');oval(c,5,-32,1.6,1.75,'#c18b47');c.restore();
}
function coastalRim(c){
  const r=rng(263);
  // Extend a sandy cove out below the western rim.
  for(let i=0;i<shore.length;i++){
    const a=shore[i],b=shore[(i+1)%shore.length];
    if(point(...a)[0]<point(...b)[0])continue;
    const count=Math.max(2,Math.floor(Math.hypot(b[0]-a[0],b[1]-a[1])/8));
    for(let k=0;k<count;k++){
      const j=k/count,u=a[0]+(b[0]-a[0])*j,v=a[1]+(b[1]-a[1])*j,[x,y]=point(u,v,-9);
      const s=2+r()*4;if(i%5===0||i%5===1)oval(c,x+.5,y+3,s*1.7,s*.62,'#f1c976',.04);
      if(r()>.42){polygon(c,[x-s,y+1,x-s*.66,y-s*.48,x+s*.18,y-s*.69,x+s,y+1,x+s*.29,y+2],r()>.4?'#aaa587':'#c2b497','#5e7363',.55);}
      if(r()>.25)line(c,[x-s*.8,y+4.7,x-.4,y+5.1,x+s*1.2,y+4.3],'#ccf4da',.85);
    }
  }
}
function hedges(c){
  const r=rng(135);
  for(const [u,v,w,d] of [[-156,34,16,6],[-137,38,21,4],[50,30,28,3],[88,49,3,27],[15,95,66,3],[-79,-22,27,4],[140,-76,23,3],[-203,71,5,18]]){
    plot(c,u-2,v-2,w+4,d+4,1.5,'#d7ba83','#596b4f',.75);plot(c,u,v,w,d,2.4,'#5a9c4e',ink,.75);plot(c,u,v,w,d,4.5,'#88c659','#537f42',.65);
    for(let i=0;i<(w+d)*.69;i++){const [x,y]=point(u+r()*w,v+r()*d,4.8);oval(c,x,y,1.6,1,i%4?'#a5ce66':i%3?'#fcad69':'#ffda79');}
  }
}
function monument(c,u,v,z,type){
  const [x,y]=point(u,v,z);c.save();c.translate(x,y);
  oval(c,1,1,12,2.5,'#485d6454');rounded(c,-7,-3,14,3.8,.9,'#ae8256',ink,.8);
  if(type==='tooth'){
    c.beginPath();c.moveTo(-1,-23);c.bezierCurveTo(-10,-29,-15,-21,-10,-13);c.bezierCurveTo(-7,-6,-7,-2,-4,-3);c.bezierCurveTo(-1,-3,-2,-12,1,-12);c.bezierCurveTo(4,-12,3,-1,7,-4);c.bezierCurveTo(9,-6,8,-12,12,-17);c.bezierCurveTo(15,-27,7,-28,2,-24);c.lineTo(-1,-23);c.fillStyle='#fff3d5';c.fill();c.strokeStyle=ink;c.lineWidth=1.5;c.stroke();
    line(c,[-8,-19,-6,-22,-3,-22],'white',1.55);line(c,[-2,-23,1,-21,4,-22],'#559496',1.05);
  }else{
    c.rotate(-.12);polygon(c,[-10,-18,-1,-19,2,-15,2,-2,-2,-4,-11,-4],'#dd9350',ink,1.2);polygon(c,[2,-15,8,-19,15,-18,13,-4,6,-4,2,-1],'#f9d47b',ink,1.2);
    for(let i=0;i<3;i++){line(c,[-8,-14+i*3,-3,-14+i*3,0,-12+i*3],'#975e3c',.65);line(c,[5,-12+i*3,8,-14+i*3,12,-14+i*3],'#a87e40',.65);}
  }c.restore();
}
function helipad(c){
  const u=67,v=-88,z=62.6;
  c.save();const [x,y]=point(u,v,z);c.translate(x,y);c.scale(1,.47);
  oval(c,0,0,16,15,ink);oval(c,0,0,15.2,14.3,'#ece3b8');oval(c,0,0,13.8,13,'#597e75');
  line(c,[-4,-6.5,-4,6.5, -4,0,4,0,4,-6.5,4,6.5],'#f9e7a2',2.3);c.restore();
  for(const [a,b] of [[48,-113],[85,-113],[86,-64]]){const [px,py]=point(a,b,z);line(c,[px,py,px,py-2.9],ink,.9);oval(c,px,py-3.3,1.2,.9,'#ed7452');}
}
function canopy(c){
  const u=24,v=-26,w=29,d=10,z=13;
  for(const du of [1,w-1]){const [x,y]=point(u+du,v+d);line(c,[x,y,x,y-z],ink,2.35);line(c,[x-.2,y-1,x-.2,y-z],'#f6d99e',.82);}
  footprint(c,[[u,v],[u+w,v],[u+w,v+d],[u,v+d]],z,'#47ada2',ink,1.35);
  facade(c,u,v+d,w,'u',z,q=>rounded(c,0,0,q,3,.2,'#3c8f89',ink,.8));
  seam(c,[u+1,v+1],[u+w-1,v+1],z+.4,'#a4e1ae',.8);
}
function ambulance(c,u,v,red){
  const [x,y]=point(u,v,2);c.save();c.translate(x,y);c.transform(.94,.40,0,1,0,0);
  oval(c,0,.2,11.8,2.8,'#41585355');polygon(c,[-11,-8,-9,-10,5,-10,9,-7,12,-4,12,-1,-11,-1],red?'#eb8852':'#fbefd0',ink,.95);
  polygon(c,[3,-9.2,5,-9.2,9,-6,3,-6],'#63a8b5',ink,.65);rounded(c,-8,-8.6,4.7,3.5,.4,'#7bb5bf',ink,.55);line(c,[-10,-3,11,-3],red?'#ffc879':'#df7650',.95);
  for(const pos of [-6,7]){oval(c,pos,-.9,2.1,2.35,ink);oval(c,pos,-.9,1.05,1.2,'#b2bdb0');}
  if(!red){cross(c,-.9,-6.3,1.65,'#ec7052');rounded(c,-1,-11.5,4,1.6,.5,'#ef6e46',ink,.4);}c.restore();
}

function town(c){
  coastalRim(c);hedges(c);
  const objects=[],add=(u,v,draw)=>objects.push({depth:u+v,draw});
  function house(u,v,w,d,h,colors,opts){add(u+w*.5,v+d*.5,()=>building(c,u,v,w,d,h,colors,opts));}
  function tree(u,v,k,s=.72){add(u,v,()=>foliage(c,...point(u,v),s,k,Math.abs(Math.floor(u*14+v*7.3))));}
  house(-186,-135,32,24,24,coral,{roof:10,levels:1});house(-141,-146,22,22,18,lime,{roof:8});
  house(-101,-151,41,34,33,brick,{levels:2,awning:'#35897e'});
  house(58,-165,36,24,22,lime,{roof:8});house(149,-110,30,35,29,coral,{roof:10});
  house(-184,-72,33,34,27,coral,{roof:10,door:true});house(-141,-65,32,41,20,lime,{door:true,awning:'#ed8151'});
  add(-80,-43,()=>{building(c,-101,-69,43,43,25,brick,{door:true,awning:'#258a73'});capsule(c,-80,-44,26);});
  add(49,-70,()=>hospital(c));
  add(175,-33,()=>{building(c,157,-52,38,39,28,['#86c7d3','#5692a6','#cad19a','#94c494'],{door:true,awning:'#e9784f'});monument(c,177,-34,29,'tooth');});
  house(-189,49,35,31,26,blue,{door:true,awning:'#d9684a'});add(-101,68,()=>{building(c,-121,51,39,34,32,['#edb166','#b57553','#70acaa','#468c9b'],{levels:2,awning:'#505f7c'});monument(c,-105,66,33,'book');});
  house(151,44,31,39,25,brick,{roof:9});
  for(const [u,v,k,s] of [[-192,-86,'pine'],[-178,-149,'pine'],[-157,-143,'pine'],[-116,-136,'round'],[-69,-157,'pine'],[-188,-21,'round'],[-111,-58,'round'],[28,-139,'pine'],[19,-146,'pine'],[84,-151,'pine'],[141,-96,'round'],[185,-77,'round'],[208,-63,'pine'],[198,-39,'pine'],[150,-28,'round'],[-177,27,'pink'],[-146,47,'round'],[-157,82,'pine'],[-183,94,'pine'],[-210,69,'pine'],[-190,101,'pink'],[-95,95,'round'],[81,51,'round'],[86,88,'pink'],[15,64,'round'],[140,36,'round'],[155,96,'pine'],[162,99,'pine'],[93,132,'round'],[65,143,'pine'],[-78,148,'round'],[-102,143,'pine'],[-129,132,'pine'],[-128,-171,'pine'],[-8,-177,'round']])tree(u,v,k,s);
  for(const [u,v] of [[-104,24],[-48,24],[-6,25],[36,24],[95,24],[135,-69],[136,32],[-39,75],[-39,-62],[-149,-80],[-71,-77]])add(u,v,()=>pole(c,u,v));
  for(const [u,v] of [[26,44],[54,79],[54,40]])add(u,v,()=>{
    const [x,y]=point(u,v);c.save();c.translate(x,y);c.transform(.94,.40,0,1,0,0);
    line(c,[-5,0,-5,-5,5,-5,5,0],ink,1.15);rounded(c,-7,-7.7,14,2,1,'#e7ae65',ink,.8);rounded(c,-7,-5,14,2,1,'#efbc73',ink,.85);c.restore();
  });
  /* Fountain in the admission garden. */
  add(45,62,()=>{const [x,y]=point(45,62);oval(c,x,y+1,14,5.3,ink);oval(c,x,y-1,13.1,4.5,'#e6ba81');oval(c,x,y-1.7,10.4,3.1,'#56c6d0');line(c,[x,y-1,x,y-11],'#578986',2.1);oval(c,x,y-8.4,5,1.5,'#dbd5a3');line(c,[x,y-8.9,x,y-14.8],'#e6fcdf',1.05);});
  for(const [u,v,s,m] of [[-229,-34,.89,-1],[-209,-58,.77,1],[-195,-105,.74,1],[-158,-151,.79,-1],[-170,127,.75,-1],[-86,145,.80,1],[2,149,.81,-1],[96,148,.95,1],[199,43,.90,-1],[212,22,.74,1],[203,-57,.92,1],[182,-118,.78,-1],[-205,70,.89,-1],[-178,29,.77,-1],[-62,73,.62,1],[77,67,.67,-1],[95,-47,.75,1]])add(u,v,()=>palm(c,...point(u,v),s,m));
  for(const [u,v,red] of [[-105,7,false],[68,8,false],[121,-64,true],[-21,66,true]])add(u,v,()=>ambulance(c,u,v,red));
  objects.sort((a,b)=>a.depth-b.depth);for(const obj of objects)obj.draw();
}
function nearWalk(c,W){
  // Terrace at the overlook, with a chunky stone rim and screen-printed masonry.
  const top=H*.749;
  const ledge=[-12,top+13,W*.17,top-4,W*.33,top+4,W*.53,top-3,W*.74,top+2,W+12,top-15,W+12,H+10,-12,H+10];
  polygon(c,ledge,'#e6b383',ink,2.3);c.save();c.clip();
  c.fillStyle=grad(c,top,H,[[0,'#eac091'],[.50,'#f5ce9b'],[1,'#e5b984']]);c.fillRect(0,top-15,W,H-top+20);
  const r=rng(588);let x=-190;
  for(let y=top+6;y<H+15;y+=14){line(c,[-10,y,W+10,y],'#c49b78',.78);for(let i=-90;i<W+90;i+=48){x=i+(Math.floor((y-top)/14)%2)*24;line(c,[x,y,x-15,y+14],'#c49b78',.8);}}
  for(let j=0;j<W*.15;j++){const xx=r()*W,yy=top+r()*160;line(c,[xx,yy,xx+1.5+r()*4,yy-.2],'#efdbac',1);}
  c.restore();line(c,ledge.slice(0,12),'#fff1b7',3);line(c,ledge.slice(0,12),ink,.85);
  for(const side of [-1,1]){
    c.save();if(side===1){c.translate(W,0);c.scale(-1,1);}
    const w=Math.min(W*.17,125);
    polygon(c,[-10,top+12,w,top-2,w+4,top+1,-10,top+17],'#8eae87',ink,1.1);
    for(let i=0;i<3;i++){const xx=i*(w/2);line(c,[xx,top+10-i*6,xx,top-9-i*6],ink,2.4);}
    line(c,[-5,top-7,w,top-21],'#294a51',3);line(c,[-5,top-8,w,top-22],'#bdd6b7',1);
    c.restore();
  }
}
function lookout(c,W,side){
  c.save();if(side===1){c.translate(W,0);c.scale(-1,1);}const s=Math.min(1,W/630);
  c.translate(-5,H+7);c.scale(s,s);
  palm(c,-13,-31,2.35,1);palm(c,5,-24,1.47,-1);
  polygon(c,[-3,-18,47,-32,82,-20,24,-1,-3,7],'#e49c66',ink,1.8);
  for(const [x,y,n] of [[0,-24,7],[19,-21,5],[42,-23,5],[60,-19,4]]){
    for(let i=0;i<n;i++){
      c.save();c.translate(x+i*1.4,y);c.rotate((i-(n-1)/2)*.34);
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-6,-10,-1,-17-i%3*2);c.quadraticCurveTo(5,-9,0,0);c.fillStyle=i%2?'#4ca858':'#81bf58';c.fill();c.lineWidth=.9;c.strokeStyle=ink;c.stroke();c.restore();
    }
    if(x%3===0){for(let j=0;j<4;j++)oval(c,x+j*3,y-9-j%2*3,1.8,1.6,j%2?'#fcba4c':'#ec7357');}
  }
  c.restore();
}
function townScale(W){return Math.min(1.34,Math.max(.66,W/700));}
function scenery(W,dpr){
  const [middle,c]=makeSurface(W,dpr);const s=townScale(W);bay(c,W);
  c.save();c.translate(W*.5,247);c.scale(s,s);island(c);town(c);c.restore();
  nearWalk(c,W);const [frame,f]=makeSurface(W,dpr);lookout(f,W,-1);lookout(f,W,1);
  return {middle,frame};
}
function pharmacyCounter(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  oval(c,3,3,77,6,'rgba(68,61,50,.15)');
  polygon(c,[-66,-32,53,-37,70,-29,70,-2,-49,4,-66,-3],'#397d74',ink,1.6);
  polygon(c,[-62,-28,-47,-23,-47,-1,-62,-6],'#aac7a2',ink,1);
  polygon(c,[-46,-22,66,-27,66,-5,-46,1],'#d6c99b',ink,1.1);
  for(let i=-40;i<65;i+=8){line(c,[i,-21-(i+40)*.048,i,-1-(i+40)*.048],'#b3ad85',.72);}
  polygon(c,[-72,-34,50,-41,75,-31,-49,-23],'#f6dfab',ink,1.6);
  line(c,[-48,-20,73,-28],'#edb96e',2.1);
  // The script, examination lamp and label tray match the interior of the pharmacy.
  polygon(c,[7,-35,28,-37,41,-32,19,-30],'#fff6d6',ink,.85);
  line(c,[13,-34,24,-35,26,-34,18,-33],'#669586',.8);
  line(c,[23,-31,33,-36],ink,.95);
  polygon(c,[-60,-34,-48,-37,-44,-36,-52,-32],'#28766a',ink,1);
  line(c,[-52,-35,-55,-51,-47,-59],ink,2.3);
  line(c,[-52,-35,-55,-51,-47,-59],'#dcaf78',1.1);
  polygon(c,[-52,-59,-46,-63,-40,-60,-36,-54,-48,-51],'#448d7c',ink,1.1);
  line(c,[-48,-52,-37,-56],'#f7d993',1.4);
  polygon(c,[46,-38,58,-38,64,-34,52,-32],'#7cae99',ink,1);
  polygon(c,[48,-37,54,-38,61,-35,53,-34],'#f6ecd2',ink,.65);
  c.save();c.translate(10,-11);c.rotate(-.04);c.font='700 17px Georgia,serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#376c63';c.fillText('℞',0,0);c.restore();
  c.restore();
}
function cast(c,W,t,variant,still){
  function staff(role,x,y,scale,phase,pose,facing='down',walking=false){drawActor(c,{role,x,y,scale,phase,pose,facing,walking,reducedMotion:still},t);}
  const narrow=W<475,s=Math.min(1,Math.max(.68,W/730));
  if(variant==='entry'){
    staff('doctor',W*.08,402,1.70*s,1.1,'read','right');
    staff('nurse',W*.93,405,1.74*s,3.8,'offer','left');
    return;
  }
  // Stage one pharmacist and one visitor in the middle of the actual transaction.
  // The worktop hides their lower bodies, leaving faces and hands distinct from the logo.
  const x=W*.5,y=415;
  staff('player',x+8*s,y-7*s,2.16*s,1.4,'read','left');
  pharmacyCounter(c,x+8*s,y+5*s,1.13*s);
  staff('patient',x-83*s,y+13*s,1.65*s,2.3,'offer','right');
  if(!narrow){
    const wander=t%15;
    const inTransit=wander<6||wander>9;
    const q=wander<6?wander/6:wander<9?1:1-(wander-9)/6;
    staff('nurse',x+138*s+42*s*q,y-12*s,1.50*s,3.8,null,wander<9?'right':'left',!still&&inTransit);
  }
}
function marineLife(c,W,t){
  for(let i=0;i<6;i++){
    const x=(i*137+(i%2?1:-1)*t*1.8+W+90)%(W+90)-30,y=78+i%3*13+Math.sin(t*.22+i)*2.4;
    const lift=Math.sin(t*3+i)*1.2;line(c,[x-4.6,y-1.8+lift,x-2.2,y-1,x,y+1.1,x+2.2,y-1,x+4.5,y-2.3+lift],'#40737c',1.05);
  }
  const speed=5,x0=W>475?W*.085:W*.035,xx=x0+Math.sin(t*.061)*13,y0=272+Math.sin(t*.56)*.7;
  c.save();c.translate(xx,y0);line(c,[-12,3,-17-speed,3],'#d3f4d9',1.1);polygon(c,[-12,0,9,0,6,3.2,-7,3.2],'#f6a954',ink,1.1);
  line(c,[-1,0,-1,-17],ink,1);polygon(c,[0,-16,7.7,-1.4,0,-1.4],'#fff0c3',ink,.85);polygon(c,[-2,-12,-8,-1.4,-2,-1.4],'#ea7c53',ink,.8);c.restore();
}
function helicopter(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';c.lineJoin='round';
  line(c,[-21,1,-33,-8,-38,-8],'#71758d',2);
  polygon(c,[-3,0,-28,0,-34,-6,-39,-6,-32,3,-7,6],'#e6acb1','#34464b',.8);
  c.beginPath();c.moveTo(-12,-4);c.bezierCurveTo(-3,-10,10,-8,15,0);c.quadraticCurveTo(18,6,7,6);c.lineTo(-11,5);c.quadraticCurveTo(-19,2,-12,-4);c.fillStyle='#fff0e8';c.fill();c.strokeStyle='#263e43';c.lineWidth=1;c.stroke();
  polygon(c,[2,-5,7,-4,13,0,2,0],'#8fc6da','#8094aa',.7);rounded(c,-7,-4,6,5,1,'#9acbdb','#8c93a7',.6);
  line(c,[-11,3,13,3],'#e68897',1.8);cross(c,-13,.2,1.75,'#da7488');
  line(c,[-5,6,-6,9,8,9,10,6],'#7a8194',1);line(c,[-12,10,11,10,14,8],'#7a8194',1);
  line(c,[-1,-7,-1,-11],'#7c7890',1.2);const rotor=12+11*Math.abs(Math.cos(t*19));line(c,[-rotor,-11,rotor,-11],'#83809a',1.3);
  c.restore();
}
function makeSurface(W,dpr){
  const surface=document.createElement('canvas');surface.width=Math.ceil(W*dpr);surface.height=Math.ceil(H*dpr);
  const c=surface.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';return [surface,c];
}
export function mountTitleScene(canvas,{reducedMotion,variant='welcome'}={}){
  if(!(canvas instanceof HTMLCanvasElement))return ()=>{};
  const c=canvas.getContext('2d',{alpha:false});
  if(!c)return ()=>{};
  const prefs=window.matchMedia('(prefers-reduced-motion: reduce)');
  let still=reducedMotion??prefs.matches;
  let W=1,layer=null,raf=0,last=0,elapsed=4.4,visible=true,disposed=false;
  function render(t){
    if(!layer||disposed)return;
    c.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);c.lineJoin='round';c.lineCap='round';
    c.drawImage(layer.middle,0,0,W,H);
    for(let i=0;i<6;i++){const x=((i*179+t*(1+i%3)*.8)%(W+120))-46;cloud(c,x,32+(i%3)*12,.46+(i%3)*.19);}
    marineLife(c,W,t);helicopter(c,W*.78+Math.sin(t*.16)*17,71+Math.sin(t*.64)*2,.69,t);
    cast(c,W,t,variant,still);c.drawImage(layer.frame,0,0,W,H);
  }
  function active(){return !disposed&&visible&&!document.hidden&&!still&&layer;}
  function frame(now){
    raf=0;if(!active())return;
    if(!last||now-last>=1000/30-1){if(last)elapsed+=Math.min((now-last)/1000,.09);last=now;render(elapsed);}
    raf=requestAnimationFrame(frame);
  }
  function update(){
    if(raf)cancelAnimationFrame(raf);raf=0;last=0;
    if(!disposed&&visible&&!document.hidden){render(elapsed);if(active())raf=requestAnimationFrame(frame);}
  }
  function resize(){
    const box=canvas.getBoundingClientRect();if(box.width<2||box.height<2||disposed)return;
    const ratio=Math.min(2,window.devicePixelRatio||1,1800/box.width,1100/box.height);
    const width=Math.max(2,Math.round(box.width*ratio)),height=Math.max(2,Math.round(box.height*ratio));
    if(width===canvas.width&&height===canvas.height&&layer)return;
    canvas.width=width;canvas.height=height;W=H*width/height;
    layer=scenery(W,height/H);update();
  }
  const ro=new ResizeObserver(resize);ro.observe(canvas);
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update();});io.observe(canvas);
  const motion=()=>{still=reducedMotion??prefs.matches;update();};
  prefs.addEventListener('change',motion);document.addEventListener('visibilitychange',update);
  window.addEventListener('resize',resize);resize();
  return ()=>{disposed=true;if(raf)cancelAnimationFrame(raf);ro.disconnect();io.disconnect();prefs.removeEventListener('change',motion);document.removeEventListener('visibilitychange',update);window.removeEventListener('resize',resize);layer=null;};
}