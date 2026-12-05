import {drawActor} from './world-actors.js';

const H=500;
const outline='#5d577c';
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
function blossom(c,x,y,s,angle,color,center='#ffcd68'){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);
  for(let i=0;i<5;i++){
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-2,-1.7,-3.1,-4.6,-1.5,-4.6);
    c.quadraticCurveTo(-.4,-4.8,0,-3.7);c.quadraticCurveTo(1.3,-5.4,2.2,-4.1);
    c.quadraticCurveTo(3.5,-2,0,0);c.fillStyle=color;c.fill();c.rotate(TAU/5);
  }
  oval(c,0,0,1.05,1.05,center);c.restore();
}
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
function hills(c,W){
  const horizon=248;
  for(let k=0;k<2;k++){
    c.beginPath();c.moveTo(-30,horizon);
    for(let x=-30;x<=W+35;x+=3){
      const y=179+23*k+Math.sin(x/(70+k*10)+1)*14+Math.sin(x/(29+k*6))*6+Math.cos(x/51)*7;
      c.lineTo(x,y);
    }
    c.lineTo(W+35,horizon);c.closePath();c.fillStyle=k?'#8dbeba':'#9ac8cf';c.fill();
  }
  const rand=rng(46);
  for(let x=-22;x<W+40;){
    const w=11+rand()*24,h=16+rand()*45,y=251-h;
    c.fillStyle=rand()<.45?'#afc4d8':'#b9cedd';c.fillRect(x,y,w,h);
    c.fillStyle='#cddce2';c.fillRect(x,y,w,2);
    const rows=Math.floor(h/8),cols=Math.floor(w/6);
    for(let j=1;j<rows;j++)for(let i=1;i<cols;i++){c.fillStyle=(i+j)%4?'#8caec4':'#dce7de';c.fillRect(x+i*6,y+j*7,2.6,2.8);}
    x+=w+rand()*6;
  }
}
function glazing(c,x,y,w,h,cols,rows){
  rounded(c,x,y,w,h,2,grad(c,y,y+h,[[0,'#6ca7ca'],[.32,'#88d0df'],[1,'#dfede9']]),'#747e9a',1);
  c.save();c.beginPath();c.rect(x+1,y+1,w-2,h-2);c.clip();
  polygon(c,[x+w*.17,y,x+w*.28,y,x+w*.07,y+h,x-w*.03,y+h],'#dbf5ef99');
  polygon(c,[x+w*.54,y,x+w*.62,y,x+w*.42,y+h,x+w*.34,y+h],'#f4faf360');
  for(let i=1;i<cols;i++)line(c,[x+w*i/cols,y,x+w*i/cols,y+h],'#888fb3',1.8);
  for(let j=1;j<rows;j++)line(c,[x,y+h*j/rows,x+w,y+h*j/rows],'#97a1ba',1.7);
  c.restore();
}
function hospital(c,W){
  // Right wing, recessed glass bridge and taller entrance tower share the same ground line.
  const size=Math.min(1.35,Math.max(.91,W/685));
  c.save();c.translate(W*.86,284);c.scale(size,size);
  polygon(c,[-120,-91,-83,-105,-83,-5,-120,3],'#aab1cf',outline);
  rounded(c,-117,-91,193,96,1,'#f2e1d9',outline);
  for(let r=0;r<3;r++) {
    glazing(c,-109,-82+r*25,172,17,13,1);rounded(c,-117,-65+r*25,193,4,0,'#ded1d8','#aeb0c2',.6);
  }
  polygon(c,[41,-119,108,-136,108,-7,41,2],'#ccc2d7',outline);
  polygon(c,[46,-103,102,-117,102,-102,46,-88],'#8dbed9','#8491ad');
  for(let k=0;k<3;k++)polygon(c,[44,-81+24*k,107,-96+24*k,107,-85+24*k,44,-70+24*k],'#b5d9e2','#a1a0b5',1);
  rounded(c,-12,-120,56,123,1,grad(c,-120,3,[[0,'#fff6e9'],[1,'#e8d9d8']]),outline);
  polygon(c,[-17,-121,45,-121,54,-125,1,-128],'#fffae9','#89809d',1.2);
  rounded(c,-15,-122,63,5,1,'#fcf3df','#9f91a6',.7);
  for(let i=0;i<3;i++)line(c,[-9+i*21,-115,-9+i*21,-7],'#ded3dc',.65);
  for(let j=0;j<7;j++)line(c,[-10,-108+j*15,42,-108+j*15],'#ddd3dc',.65);
  cross(c,16,-95,13,'#ef6877','#b86578');
  glazing(c,-4,-69,39,49,3,2);
  c.fillStyle='#7d8aa5';c.fillRect(-9,-20,49,23);glazing(c,-4,-22,39,25,2,1);
  polygon(c,[-26,-29,37,-29,54,-23,-34,-23],'#faf1dc','#8b839e');
  rounded(c,-34,-23,88,4,0,'#c8bede','#8b839e',.7);
  for(const x of [-29,45]){rounded(c,x,-19,4,23,1,'#e3dce7','#8a849f',.7);}
  c.restore();
}
function crown(c,x,y,r,rand,colors){
  oval(c,x,y,r,r*.72,colors[0]);
  for(let i=0;i<17;i++){const a=rand()*TAU,d=Math.sqrt(rand())*r*.76;oval(c,x+Math.cos(a)*d,y+Math.sin(a)*d*.66,r*(.19+rand()*.22),r*.2,colors[0]);}
  for(let i=0;i<18;i++){const a=rand()*TAU,d=Math.sqrt(rand())*r*.79;oval(c,x+Math.cos(a)*d-1,y+Math.sin(a)*d*.59-2,r*(.10+rand()*.17),r*(.08+rand()*.11),colors[1+(i%2)]);}
}
function sidewalkTree(c,x,y,s,pink,seed){
  const r=rng(seed);c.save();c.translate(x,y);c.scale(s,s);
  oval(c,0,1,21,3.5,'#909b9b44');
  polygon(c,[-3,0,-1,-37,-9,-43,-7,-46,1,-40,7,-55,8,-52,4,-27,4,0], '#9a7d77','#80717e',.7);
  const colors=pink?['#d896aa','#efadc2','#fbcfce']:['#6c9a83','#90bb8d','#c4d793'];
  crown(c,0,-45,24,r,colors);
  if(pink)for(let j=0;j<14;j++)blossom(c,(r()-.5)*32,-55+r()*17,.28+r()*.27,r()*4,'#ffe2dc');
  c.restore();
}
function ground(c,W){
  c.fillStyle=grad(c,276,H,[[0,'#e4d4d3'],[.31,'#ecdcdf'],[1,'#d4bccc']]);c.fillRect(0,276,W,H-276);
  const vanX=W*.5;
  for(let i=-15;i<=15;i++){
    const x=vanX+i*61;
    line(c,[vanX+(x-vanX)*.27,276,x+(x-vanX)*.78,H],'#c1b1c566',1.1);
  }
  for(const y of [284,292,303,319,341,371,412,466])line(c,[0,y,W,y],'#c6b3c6a3',1.05);
  polygon(c,[W*.39,276,W*.63,276,W*.82,H,W*.11,H],grad(c,276,H,[[0,'#fff2df44'],[1,'#ffeed64f']]));
  const rand=rng(118);
  for(let j=0;j<83;j++){const x=rand()*W,y=292+rand()*210;oval(c,x,y,.7+rand()*1.9,.5+rand(),j%3?'#fcdfdf':'#e7c1cb',rand());}
}
function bench(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);oval(c,0,4,31,3,'#a695a666');
  for(const a of [-20,19]){line(c,[a,-16,a-2,2,a-4,3],'#67718b',2.6);}
  for(let k=0;k<2;k++){rounded(c,-27,-23+4*k,53,3.3,1,'#dcb38b','#987e7c',.8);}
  polygon(c,[-26,-11,26,-11,30,-7,-29,-7],'#e5bd8d','#947f85',.83);
  for(const a of [-27,26])line(c,[a,-14,a+1,-8,a+1,-4],'#79819a',2);
  c.restore();
}
function lamp(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  line(c,[0,2,0,-38],'#838da0',2.2);rounded(c,-3,-3,6,5,1,'#9898a9','#747e91',.6);
  polygon(c,[-5,-48,5,-48,3.3,-39,-3.3,-39],'#fff2c7','#7d8595',1);
  polygon(c,[-6,-48,0,-53,6,-48],'#7d86a4','#73758a',.8);c.restore();
}
function wayfinder(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);c.lineJoin='round';
  oval(c,0,1,15,2.5,'#9f98a788');rounded(c,-2.7,-63,5.4,64,2,'#ac8d7b','#807689',.9);
  const colors=['#fae8ca','#f5efe2','#e5edf0'];
  for(let i=0;i<3;i++){
    c.save();c.translate(-14,-64+i*15);c.rotate((i-1)*.025);
    polygon(c,[0,0,30,0,36,6,30,12,0,12],colors[i],'#87798a',1.2);
    if(i===0)cross(c,8,6,3.7,'#df7c80');
    else if(i===1){c.save();c.translate(8,6);c.rotate(-.7);rounded(c,-4,-1.9,8,3.8,1.8,'#f6d5ab','#658a98',.7);rounded(c,-4,-1.9,4.4,3.8,1.7,'#7bb4aa');c.restore();}
    else{line(c,[4,3,4,8,12,8,12,9.8],'#67889a',1.2);rounded(c,5,4.7,6.8,2.5,.7,'#90b6c7');}
    line(c,[18,6,27,6,25,4.3],'#92878c',.95);line(c,[27,6,25,8],'#92878c',.95);
    c.restore();
  }c.restore();
}
function trolley(c,x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  oval(c,0,1,27,2.1,'#a19bb055');
  for(const a of [-18,19]){oval(c,a,0,2.9,2.8,'#686f86');oval(c,a,0,1.1,1.2,'#b9c4c9');}
  line(c,[-20,-2,20,-2,9,-16,-16,-3],'#7c93a1',2.1);
  line(c,[-20,-3,-20,-14,21,-14,21,-3],'#8696a7',1.8);
  rounded(c,-24,-20,48,5,2,'#8bb5cb','#78869b',.9);rounded(c,-22,-24,43,6,2,'#c6dfeb','#9397b1',.8);
  rounded(c,-21,-26,11,3.2,1.3,'#fff4e8','#a2a0aa',.6);
  line(c,[19,-20,24,-26,26,-26],'#9aa4ae',1.6);c.restore();
}
function gardens(c,W){
  const rand=rng(725);const left=W*.19,right=W*.84;
  for(const [x,w] of [[-15,left+18],[right,W-right+14]]){
    rounded(c,x,267,w,19,5,'#c6b8c3','#a3a1b3');
    rounded(c,x,263,w,14,6,'#a4bd95');
    for(let i=0;i<w/4;i++){const px=x+rand()*w,py=266+rand()*8;oval(c,px,py,2.3+rand()*4,2.2,rand()<.6?'#bed292':'#7fa88b');if(i%3===0)blossom(c,px,py-1,.6,rand()*5,['#ffe0cb','#f7b8ca','#fff2c6'][i%3]);}
  }
  for(const [x,y,s] of [[W*.06,270,.72],[W*.23,273,.59],[W*.7,273,.5],[W*.99,271,.74]])sidewalkTree(c,x,y,s,x<W*.5,Math.floor(x)+91);
  bench(c,W*.105,307,.89);if(W>580)bench(c,W*.87,301,.64);
  lamp(c,W*.2,283,.89);lamp(c,W*.94,292,.96);
  if(W>500){wayfinder(c,W*.066,293,1.11);trolley(c,W*.964,312,.92);}
  else wayfinder(c,W*.055,300,.81);
}
function sakuraBough(c,W){
  const rand=rng(326);
  // Branches taper toward the sky. Blossoms follow their geometry rather than scattering at random.
  const size=Math.min(1.15,Math.max(.72,W/740));
  c.save();c.scale(size,size);
  const twig=(x,y,len,angle,width,depth)=>{
    const endX=x+Math.cos(angle)*len,endY=y+Math.sin(angle)*len;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+Math.cos(angle-.10)*len*.54,y+Math.sin(angle-.10)*len*.54,endX,endY);
    c.lineCap='round';c.strokeStyle=depth>2?'#846671':'#a47d83';c.lineWidth=width;c.stroke();
    if(width>2.9){
      c.beginPath();c.moveTo(x-1,y-1.5);c.quadraticCurveTo((x+endX)/2-2,(y+endY)/2-1.7,endX,endY-1.1);c.strokeStyle='#b98a85';c.lineWidth=width*.2;c.stroke();
    }
    if(depth>0){
      twig(endX,endY,len*(.57+rand()*.18),angle-.44-rand()*.27,width*.57,depth-1);
      twig(endX,endY,len*(.62+rand()*.19),angle+.18+rand()*.33,width*.53,depth-1);
    }
    if(depth<=2){
      for(let i=0;i<(depth?6:9);i++){
        const mix=.18+rand()*.89,px=x+(endX-x)*mix+(rand()-.5)*23,py=y+(endY-y)*mix+(rand()-.5)*19;
        if(i===0)oval(c,px,py,4.4,1.9,'#8cab91',-.64);
        else blossom(c,px,py,.56+rand()*.74,rand()*6,['#ffd8df','#efabc3','#fff1e7','#f7bfcd'][i%4]);
      }
    }
  };
  twig(-50,170,104,-1.02,21,4);twig(-19,78,68,-.40,12,3);twig(15,-16,64,.25,6,3);
  c.restore();
}
function cornerFlowers(c,W){
  for(const side of [-1,1]){
    const r=rng(side+190);c.save();c.translate(side===-1?0:W,H);c.scale(side===-1?1:-1,1);
    const span=Math.min(W*.19,118);
    for(let i=0;i<46;i++){
      const x=r()*span-6, rise=(1-x/span)*25+r()*11, y=-rise*r();
      oval(c,x,-1,9+r()*10,rise*.38,'#80a183');
      oval(c,x,y,4+r()*5,2.6+r()*3,['#a7c988','#8dbd99','#c4d593'][i%3],r()*3);
      if(i%2===0)blossom(c,x,y-3,.5+r()*.85,r()*4,['#ffcada','#fff1e1','#f5aeca'][i%3]);
    }
    c.restore();
  }
}
function helicopter(c,x,y,s,t){
  c.save();c.translate(x,y);c.scale(s,s);c.lineCap='round';c.lineJoin='round';
  line(c,[-21,1,-33,-8,-38,-8],'#71758d',2);
  polygon(c,[-3,0,-28,0,-34,-6,-39,-6,-32,3,-7,6],'#e6acb1','#78768c',.8);
  c.beginPath();c.moveTo(-12,-4);c.bezierCurveTo(-3,-10,10,-8,15,0);c.quadraticCurveTo(18,6,7,6);c.lineTo(-11,5);c.quadraticCurveTo(-19,2,-12,-4);c.fillStyle='#fff0e8';c.fill();c.strokeStyle='#7d7a90';c.lineWidth=1;c.stroke();
  polygon(c,[2,-5,7,-4,13,0,2,0],'#8fc6da','#8094aa',.7);rounded(c,-7,-4,6,5,1,'#9acbdb','#8c93a7',.6);
  line(c,[-11,3,13,3],'#e68897',1.8);cross(c,-13,.2,1.75,'#da7488');
  line(c,[-5,6,-6,9,8,9,10,6],'#7a8194',1);line(c,[-12,10,11,10,14,8],'#7a8194',1);
  line(c,[-1,-7,-1,-11],'#7c7890',1.2);const rotor=12+11*Math.abs(Math.cos(t*19));line(c,[-rotor,-11,rotor,-11],'#83809a',1.3);
  c.restore();
}
function dog(c,x,y,scale,t){
  c.save();c.translate(x,y);c.scale(scale,scale);c.lineWidth=1;c.strokeStyle='#80606a';c.lineJoin='round';
  oval(c,0,-1,12.9,2.4,'rgba(77,61,87,.16)');c.translate(0,Math.sin(t*2.3)*.38);
  c.save();c.translate(8,-9);c.rotate(Math.sin(t*3)*.16);
  c.beginPath();c.moveTo(-1,5);c.bezierCurveTo(12,9,15,-9,8,-9);c.bezierCurveTo(3,-9,4,-3,8,-4);c.quadraticCurveTo(5,1,-1,-1);c.fillStyle='#d79a65';c.fill();c.stroke();c.restore();
  rounded(c,-7,-17,15,16,6,'#fff0d9','#92767a');
  polygon(c,[-7,-13,0,-10,8,-13,7,-4,-6,-4],'#70bd9a','#618a83',.7);cross(c,1,-8,2,'#fff9eb');
  oval(c,-5,-1.5,3.3,1.7,'#fff1d8');oval(c,6,-1.5,3.1,1.7,'#fff1d8');
  polygon(c,[-10,-19,-13,-31,-4,-26],'#d59a62','#856777');polygon(c,[5,-26,13,-31,12,-18],'#d59a62','#856777');
  polygon(c,[-10.8,-27.6,-9.6,-22.8,-7,-25.5],'#f1b0ac');polygon(c,[8.7,-25.4,11.4,-27.5,10.5,-22.7],'#f1b0ac');
  rounded(c,-11,-26,23,16,7,'#e0a465','#856777');oval(c,-4.5,-16,5.8,3.5,'#fff0d6');oval(c,4.2,-16,5.7,3.6,'#fff0d6');
  line(c,[-7.2,-19,-5.6,-20,-4.1,-19],'#5b4554',1.1);line(c,[4.3,-19,5.7,-20.1,7.1,-19],'#5b4554',1.1);
  oval(c,.3,-16.9,1.7,1.2,'#5c4452');line(c,[.4,-16.4,.4,-15,-1.2,-14.4],'#795969',.6);line(c,[.4,-15,1.9,-14.4],'#795969',.6);c.restore();
}
function makeSurface(W,dpr){
  const surface=document.createElement('canvas');surface.width=Math.ceil(W*dpr);surface.height=Math.ceil(H*dpr);
  const c=surface.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.lineJoin='round';c.lineCap='round';return [surface,c];
}
function scenery(W,dpr){
  const [middle,c]=makeSurface(W,dpr);
  hills(c,W);
  const rand=rng(84);
  for(let x=-14;x<W+27;x+=21+rand()*18)sidewalkTree(c,x,270-rand()*10,.46+rand()*.3,false,Math.floor(31+x));
  hospital(c,W);ground(c,W);gardens(c,W);
  const [frame,f]=makeSurface(W,dpr);sakuraBough(f,W);cornerFlowers(f,W);
  return {middle,frame};
}
function cast(c,W,t,variant,still){
  function draw(role,f,x,y,scale,phase,pose){
    drawActor(c,{role,facing:f,x:W*x,y:H*y,scale,phase,pose,reducedMotion:still},t);
  }
  if(variant==='entry'){
    draw('doctor','right',.09,.72,1.42,1.2);draw('surgeon','left',.91,.72,1.5,3);
    draw('pharmacist','down',.115,.91,W<525?1.73:2.19,1,'cheer');draw('nurse','down',.875,.90,W<525?1.72:2.14,3,'cheer');
    dog(c,W*.80,H*.93,.90,t);return;
  }
  const compact=W<620;
  if(!compact){draw('doctor','right',.269,.755,1.79,2.3);draw('surgeon','left',.735,.755,1.81,3.9);}
  draw('nurse','down',compact?.243:.366,.815,compact?1.98:2.30,3.2,'cheer');
  draw('technician','down',compact?.778:.65,.815,compact?1.92:2.26,1.5);
  draw('player','down',.485,.835,compact?2.65:3.03,1.6,'cheer');dog(c,W*(compact?.636:.582),H*.85,compact?1.18:1.39,t);
}
function petals(c,W,t){
  for(let i=0;i<16;i++){
    const seed=i*71.87;
    const y=((seed+t*(9+i%4))%(H+65))-32;
    const x=(seed*1.61+t*(8+i%3)+Math.sin(t*.6+i)*10)%(W+34)-17;
    c.save();c.translate(x,y);c.rotate(Math.sin(t*.8+i)*1.1+i);oval(c,0,0,1.7+(i%3)*.55,.75+Math.abs(Math.sin(t+i))*.7,i%3?'#f2a9c0':'#ffdbd7');c.restore();
  }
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
    c.fillStyle=grad(c,0,298,[[0,'#66a9e8'],[.43,'#a0d9f2'],[1,'#f7e9de']]);c.fillRect(0,0,W,H);
    for(let i=0;i<8;i++){const x=((i*167+t*(i%3+1)*1.24)%(W+115))-50;cloud(c,x,(i%3)*34+19+(i%2)*13,.40+(i%3)*.24);}
    const heliX=W*.825+Math.sin(t*.14)*Math.min(34,W*.05);helicopter(c,heliX,64+Math.sin(t*.63)*2,W<470?.54:.65,t);
    c.drawImage(layer.middle,0,0,W,H);cast(c,W,t,variant,still);
    c.drawImage(layer.frame,0,0,W,H);petals(c,W,t);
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
