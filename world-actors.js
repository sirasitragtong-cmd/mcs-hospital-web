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
function leg(c,p,side,angle,profile,back){
  c.save();c.translate(side*(profile?2.1:4.2),-12.9);c.rotate(angle);
  line(c,'M-3.1 -2.6L3.0 -2.6 2.4 8.0 1.1 9 -2.1 8.3Z',p.pants,ink,1.15);
  line(c,'M-2.4 5.5L2.3 5.1 2.1 7.1 -2.2 7.4Z','#587a85',null);
  line(c,'M-2.9 8.1Q-.5 8.8 2.2 7.9L3.4 9.5Q7.1 9.7 7.3 11.2 7.5 13.4 5 13.4L-3.4 13.3Q-4.4 12.5 -3.4 10.5Z',back?'#263e44':'#26424b',ink,1.1);
  line(c,'M-3.2 11.9Q-.3 12.6 6.9 11.9',null,'#ffe3b3',.95);
  c.restore();
}
function medicine(c){
  line(c,'M-3.4 0L-3.8 -7.1Q-3.9 -8.7 -2 -9L-2 -11.3 2.8 -11.6 3.1 -9.4Q5.0 -9 5.1 -7.4L5.3 -.1Q2.3 2.5 -3.4 0Z','#f19e29',ink,1);
  block(c,-3.2,-12.5,6.9,3,1,'#fff4cb',ink,.8);
  line(c,'M-3.3 -6.9Q.1 -5.9 4.8 -7.1L5 -2.7Q1.6 -1.1 -3.2 -2.3Z',paper,ink,.45);
  cross(c,.7,-4.4,1.7,'#0f8777');
}
function hand(c,p,side,angle,prop,back){
  c.save();c.translate(side*7.4,-30.5);c.rotate(angle);
  line(c,'M-2.6 -.8Q-.7 -2.6 2.4 -.3Q4.5 2.5 3.1 7.8L2.6 10.7 -3 10.3Q-3.2 6 -3.4 4T-2.6 -.8Z',p.coat,ink,1.15);
  line(c,'M-3 7.2Q-.2 8.2 3.0 7.7L2.7 10.6 -3 10.3Z',p.dark,ink,.63);
  if(prop==='bottle'&&!back){c.save();c.translate(1.5,11.1);c.rotate(-angle-.08);medicine(c);c.restore();}
  if(prop==='chart'&&!back){
    c.save();c.translate(.6,10);c.rotate(-angle-.16);block(c,-2.1,-8.5,7.2,10.6,.85,'#ac6838',ink,.9);
    block(c,-1.1,-7.4,5.2,8,.3,'#fff6cf',null);block(c,.1,-9,3,2,.3,steel);
    line(c,'M-.5 -4.7L3.7 -4.7M-.5 -2.8L2.4 -2.8',null,steel,.55);c.restore();
  }
  line(c,'M-2.7 9.8Q-.6 9.2 .7 10.1Q2.5 8.7 3.0 10.7Q3.6 12.7 2 13.6Q-.5 15.7 -2.6 13.9Q-4.1 12.9 -2.7 9.8Z',p.sun,ink,.9);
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
    const rx=profile&&i===1?1.8:(p.job==='elder'?2.7:3);
    dot(c,x,y,rx,p.job==='elder'?2.7:3.8,'#fff6df',ink,.83,(i?-.04:.04));
    dot(c,x+(profile?.8:.55),y+.6,1.18,1.77,ink);
    dot(c,x+.65,y-.12,.38,.5,'#fff');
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
  const swing=walking?Math.sin(time*10.4+phase):0,breath=Math.sin(time*2.18+phase),back=actor.facing==='up',profile=actor.facing==='left'||actor.facing==='right',wave=actor.pose==='cheer'&&!back;
  const scale=Number.isFinite(actor.scale)?actor.scale:1;
  ctx.save();ctx.translate(actor.x,actor.y);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  dot(ctx,2,.55,13.2,3.2,'rgba(28,38,45,.18)',null,0,-.04);dot(ctx,1,.1,8.6,1.6,'rgba(28,38,45,.24)');
  if(actor.facing==='left')ctx.scale(-1,1);
  ctx.scale(p.build,1);ctx.translate(0,-(walking?Math.abs(swing)*1.55:breath*.30));
  leg(ctx,p,-1,-swing*(profile?.66:.39)+.055,profile,back);leg(ctx,p,1,swing*(profile?.66:.39)-.055,profile,back);
  ctx.rotate(walking?swing*.043:breath*.010);
  hand(ctx,p,-1,.35+swing*.45,null,back);torso(ctx,p,back,profile);
  const blink=!actor.reducedMotion&&((time+phase)%4.05+4.05)%4.05<.12;
  ctx.save();ctx.translate(0,breath*.18);ctx.rotate(wave?-.055:0);head(ctx,p,back,profile,blink,actor.pose);ctx.restore();
  hand(ctx,p,1,wave?-2.1+Math.sin(time*2.8+phase)*.11:-.19-swing*.47,p.job==='rx'?'bottle':p.job==='rn'||p.job==='lab'?'chart':null,back);
  ctx.restore();
}