// All poses share the same foot origin so a change of facing keeps the actor on their tile.
const ink='#25262c',paper='#fff5d7',steel='#236675';
const cast={
  player:{job:'rx',build:1.05,hair:'#352a2b',light:'#975137',skin:'#df995f',sun:'#ffc78c',coat:'#fff9df',dark:'#9fc9bd',shirt:'#15866f',pants:'#214957'},
  pharmacist:{job:'rx',build:.98,hair:'#4b3029',light:'#ad6240',skin:'#e6a271',sun:'#ffd4a5',coat:'#fff8e3',dark:'#99c7b9',shirt:'#078278',pants:'#284d58'},
  nurse:{job:'rn',build:.96,hair:'#3c282c',light:'#93433c',skin:'#d99169',sun:'#ffc4a0',coat:'#38b8ca',dark:'#167e9c',shirt:'#fff3dd',pants:'#265c70'},
  doctor:{job:'md',build:1.07,hair:'#302e3b',light:'#5c6173',skin:'#b77853',sun:'#eaa373',coat:'#fff9dc',dark:'#9cbcc2',shirt:'#ffa73a',pants:'#314556'},
  surgeon:{job:'scrub',build:1.13,hair:'#372d2d',light:'#596249',skin:'#ce9367',sun:'#f9c082',coat:'#23ab80',dark:'#08725c',shirt:'#abe4ac',pants:'#16715e'},
  technician:{job:'lab',build:.94,hair:'#462d29',light:'#986545',skin:'#a86949',sun:'#de9e6c',coat:'#fff2cb',dark:'#adc9bf',shirt:'#ed7545',pants:'#454d66'},
  visitor:{job:'guest',build:1.02,hair:'#2c3534',light:'#586045',skin:'#dc9165',sun:'#ffc68d',coat:'#f19538',dark:'#cc6133',shirt:'#fff0b4',pants:'#276379'},
  patient:{job:'elder',build:.94,hair:'#778891',light:'#d1dbc8',skin:'#c18765',sun:'#eab38a',coat:'#c38dc9',dark:'#88639b',shirt:'#fff1d7',pants:'#53687b'}
};
const aliases={reception:'nurse',receptionist:'nurse',clerk:'nurse',info:'nurse',dentist:'surgeon',lab:'technician',pharmacy:'pharmacist',resident:'visitor',staff:'doctor',elder:'patient'};
const art=new Map();
function line(c,d,fill,stroke=ink,w=1.1){
  let p=art.get(d);if(!p){p=new Path2D(d);art.set(d,p);}
  if(fill){c.fillStyle=fill;c.fill(p);}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(p);}
}
function dot(c,x,y,rx,ry,fill,stroke=null,w=.8,rot=0){c.beginPath();c.ellipse(x,y,rx,ry,rot,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function block(c,x,y,w,h,r,fill,stroke=ink,weight=.85){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=weight;c.stroke();}
}
function cross(c,x,y,s,color){c.fillStyle=color;c.fillRect(x-s,y-s*.30,2*s,.60*s);c.fillRect(x-s*.30,y-s,.60*s,2*s);}
// A planted foot tracks backward under the hip; the other clears the pavement
// and bends at the knee. Keep toes forward in profile, with depth instead on a front view.
function leg(c,p,side,cycle,walking,profile,back){
  const stride=walking?Math.sin(cycle):0;
  const lift=walking?Math.max(0,Math.cos(cycle)):0;
  const hip=side*(profile?1.9:4.0);
  const x=hip+(profile?stride*7.8:side*.55+stride*.4);
  const y=profile?-.32-lift*4.4:stride*(back?-2.0:2.0)-lift*2.8;
  const kneeX=hip+(x-hip)*.47+(profile?1.1+lift*3.4:side*.46);
  const kneeY=-9.1-lift*2.2;
  c.save();
  c.beginPath();c.moveTo(hip-2.65,-18.3);c.lineTo(hip+3.0,-18.1);
  c.quadraticCurveTo(kneeX+3.7,kneeY-1.1,kneeX+2.6,kneeY+1.4);
  c.lineTo(x+2.25,y-2.7);c.lineTo(x-2.15,y-2.55);
  c.quadraticCurveTo(kneeX-2.85,kneeY-.7,hip-2.65,-18.3);c.closePath();
  c.fillStyle=p.pants;c.strokeStyle=ink;c.lineWidth=1.1;c.fill();c.stroke();
  c.beginPath();c.moveTo(kneeX-1.8,kneeY+.3);c.lineTo(kneeX+.6,kneeY+1.0);c.strokeStyle='#66808b';c.lineWidth=.72;c.stroke();
  c.translate(x,y);c.rotate(profile&&walking?Math.sin(cycle-.64)*.22:0);
  if(profile){
    line(c,'M-2.6 -3.7Q.1 -2.55 2.2 -3.6L3.5 -2.0Q6.4 -2.0 7.0 -.5L6.7 .65 -2.85 .65Q-3.35 -.7 -2.6 -3.7Z','#344951',ink,1);
    line(c,'M-2.5 -.1Q1 .6 6.7 -.4',null,'#e7dfc2',.8);
  }else{
    c.rotate(side*.105);
    line(c,'M-2.2 -3.9Q.1 -3.15 2.3 -3.7L3.2 -1.15Q3.5 .65 1.6 .95L-2.6 .9Q-3.95 .1 -3 -1.3Z',back?'#31414b':'#344951',ink,.95);
    line(c,'M-2.65 -.15Q0 .5 2.6 -.05',null,'#e7dfc2',.8);
  }
  c.restore();
}
function slip(c){
  line(c,'M-1.2 -9.4L6.25 -9.7 6.5 1.9 -1 2.0Z','#fff5d4',ink,.72);
  line(c,'M.2 -7.3L2.2 -7.3 2.3 -4.4M.3 -5.2L3.6 -5.2M.2 -2.0L5 -2.3M.3 -.5L3.9 -.7',null,'#44867f',.56);
}
function arm(c,p,side,swing,bend,prop,back,profile){
  c.save();c.translate(side*(profile?5.6:7.05),-30.1);c.rotate(swing);
  line(c,'M-2.65 -1.1Q-.7 -2.5 1.75 -1.4Q3.4 .5 3.15 4.4L2.6 7.4 -2.45 7.5Q-3.35 2.6 -2.65 -1.1Z',p.coat,ink,1.05);
  c.translate(.05,6.65);c.rotate(bend);
  line(c,'M-2.35 -.94Q-1.25 -1.1 .1 -1.0L2.65 -.6 2.74 4.85 2.16 6.55 -2.17 6.2Z',p.coat,ink,.95);
  line(c,'M-2.11 4.7L2.63 4.55 2.15 6.45 -2.17 6.1Z',p.dark,ink,.54);
  if(prop&&!back){
    c.save();c.translate(.8,8.5);
    c.rotate(prop==='slip'?-.45:.10);
    if(prop==='slip')slip(c);
    else {block(c,-2.1,-8.5,7.2,10.6,.85,'#ae8056',ink,.9);block(c,-1.1,-7.4,5.2,8,.3,'#fff4d7',null);block(c,.1,-9,3,2,.3,steel);line(c,'M-.3 -4.8L3.6 -4.8M-.4 -2.8L2.5 -2.8',null,steel,.55);}
    c.restore();
  }
  line(c,'M-1.9 6.25Q-.5 5.7 .55 6.55Q1.9 5.3 2.4 6.45L2.5 8.25Q1.9 10.35 -.25 10.45Q-2.45 9.85 -2.3 7.85Z',p.sun,ink,.78);
  c.restore();
}
function torso(c,p,back,profile){
  line(c,'M-4.6 -34Q-8.7 -33.2 -10 -29.8L-8.8 -23 -10.3 -12.6Q-5.7 -10.9 -.4 -12.1L2.4 -13Q5.2 -11.5 9.7 -12.3L8.1 -22.9 9.3 -29Q8.8 -32.7 3.6 -34.2Z',p.coat,ink,1.3);
  line(c,'M-8.7 -28Q-6.7 -27 -6 -24L-5.6 -14.1 -8.9 -13.4Z',p.dark,null);
  line(c,'M7.6 -25.4Q7 -18.5 8.5 -13.4L5.6 -13.7 5.4 -20.3Z',p.dark,null);
  if(back){
    line(c,'M-6.9 -30Q-.3 -26.9 6.5 -29.5M.1 -23.5L-.1 -14',null,p.dark,1);
  }else{
    c.save();if(profile){c.translate(2,0);c.scale(.77,1);}
    line(c,'M-3.8 -33.6L.2 -31.8 4.6 -33.8 2.1 -24.3 -.4 -20.8 -3 -26Z',p.shirt);
    const whiteCoat=['rx','md','lab'].includes(p.job);
    if(whiteCoat){
      line(c,'M-5 -33L-.8 -27 -.5 -20.6 -6.7 -26 -4.9 -27.4 -6.9 -29.6Z',paper);
      line(c,'M4.1 -33.1L.3 -27 -.5 -20.7 6.5 -26.3 4.6 -27.6 6.8 -29.7Z',paper);
      line(c,'M-.9 -20.2L-.7 -13.7',null,ink,.64);dot(c,.6,-17.2,.64,.64,ink);
      block(c,3.2,-24.8,5,4,.4,'#f5e7bd',ink,.5);c.fillStyle='#e87738';c.fillRect(3.6,-24.4,1.45,3);
      if(p.job==='md'){line(c,'M-5.1 -32Q-9.5 -24 -5.7 -22.4Q-1.6 -20.2 .4 -23.9L.9 -30.7M-3.1 -21.6Q-1.6 -15.2 3.8 -19.6',null,'#283542',1.2);dot(c,4.7,-20.3,1.55,1.6,'#71bac9',ink,.74);}
    }else if(p.job==='rn'){
      line(c,'M-5.3 -33.6L-.2 -27.8 4.7 -33.4 .7 -31.9 -.5 -30.8 -1.8 -32.3Z',paper);
      line(c,'M-9 -17.2L8.4 -16.7 8.5 -14.5 -9 -14.9Z',paper,ink,.74);
    }else if(p.job==='scrub')line(c,'M-5.3 -33.5L-.3 -26.3 4.3 -33.5',null,'#14614a',1.4);
    else {line(c,'M-6 -32.3Q-1.2 -27.2 4.1 -31.9',null,p.dark,1.5);line(c,'M-8 -17.6L7.0 -17.1',null,p.dark,1.5);}
    c.restore();
  }
  if(p.job==='rx'){
    line(c,back?'M7.3 -32.7L-7.9 -16.3':'M-6.6 -32.7L6.3 -15.3',null,ink,2.35);
    line(c,back?'M7.3 -32.7L-7.9 -16.3':'M-6.6 -32.7L6.3 -15.3',null,'#ec9f3a',1.2);
    c.save();c.translate(back?-7.4:6.5,-15.9);c.rotate(back?.1:-.18);block(c,-4.1,-2,8.3,6.9,1.4,'#ffb52d');line(c,'M-3.5 -.1L3.2 -.1',null,'#bd6c28',.63);cross(c,.1,1.9,1.7,'#087968');c.restore();
  }
}
const faceForm={
  rx:'M-11 -48Q-9 -54 1 -54Q12 -53 12 -44L11.9 -39Q12 -34.6 5.2 -32.2Q1 -29.9 -4.5 -31.8Q-9 -32.1 -11.6 -37.2Q-13.7 -40.5 -11 -48Z',
  rn:'M-12.1 -47.2Q-9 -54 0 -54Q11 -54 11.3 -44.1L11.1 -40Q14 -37.1 9.2 -33.2Q5 -30.3 -.5 -30.7Q-7.6 -31.3 -11 -35.3Q-14 -39.7 -12.1 -47.2Z',
  md:'M-11.3 -48Q-9.4 -55 1 -54Q12.4 -54.2 12 -43.1L11 -40.4 12.8 -36.8Q11.7 -31.2 5.2 -30.1L-.8 -29.5Q-6.8 -29 -9.3 -32.9L-11.6 -36.1Q-13.2 -41.3 -11.3 -48Z',
  lab:'M-10.9 -47.9Q-8 -54.8 .5 -54Q11.5 -53.7 12 -44.9L11.3 -40.1Q12 -36.1 7 -32.8L2 -30.7Q-5 -30.9 -9.4 -34.7Q-12 -38.3 -10.9 -47.9Z'
};
const hairForm={
 rx:'M-11.4 -38.8Q-16.6 -40.8 -14.4 -47.1L-17 -47.8Q-14.2 -51.2 -11.2 -50.9Q-13.6 -55 -8.9 -55.8Q-8 -60.1 -2.7 -58Q2.7 -62.7 6.2 -58.8Q11.1 -60.3 13.9 -56.2Q17.5 -52.6 11.9 -49.3Q7 -46.8 1.2 -48.4L3.2 -50.0Q-2.1 -48.0 -6.9 -48.8Q-8.4 -43.7 -11.3 -44.6Z',
 rn:'M-12.2 -38Q-16.4 -40.3 -14.5 -46.4Q-16.7 -51.3 -12.6 -54.8Q-7.9 -59.5 -1.7 -57.4Q4.1 -60.2 10.4 -55.9Q15.2 -53.1 13.0 -46.0Q9.6 -47.2 6.2 -51.1Q1.5 -46.7 -5.1 -47.6Q-8.3 -44.1 -10.1 -44.4L-10.9 -39Z',
 md:'M-12.4 -39.0L-14.8 -44.6 -13.9 -52.4 -16.2 -53.0Q-12.6 -54.5 -9.7 -54.4L-10.7 -57.7 -6.7 -55.7Q-3.2 -61.7 1.2 -58.7Q6.4 -62.9 8.2 -58.1Q13.7 -61.6 14.7 -56.7Q17.2 -52.3 12.1 -49.9L7 -49.0 8.7 -51.2Q4.5 -48.8 .4 -50.1L1.4 -52.0Q-3.1 -48.7 -9.3 -49.0L-10.1 -41.4Z',
 lab:'M-10.4 -40.5Q-15 -42 -14.2 -47.2Q-17.5 -48.5 -14.3 -52.7Q-14.9 -56 -10.8 -57.1Q-8 -61.9 -3 -59.6Q1.4 -63.1 6.7 -59.3Q12.5 -60.6 12.4 -56.4Q17.2 -55.9 14.6 -51.1Q13.8 -47.7 9.4 -49.1Q7.6 -46.2 3.4 -48.0Q.8 -45.6 -2.2 -48.5Q-5.1 -46 -7 -47.8L-8.8 -43.8Z'
};
function eyes(c,p,profile,blink){
  const xs=profile?[-.9,7.2]:[-4.9,5.0];
  c.save();
  xs.forEach((x,i)=>{
    const y=i?-43.1:-42.7;
    if(blink){c.beginPath();c.moveTo(x-1.9,y+.5);c.quadraticCurveTo(x,y-.35,x+1.9,y+.45);c.strokeStyle=ink;c.lineWidth=1.13;c.stroke();return;}
    const rx=profile&&i===1?1.66:(p.job==='elder'?2.28:2.53),ry=profile&&i===1?1.8:2.15;
    c.beginPath();c.moveTo(x-rx,y+.22);c.quadraticCurveTo(x-.2,y-ry*1.6,x+rx,y-.26);
    c.quadraticCurveTo(x+.26,y+ry*1.7,x-rx,y+.22);c.fillStyle='#fff4d9';c.strokeStyle=ink;c.lineWidth=.74;c.fill();c.stroke();
    dot(c,x+(profile?.65:.33),y+.1,profile&&i===1?.82:1.19,ry*.84,'#433c39');
    dot(c,x+.55,y-.42,.38,.46,'#fff9dc');
  });
  c.restore();
}
function hat(c,p,back){
  if(p.job==='rn'){
    line(c,'M-12.2 -53.3L-11 -57.8Q-5.2 -62.2 7 -60.5L12.4 -57.5 9.4 -52.3Q.4 -55.2 -9.6 -50.7Z',paper,ink,1.42);
    line(c,'M-10 -53.9Q-.8 -57.3 10.1 -54.2',null,'#24a6a9',1.1);
    if(!back)cross(c,1,-57.8,2.4,'#dc5539');}
  if(p.job==='scrub'){
    line(c,'M-13.9 -44.2Q-17.6 -49.4 -10.8 -56Q-4.1 -62.5 4.4 -58.9Q15.7 -57.1 14.0 -47.1L11.8 -44.3Q2 -49 -9.2 -45.2Z','#19b18b',ink,1.3);
    line(c,'M-12.8 -46.1Q-.9 -51.1 12.6 -46.3M-4.5 -56.4Q-7.1 -53.7 -7.7 -50.6',null,'#086e5a',1);
    line(c,'M-12.6 -47.7L-18.2 -45.3 -13.9 -49.2 -17.3 -50.5Z','#078773',ink,.8);}
  if(p.job==='guest'){
    line(c,'M-13 -47.5Q-14.1 -58.8 -2.3 -58.6Q9.7 -59 12.7 -49.9L17.1 -49.4Q18.6 -47.9 16.4 -46.6L3 -47 -9.9 -44.1Z','#f5a82b',ink,1.2);line(c,'M-11 -49Q-3.4 -51.9 10.5 -50.2',null,'#b56129',1);}
}
function head(c,p,back,profile,blink,pose){
  const style=hairForm[p.job]?p.job:(p.job==='guest'?'rx':p.job==='elder'?'md':'rn');
  if(p.job==='rn'||p.job==='rx'){
    line(c,'M-8 -49C-19 -52 -21 -43.6 -16.4 -41.1Q-13.8 -38 -16.3 -36.0Q-10.8 -35.0 -7.5 -40.1Z',p.hair,ink,1.15);
    if(p.job==='rn')dot(c,-13.4,-44.4,1,1.5,'#f4a73c');
  }else if(p.job==='lab'){
    line(c,'M-6.4 -53Q-12.6 -50.9 -16 -53Q-22.1 -56 -18.3 -60.3Q-18.9 -65.1 -13.4 -64.9Q-8 -67.4 -5.2 -61.7Q-2.5 -58.8 -6.4 -53Z',p.hair,ink,1.2);
    line(c,'M-10 -54.7L-6.7 -59.2',null,'#ff9b30',1.8);
  }
  if(back){
    line(c,'M-12.5 -42Q-15.9 -51.4 -10 -56Q-4.4 -60.1 4.3 -58.3Q15 -57.2 13.4 -45.7Q13.5 -37.8 9.8 -33.9L6.4 -34.4 3.1 -32.9 -3.3 -34.2 -6.6 -32.9 -9.0 -35.6 -11.5 -35.9Z',p.hair,ink,1.4);
    line(c,hairForm[style],p.light,ink,1.18);
    line(c,'M-10 -42.2Q-5.5 -39.3 -3.6 -37.9M.8 -41Q3.3 -38.8 6.5 -38.4',null,p.light,.84);
    hat(c,p,true);return;
  }
  dot(c,-11.8,-40.6,3.0,3.65,p.skin,ink,.94);dot(c,11.8,-40.3,2.3,2.6,p.skin,ink,.75);
  line(c,faceForm[p.job]||faceForm.md,p.sun,ink,1.35);
  line(c,'M-10.7 -40.4Q-10.4 -34.6 -5.7 -33.1Q-.6 -30.6 5.6 -32.6Q-.4 -28.2 -7 -32.0Q-11 -34.3 -10.7 -40.4Z',p.skin,null);
  c.save();if(profile)c.translate(1.55,0);
  eyes(c,p,profile,blink);
  if(p.job==='md'){
    line(c,'M-8.2 -43.7Q-7.7 -47.2 -1.9 -46.2L-1.3 -41.4Q-4.1 -38.2 -7.1 -40.2ZM1.9 -45.9Q6.8 -47.6 9.3 -45.3L9 -40.7Q6.1 -38.4 3.2 -40.4ZM-1.4 -43.6Q.1 -44.4 2 -43.8',null,ink,1.12);
  }else if(p.job==='lab'){
    line(c,'M-10 -45.4Q-5.9 -48.0 -1.2 -45.7L-.3 -41.6Q-3.1 -38.4 -7.5 -39.7ZM1.7 -45.9Q6 -48.1 10 -45.0L9.2 -41.5Q5.8 -38.3 2.4 -40.3ZM-.3 -44L1.7 -44',null,ink,1.05);
  }
  line(c,profile?'M5.6 -42.5Q6.3 -40.2 10.7 -40.0Q13 -39.1 11 -37.5Q8.5 -36.1 5.8 -37.0':'M.1 -41.7Q1.5 -40.2 4.5 -40Q7.3 -39.1 5.3 -37.3Q3.5 -36.1 .9 -37.1',p.skin,ink,.8);
  if(p.job==='scrub'){
    line(c,'M-10 -38.5Q.2 -35.9 10.4 -39.3L8.4 -33.7Q2.1 -29.5 -6.8 -33.8Z','#bfe8cc',ink,.85);line(c,'M-7.7 -37.1L-12 -40.1M-3.4 -34.7Q1 -33.1 6.7 -35.4',null,'#598b7a',.7);
  }else{
    line(c,p.job==='elder'?'M-4.6 -34.0Q0 -35.5 5.9 -34.4M-3.1 -32.9L3.1 -32.4':pose==='cheer'?'M-5.2 -35.6Q.8 -33.9 7 -36.2Q5.4 -30.6 -.8 -31.8Q-4.2 -32 -5.2 -35.6Z':'M-3.8 -35.4Q.4 -33.8 5.6 -35.9Q3.3 -32.3 -.4 -32.9Q-2.7 -33.1 -3.8 -35.4Z',p.job==='elder'?null:paper,ink,.82);
    if(p.job==='elder'){line(c,'M-8.8 -37.1L-6.4 -36.2M6.2 -36.4L8.3 -37.4',null,'#96664f',.65);}
  }
  c.restore();line(c,hairForm[style],p.hair,ink,1.3);
  line(c,style==='lab'?'M-11 -54Q-9 -57 -6.9 -55.6M1 -56.7Q3.5 -58.7 5.4 -56.9':'M-12.5 -50.6Q-8.2 -55.1 -4.1 -54.6M-.3 -55.9Q4.6 -59 7 -55.6M7.6 -53.4Q10 -54.5 11.3 -53.5',null,p.light,1.31);
  if(!blink)line(c,'M-7.4 -46.8L-3.3 -47.8M3.5 -47.4L7.7 -46.8',null,ink,1.02);
  if(p.job==='rx')line(c,'M-9.6 -48.2L-7.3 -51.0 M-8 -47.8L-5.9 -50.2',null,'#ffb62e',1.16);
  hat(c,p,false);
}
export function drawActor(ctx,actor,t=0){
  const p=cast[actor.role]||cast[aliases[actor.role]]||cast.visitor;
  const phase=Number.isFinite(actor.phase)?actor.phase:0, time=actor.reducedMotion?0:t, walking=actor.walking&&!actor.reducedMotion;
  const step=time*10.4+phase,swing=walking?Math.sin(step):0,breath=Math.sin(time*1.8+phase);
  const back=actor.facing==='up',profile=['left','right'].includes(actor.facing);
  const reading=actor.pose==='read'&&!back,offer=actor.pose==='offer'&&!back;
  const wave=actor.pose==='cheer'&&!back;
  const scale=Number.isFinite(actor.scale)?actor.scale:1;
  ctx.save();ctx.translate(actor.x,actor.y);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  dot(ctx,1.2,.85,11.5,2.4,'rgba(25,51,58,.16)',null,0,-.04);
  dot(ctx,0,.45,6.5,1.45,'rgba(25,51,58,.19)');
  if(actor.facing==='left')ctx.scale(-1,1);
  ctx.scale(p.build,1);
  leg(ctx,p,-1,step+Math.PI,walking,profile,back);leg(ctx,p,1,step,walking,profile,back);
  // Counter-rotation balances the shoulders above the planted hip.
  const bob=walking?-.80*Math.cos(2*step):breath*.23;
  ctx.translate(profile&&walking?.3:0,-3.5+bob);
  ctx.rotate(walking?swing*(profile?.025:.018):breath*.005);
  const easySway=actor.reducedMotion?0:Math.sin(time*1.5+phase)*.032;
  arm(ctx,p,-1,reading?-.62:offer?-.5:.21+swing*.37,-.13-easySway,null,back,profile);
  torso(ctx,p,back,profile);
  const blink=!actor.reducedMotion&&((time+phase)%4.05+4.05)%4.05<.12;
  ctx.save();ctx.translate(0,-31.4);ctx.rotate(reading?.105+.014*breath:wave?-.043:walking?-swing*.02:easySway*.26);
  ctx.scale(profile?.79:.83,.80);ctx.translate(profile?1.15:0,31.4);head(ctx,p,back,profile,blink,actor.pose);ctx.restore();
  const shoulder=wave?-1.84+easySway*2:reading?-.62:offer?-1.04:-.13-swing*.35;
  const elbow=wave?-.57:reading?-1.05:offer?-.69:-.20-.14*Math.max(0,-swing);
  const item=(reading||offer||p.job==='rx'&&!walking)?'slip':p.job==='lab'&&!walking?'chart':null;
  arm(ctx,p,1,shoulder,elbow,item,back,profile);
  ctx.restore();
}
/* A close-up at the prescription counter. The pen, wrist and handwritten check follow
   the same path so the gesture reads clearly on the small version of the desk. */
const deskInk='#233d44', deskPaper='#fff8df';
function vignetteRoom(c){
  line(c,'M8 122V44Q8 13 39 13H210Q236 13 239 40L243 118Z','#c5ded1',null);
  line(c,'M9 96V43Q8 18 33 14H75L29 112Z','#e1ebcf',null);
  line(c,'M188 17H214Q235 17 236 41V99H184Z','#a9cfc5',null);
  // Shallow dispensary shelf behind the pharmacist, receding into the lit opening.
  line(c,'M15 52L36 42H91V47L37 49 15 59Z','#d0bb90',null);
  line(c,'M17 80L37 68H90V73L37 75 17 85Z','#c0b58f',null);
  for(const [x,y,w,h,col] of [[24,51,8,12,'#9cbdb4'],[35,47,9,15,'#6baf9f'],[47,46,7,13,'#d69c71'],[58,46,11,15,'#94b9b7'],[24,76,7,14,'#a5bba2'],[35,71,7,12,'#86a9a4'],[47,70,9,14,'#c59e83'],[60,70,9,11,'#8eafa1']]){
    block(c,x,y-h,w,h,1.5,col,null);block(c,x+1,y-h-2,w-2,3,.7,'#dde7cf',null);
    block(c,x+.8,y-h*.64,w-1.6,3,.4,'#f1eed1',null);
  }
  line(c,'M187 16V82M213 17V81M187 43H238',null,'#91b9b4',2);
  line(c,'M198 21L188 33M221 50L211 66',null,'#deead9',2.8);
  // Brass reading light, two wooden joints and a warm cone on the paper.
  line(c,'M22 110L18 70 39 48',null,deskInk,6);
  line(c,'M22 109L18 70 39 48',null,'#db9c65',2.7);
  dot(c,18,70,3.3,3.3,'#eac88d',deskInk,1.25);
  line(c,'M33 48Q38 39 44 45L53 52 39 61 30 56Z','#376e69',deskInk,1.4);
  line(c,'M37 58L54 48 57 52 39 63Z','#f2c96e',deskInk,1.25);
  line(c,'M40 63L55 54 124 118 63 126Z','rgba(255,231,156,.29)',null);
  // Stool and jacket stay steady while the hand works.
  line(c,'M171 86Q190 79 193 89L187 116 156 120Z','#398d80',deskInk,1.7);
  line(c,'M115 79Q101 80 93 91L77 111 95 119 112 110 109 122 173 115 167 91Q162 78 145 74Z','#f9f3d9',deskInk,1.85);
  line(c,'M110 96Q102 110 93 113L86 111 90 118 109 114 116 100Z','#b8cec0',null);
  line(c,'M145 76Q160 81 160 91L162 113 172 113 167 91Q161 78 145 76Z','#acc8bd',null);
  line(c,'M120 78L130 82 142 74 137 92 127 97Z','#267c70',deskInk,1.15);
  line(c,'M117 78L112 90 119 89 117 94 127 101 129 84Z',deskPaper,deskInk,1.1);
  line(c,'M142 74L148 81 143 82 146 86 131 98 130 83Z',deskPaper,deskInk,1.1);
  line(c,'M150 95L163 93 163 102 151 104Z','#e8ebcd',deskInk,.85);
  line(c,'M154 94L153 90M157 94L158 89',null,'#ba7250',1.5);
  line(c,'M149 104L151 113M109 100L113 102',null,'#859f94',1.1);
  // Sloped desktop and thick paper lot, anchored below both hands.
  line(c,'M6 111L188 99 244 116 246 127 70 143 4 124Z','#b27c53',deskInk,2);
  line(c,'M6 110L184 98 244 115 68 132Z','#eed39f',deskInk,1.7);
  line(c,'M15 119L53 130M185 102L218 112M199 122L234 119',null,'#c49c69',1.1);
  line(c,'M66 115L121 106 158 117 103 127Z','#386860',deskInk,1.35);
  line(c,'M70 114L121 107 153 117 103 125Z','#fff8dc',deskInk,1);
  line(c,'M80 115L101 112M87 117L112 113M96 119L114 116',null,'#94a493',1);
  c.save();c.translate(128,112);c.rotate(-.12);c.font='bold 6px Georgia,serif';c.fillStyle='#337b70';c.fillText('℞',0,0);c.restore();
  // The free hand holds the lower corner against the desk.
  line(c,'M154 97Q159 96 163 102L166 106 151 115 140 111 140 107Z','#fff5d9',deskInk,1.55);
  line(c,'M144 106L149 112 144 115 138 111Z','#b9cfc1',deskInk,1.0);
  line(c,'M140 109Q138 108 134 110L130 114 127 115Q126 117 129 117L136 115Q142 116 144 112Z','#efb383',deskInk,1.15);
  // A ceramic pen cup and a folded blank dispensing label.
  line(c,'M195 100L193 86M200 99L202 83M205 101L209 89',null,deskInk,2.7);
  line(c,'M193 87L193 83M202 85L202 81M208 91L209 87',null,'#d6855c',2);
  line(c,'M188 96Q198 91 210 96L207 106Q196 111 191 105Z','#318878',deskInk,1.4);
  line(c,'M224 109L231 106 238 110 229 114Z','#fff2ca',deskInk,.85);
}
function vignetteProfile(c){
  // Head and neck tilt toward the line being inspected.
  line(c,'M121 66L121 78Q126 86 132 85L139 75 140 64Z','#d68561',deskInk,1.4);
  line(c,'M121 70Q127 78 137 75L140 65Z','#ae6856',null);
  line(c,'M107 38Q109 21 127 20Q147 18 155 34Q160 47 150 63L142 72 128 77 116 74 112 67 106 63 108 59 103 56 106 52Z','#f2b987',deskInk,1.8);
  line(c,'M146 45Q155 42 153 53Q151 60 145 61L141 69 131 74 120 73 126 77 137 76 147 68 153 59 156 44Z','#d89572',null);
  line(c,'M108 51Q108 46 110 43L119 39Q118 46 114 47Q127 43 132 35Q136 44 146 46L146 55 152 55Q166 46 161 32L156 34Q158 23 151 21Q149 15 141 17Q133 9 125 17Q116 12 110 22Q100 21 99 30L95 33Q98 40 103 40Q97 46 103 51Z','#453c3e',deskInk,1.9);
  line(c,'M103 33Q108 26 116 27M119 23Q127 20 133 22M140 25Q150 24 153 32',null,'#96694f',2.1);
  line(c,'M151 47Q157 42 157 49Q156 56 150 57L147 53Z','#f0b081',deskInk,1.1);
  line(c,'M152 51Q154 46 155 49',null,'#ab7057',.95);
  line(c,'M105 53L116 54Q119 59 115 61Q110 63 106 60ZM121 53L136 52Q139 59 133 61Q126 63 122 60ZM117 55Q118 53 121 55L121 56M137 54L150 49',null,'#2e5755',1.6);
  line(c,'M115 57L113 63 118 63',null,'#aa7056',1.02);
  line(c,'M119 67Q123 68 127 65',null,deskInk,1.12);
  line(c,'M109 49Q112 48 116 50M123 48Q128 45 134 47',null,'#5c443c',1.4);
  dot(c,126,68,2.8,.9,'#df9c77');
}
function vignetteGesture(c,t,still){
  const at=still?2.42:t%5.2;
  const trace=Math.min(1,Math.max(0,(at-1.0)/1.12));
  const reset=Math.min(1,Math.max(0,(at-3.15)/1.38));
  const home=reset*reset*(3-2*reset),lift=Math.sin(Math.PI*home)*3.6;
  const checkY=trace<.35?trace*5.1:1.785-(trace-.35)*6.0;
  const px=108+trace*6*(1-home),py=116+checkY*(1-home)-lift;
  if(trace>0){
    c.beginPath();c.moveTo(108,116);
    if(trace>.35)c.lineTo(110.1,117.8);
    c.lineTo(108+trace*6,116+checkY);c.globalAlpha=1-home;c.strokeStyle='#397c70';c.lineWidth=1.1;c.stroke();c.globalAlpha=1;
  }
  // Cuff, tucked thumb, and pencil are drawn about the writing point.
  line(c,'M99 92Q94 93 90 98L86 106Q83 111 89 113Q94 115 99 110L106 103Z','#fff5d6',deskInk,1.65);
  c.save();c.translate(px,py);c.rotate(-.06+trace*.06);
  line(c,'M-19 -7Q-14 -14 -10 -15L-5 -14 -5 -10 -12 -6Z','#f2b783',deskInk,1.25);
  line(c,'M-9 -19L-6 -20 1 -1 0 0 -2 -2Z','#d99144',deskInk,.95);
  line(c,'M-12 -12Q-10 -16 -7 -15L-2 -12Q0 -11 -1 -9Q-2 -8 -4 -9L-8 -11 -8 -9 -4 -7Q-2 -5 -5 -5L-11 -7 -14 -6Z','#f3bd8c',deskInk,1.05);
  c.restore();
}
function vignetteExpression(c,t,still,portrait){
  const at=still?2.42:t%5.2;
  c.save();c.translate(131,79);
  c.rotate(still?0:Math.sin(t*Math.PI*2/5.2-.6)*.024);
  c.translate(-131,-79);c.drawImage(portrait,0,0,250,145);
  const blink=!still&&(at>.56&&at<.70||at>4.3&&at<4.42);
  if(blink)line(c,'M108 56Q110 58 113 56M124 55Q128 58 132 55',null,deskInk,1.1);
  else{line(c,'M108 55Q110 54 113 56M124 55Q127 53 132 55',null,deskInk,1);dot(c,111,56.6,1.12,1.5,deskInk);dot(c,127.8,56.4,1.35,1.6,deskInk);}
  c.restore();
}
export function drawDeskVignette(canvas){
  if(!canvas||typeof canvas.getContext!=='function')return ()=>{};
  const c=canvas.getContext('2d');if(!c)return ()=>{};
  canvas.setAttribute('aria-hidden','true');
  const room=document.createElement('canvas'),dpr=Math.min(2,Math.max(1,window.devicePixelRatio||1));
  room.width=canvas.width=Math.round(250*dpr);room.height=canvas.height=Math.round(145*dpr);
  const background=room.getContext('2d');background.scale(dpr,dpr);background.lineCap=background.lineJoin='round';vignetteRoom(background);
  const portrait=document.createElement('canvas');portrait.width=room.width;portrait.height=room.height;
  const pc=portrait.getContext('2d');pc.scale(dpr,dpr);pc.lineJoin=pc.lineCap='round';vignetteProfile(pc);
  const prefs=window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,last=0,clock=1.4,visible=true,dead=false;
  function paint(){
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,250,145);c.drawImage(room,0,0,250,145);
    c.lineCap=c.lineJoin='round';vignetteExpression(c,clock,prefs.matches,portrait);vignetteGesture(c,clock,prefs.matches);
  }
  function run(now){
    frame=0;if(dead||!visible||document.hidden||prefs.matches)return;
    if(!last||now-last>=1000/18){clock+=last?Math.min(.12,(now-last)/1000):0;last=now;paint();}
    frame=requestAnimationFrame(run);
  }
  function schedule(){
    if(frame)cancelAnimationFrame(frame);frame=0;last=0;
    if(dead||!visible||document.hidden)return;
    paint();if(!prefs.matches)frame=requestAnimationFrame(run);
  }
  const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();});
  observer.observe(canvas);prefs.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);schedule();
  return ()=>{dead=true;cancelAnimationFrame(frame);observer.disconnect();prefs.removeEventListener('change',schedule);document.removeEventListener('visibilitychange',schedule);};
}
