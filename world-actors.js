// Draw from the character's feet so the same puppet can stand at a counter or walk the plaza.
const palettes = {
  player:     {hair:'#754158', fringe:'#a45e57', glint:'#f9b18a', iris:'#9d6343', coat:'#fff9f2', shade:'#dacfe6', shirt:'#57bc9e', pants:'#51516d', skin:'#ffdcbb', blush:'#e99492', kind:'rx'},
  pharmacist: {hair:'#754158', fringe:'#ac6955', glint:'#f3b082', iris:'#925333', coat:'#fffaf4', shade:'#d5cfe6', shirt:'#76c9ac', pants:'#57516a', skin:'#ffd6b1', blush:'#e99385', kind:'rx'},
  nurse:      {hair:'#88505b', fringe:'#b46c52', glint:'#ffd0a0', iris:'#8b6045', coat:'#cae8ff', shade:'#90b9df', shirt:'#edf7ff', pants:'#6a75a6', skin:'#ffdbbb', blush:'#f09892', kind:'rn'},
  doctor:     {hair:'#38465f', fringe:'#535b7c', glint:'#b7bfdc', iris:'#4c6581', coat:'#f7f8ff', shade:'#c8cfe2', shirt:'#88afd0', pants:'#4e5975', skin:'#edc19e', blush:'#d99783', kind:'md'},
  surgeon:    {hair:'#3a5259', fringe:'#436b77', glint:'#95cbd0', iris:'#59726b', coat:'#67beae', shade:'#45978c', shirt:'#c4eee4', pants:'#518c87', skin:'#f5c89f', blush:'#de988a', kind:'scrub'},
  technician: {hair:'#815548', fringe:'#a5684d', glint:'#f7bc80', iris:'#637e80', coat:'#f8f6ff', shade:'#d3c8e6', shirt:'#c29fc6', pants:'#72677f', skin:'#f0c1a0', blush:'#e29a87', kind:'lab'},
  visitor:    {hair:'#68515a', fringe:'#8d6d61', glint:'#dfb18e', iris:'#75644c', coat:'#ffc387', shade:'#e69b7d', shirt:'#f8e3ae', pants:'#6e7692', skin:'#efbd99', blush:'#db9588', kind:'guest'},
  patient:    {hair:'#767084', fringe:'#9b92a3', glint:'#ded4d9', iris:'#746481', coat:'#e3c8f3', shade:'#bca3d9', shirt:'#fff4ec', pants:'#8a91a2', skin:'#ffd6b4', blush:'#e99d98', kind:'guest'}
};
const roleAliases={reception:'nurse',receptionist:'nurse',clerk:'nurse',info:'nurse',dentist:'surgeon',lab:'technician',pharmacy:'pharmacist',resident:'visitor',staff:'doctor',elder:'patient'};
const ink='#49384c';
const shapes=new Map();
function path(ctx,d,fill,stroke=ink,width=.86){
  let p=shapes.get(d);if(!p){p=new Path2D(d);shapes.set(d,p);}
  if(fill){ctx.fillStyle=fill;ctx.fill(p);}
  if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(p);}
}
function oval(ctx,x,y,rx,ry,color,tilt=0){
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,tilt,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
}
function cross(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.fillRect(x-r,y-r*.34,r*2,r*.68);ctx.fillRect(x-r*.34,y-r,r*.68,r*2);
}
function leg(ctx,style,side,swing,back,profile){
  ctx.save();ctx.translate(side*(profile?2.5:4),-10);
  ctx.rotate(swing);
  path(ctx,'M-2.7 -2 Q0 -3.5 2.6 -2 L2 5.7 Q.2 7.3 -2.2 5.8Z',style.pants);
  path(ctx,'M-2.4 4.7 L2 4.7 2.3 7.6 Q6 8.1 5.2 10 Q4.2 11 -2.2 10.1 Q-3.4 9.5 -2.9 7.8Z',back?'#66627e':'#70586c');
  path(ctx,'M-2.7 9 Q1 10 5 9.3',null,'#f3d9cf',.85);
  if(!back)path(ctx,'M.5 6.9 L2 6.9',null,'#f1dfdd',.7);
  ctx.restore();
}
function coat(ctx,p,back,profile){
  const medical=['rx','md','lab'].includes(p.kind), rn=p.kind==='rn';
  path(ctx,'M-4.3 -30.7 Q-7.6 -30 -9.7 -26.6 L-9.1 -19.8 -10.2 -9.4 Q-7.6 -7.3 -2.8 -8.6 L.1 -9.3 Q4.3 -7.6 9.6 -8.8 L8 -20 9 -25.2 Q7.3 -29 3.4 -30.7Z',p.coat);
  path(ctx,'M-9.4 -24 Q-6.7 -22 -6 -18 L-5 -10 Q-7.2 -10.2 -9.4 -9.6Z',p.shade,null);
  path(ctx,'M7.1 -23 Q7.1 -14.2 8.7 -10 L6 -9.8 Q4.9 -18.4 5.9 -22Z',p.shade,null);
  if(back){
    path(ctx,'M-6.8 -27 Q-.9 -23 6.4 -26',null,p.shade,1.4);
    path(ctx,'M-.5 -20 L.1 -11',null,p.shade,.8);return;
  }
  ctx.save();if(profile){ctx.translate(2,0);ctx.scale(.77,1);}
  path(ctx,'M-3.3 -30 Q0 -28.7 3.8 -30 L2.8 -22.8 -.7 -17 -3.8 -23Z',p.shirt);
  if(medical){
    path(ctx,'M-4.8 -30.3 L-1.1 -25.1 -.7 -18 -5.9 -23.8 -4.4 -25.3 -6.3 -26.7Z','#fffcf4');
    path(ctx,'M4.1 -30.4 L.4 -24.5 -.7 -18 5.4 -23.7 3.5 -25 5.6 -26.8Z','#f7f1fc');
    path(ctx,'M-.9 -17.5 L-.6 -9.5',null,'#ae9cba',.65);
    for(const y of [-17,-14,-11.5])oval(ctx,.6,y,.55,.55,'#917b96');
    path(ctx,'M4 -22.2 L7.6 -22.2 7.4 -18.1 4 -18.1Z','#fcfff6','#7d748a',.5);
    path(ctx,'M5.7 -23.2 L5.7 -21.8',null,'#5f7898',.75);cross(ctx,5.8,-20.1,1.15,'#509477');
    path(ctx,'M-7.1 -16.2 L-3.8 -16.6 -3.7 -13 -6.6 -12.9Z',p.shade,'#b6a9c2',.45);
  }else if(rn){
    path(ctx,'M-4.3 -30.1 Q-2.6 -26 .1 -25.6 Q2.9 -26.2 4.5 -30.1 L1.2 -28.1 -.1 -27.2 -1.4 -28.1Z','#fdf8fc');
    path(ctx,'M-8.8 -15.1 Q-.4 -13.7 8.3 -15.3 L8.6 -13.4 Q-1 -12 -9.1 -13.3Z','#f0e4fa','#8c8ba8',.48);
    cross(ctx,5.6,-22.5,1.5,'#df666f');
  }else if(p.kind==='scrub'){
    path(ctx,'M-4.2 -29.8 L-.1 -23.6 4.3 -29.7 M-3.9 -29.1 L.2 -26.4',null,'#357e7a',.85);
  }else{
    path(ctx,'M-4.6 -29.2 Q0 -23.4 4 -29.3',null,p.shade,2.1);
    path(ctx,'M-7 -14.3 Q-.6 -11.3 7 -14.3',null,p.shade,1);
  }
  ctx.restore();
}
function prop(ctx,kind){
  if(kind==='bottle'){
    path(ctx,'M-2.3 .3 L-2.7 -5.9 Q-2.9 -7.3 -1.6 -7.8 L-1.5 -9.7 2.4 -9.8 2.7 -7.8 Q4 -7.4 4.1 -6.2 L4.4 .1 Q4.2 1.3 1.2 1.3 Q-1.9 1.5 -2.3 .3Z','#de9156');
    path(ctx,'M-2 -9 L-2.3 -11 Q-.3 -11.9 2.9 -11.3 L3.3 -9.1Z','#f9ede1');
    path(ctx,'M-2.6 -5.8 Q.8 -5 3.9 -6 L4.2 -2 Q.8 -1 -2.4 -1.7Z','#fff8e4','#a77765',.38);cross(ctx,.8,-3.5,1.5,'#5ca86d');
  }else if(kind==='board'){
    path(ctx,'M-2.5 -7 L4 -6 2.5 2 -4 1Z','#cc9b77');
    path(ctx,'M-1.8 -6.2 L3 -5.6 1.8 .5 -3.1 -.1Z','#fff4de',null);
    path(ctx,'M-.5 -6.5 L1.6 -6.2',null,'#8195a3',1);
    path(ctx,'M-1.3 -4.5 L1.7 -4 M-1.6 -3 L.7 -2.7',null,'#87a7ae',.45);
  }
}
function arm(ctx,p,side,swing,back,mode){
  ctx.save();ctx.translate(side*7.3,-26);ctx.rotate(swing);
  const held=!back&&side===1&&mode;
  path(ctx,'M-2.2 -.2 Q-.1 -2 2.1 -.3 Q3.3 2 2.2 5.9 L1.9 7.9 -2.5 7.8 Q-3.6 4 -2.2 -.2Z',p.coat);
  path(ctx,'M-2.6 6.2 L1.9 6.6 1.8 8.1 -2.4 7.8Z',p.shade,'#9b8a9c',.48);
  ctx.translate(-.3,9.1);
  if(held){
    ctx.save();ctx.rotate(-swing);ctx.translate(2.4,-.4);prop(ctx,mode);ctx.restore();
  }
  path(ctx,'M-1.8 -1.7 Q-.3 -2.3 .5 -1.3 Q1.9 -2.4 2.3 -1.1 Q2.6 .8 1.1 2 Q-.8 2.9 -2.1 1.3 Q-3.1 -.3 -1.8 -1.7Z',p.skin);
  ctx.restore();
}
function eye(ctx,x,y,p,blink,squint){
  ctx.save();ctx.translate(x,y);
  if(blink||squint){
    path(ctx,'M-2.6 .3 Q-.5 -2.1 2.3 .1',null,'#503d51',1.04);ctx.restore();return;
  }
  path(ctx,'M-2.7 .2 Q-2.8 -2.7 -.3 -3.1 Q2.4 -3.1 2.5 -.1 Q2.4 2.7 -.2 2.8 Q-2.2 2.6 -2.7 .2Z','#fff8eb','#644654',.65);
  oval(ctx,.05,-.25,1.86,2.67,p.iris);oval(ctx,.12,-1.07,1.3,1.48,'#46374e');
  oval(ctx,-.64,-1.77,.85,.93,'#fffdf8');oval(ctx,.72,1.16,.44,.6,'#ffe5b7');
  path(ctx,'M-2.9 -.1 Q-2.5 -3 0 -3.2 Q1.8 -3.2 2.5 -1.4',null,'#4d354b',1.03);
  ctx.restore();
}
function cap(ctx,p){
  if(p.kind==='rn'){
    path(ctx,'M-10.6 -54.2 Q-2 -61.3 8.8 -57 L11.1 -54.7 8.1 -50.9 Q-.7 -53.8 -8.9 -50.8Z','#fffaf1');
    path(ctx,'M-9 -52.3 Q-1.5 -55.2 8.6 -52.3',null,'#adcce7',.7);cross(ctx,.1,-55.3,2,'#e36971');
  }else if(p.kind==='scrub'){
    path(ctx,'M-12.7 -44.9 Q-16.5 -49 -10.9 -54.5 Q-4.2 -60.2 5.6 -56.3 Q14.5 -54.1 13 -44.7 Q6.3 -48 -1.2 -47.3 Q-7.8 -47.2 -12.7 -44.9Z','#74c6b7');
    path(ctx,'M-11.8 -47 Q1.3 -51.5 12.3 -47 M-5.7 -54.7 Q-7 -52.1 -7.2 -50.3',null,'#3d938c',.76);
  }
}
function head(ctx,p,back,profile,blink,cheer){
  if(p.kind==='lab'){
    path(ctx,'M-8 -45 C-21 -47 -21 -61 -10 -61 Q-1 -61 1 -52 L-3 -44Z',p.hair);
    path(ctx,'M-17 -54 Q-16 -59 -11 -58.5',null,p.glint,1);
    path(ctx,'M-12.5 -51.6 Q-8.5 -53.5 -6.3 -55',null,'#db9fbe',2.1);
  }
  if(p.kind==='rn'||p.kind==='rx'){
    path(ctx,'M-9 -46 C-15 -46 -16 -38 -12.3 -34.6 Q-13.1 -31.2 -15.6 -30 C-9.8 -28.2 -4.7 -31.5 -4.9 -39Z',p.hair);
    if(p.kind==='rn')oval(ctx,-11.8,-35,1.4,1.5,'#e98896');
  }
  path(ctx,'M-13.4 -40 C-16.6 -51.4 -8.8 -57.9 .5 -57.2 C11.8 -57.6 16.2 -49.7 13.7 -40.6 L12.4 -34.7 Q8 -34.8 5.7 -32.2 L-8.9 -32.7 -12.6 -36.2Z',p.hair);
  if(back){
    path(ctx,'M-13.3 -42.4 Q-15.6 -49.4 -9.2 -54.6 C-.8 -61 13.8 -55 13.3 -45.7 Q9.6 -48 8.2 -47.3 Q2.9 -44.4 -2 -46 Q-8.6 -48 -13.3 -42.4Z',p.fringe,null);
    path(ctx,'M-11.6 -48.4 Q-8.5 -54.3 -1.3 -54.7 M3.2 -55 Q7.1 -54.8 9.1 -52.8',null,p.glint,1);
    path(ctx,'M-11.4 -41.4 L-9.8 -36.1 M-4.8 -41 Q-3.5 -35.3 -.7 -34.1 M8.1 -40.5 L9.6 -36',null,p.fringe,1);
    cap(ctx,p);return;
  }
  oval(ctx,-12.2,-39.5,2.6,3.2,p.skin);oval(ctx,12.4,-39.5,2.5,3.1,p.skin);
  path(ctx,'M-12 -43 Q-12.5 -50.7 -5.8 -52.1 Q4.2 -56 10.7 -48.5 Q13.3 -45.3 12 -39.4 Q10.8 -31.1 2.3 -30.3 Q-6.4 -29.4 -11 -35.8 Q-12.3 -38.6 -12 -43Z',p.skin);
  ctx.save();if(profile){ctx.translate(3,0);ctx.scale(.76,1);}
  oval(ctx,-6.9,-36.8,2.6,1.3,p.blush,-.11);oval(ctx,7.7,-37,2.3,1.17,p.blush,.1);
  eye(ctx,-5.1,-40.2,p,blink,cheer==='wink');eye(ctx,5.8,-40.4,p,blink,false);
  path(ctx,'M-7.5 -44.5 Q-5 -46.1 -3.7 -45.1 M3.5 -45.2 Q6.3 -46.6 7.8 -45.1',null,p.hair,.8);
  path(ctx,'M.7 -38 L1.4 -37.3 .5 -37',null,'#cc8e80',.65);
  if(cheer) {
    path(ctx,'M-2.2 -34.9 Q.9 -34 .1 -34.5 Q2.1 -34.6 3.6 -35.2 Q3.2 -31 -.2 -32.1 Q-1.9 -32.4 -2.2 -34.9Z','#a65b64');
    path(ctx,'M-.7 -32.9 Q1.2 -34 2.5 -33.3 Q1 -31.4 -.7 -32.9Z','#f49a9a',null);
  }else path(ctx,'M-1.6 -34.2 Q.5 -32.6 2.9 -34.5',null,'#9b5f68',.8);
  ctx.restore();
  if(p.kind==='scrub'){
    path(ctx,'M-9.1 -38.3 Q.6 -36.2 9.5 -39 L8.1 -34 Q.3 -28 -7.2 -34.3Z','#b5e6e3','#648e9f',.72);
    path(ctx,'M-9 -38.5 L-12.1 -41 M8.9 -38.4 L12.1 -41.3 M-4.6 -35.7 Q.1 -34.6 4.5 -36',null,'#83b6c4',.55);
  }
  const parted=p.kind==='md'||p.kind==='guest';
  path(ctx,parted?
    'M-13.6 -39.2 Q-16.3 -47.8 -10.5 -53 Q-3.1 -60.6 6.2 -55.1 Q16 -53.4 14.1 -43.8 L11.9 -39.4 Q12.2 -43.8 8.4 -46.2 L5.6 -48.5 6.1 -45.8 Q1.7 -47 -1.2 -50.4 Q-3.4 -45.7 -9.6 -44.8 L-8.8 -47.5 Q-11.7 -45.3 -12.1 -40.4Z':
    'M-13 -37.8 Q-16.6 -44 -13.6 -49.5 Q-10.4 -57.5 -3 -56.6 Q3.8 -60.2 9.1 -55.2 Q15 -53.1 14 -44.4 L12.1 -39.5 Q11.2 -45.6 7.3 -47.3 Q5.2 -44.4 1.6 -43.8 L2.6 -46.4 Q-1.1 -43.2 -5.6 -43.4 Q-3.5 -45.7 -3.4 -48 Q-5.5 -44.8 -11.1 -43.2 L-10.8 -40.3Z',
    p.fringe);
  path(ctx,'M-11.6 -48.1 Q-9.5 -52.4 -4.1 -53.8 M.3 -54.2 Q2.2 -55.1 4.7 -54.3 M8.4 -52.6 Q10.7 -51.3 11.2 -49.7',null,p.glint,.91);
  path(ctx,'M-10.3 -46.4 Q-7.2 -48.2 -6.4 -50.4 M-1.7 -47.3 Q1.8 -49.6 1.4 -51.4 M11.7 -45.9 Q11.7 -48.9 9.5 -50.6',null,p.hair,.51);
  if(p.kind==='rx'){
    path(ctx,'M-9.1 -53.5 Q-7.1 -59.6 -10 -60.3 Q-5.1 -61.2 -4.9 -56.2',p.fringe);
    path(ctx,'M7.4 -49.4 L9.5 -46.6 M8.6 -50.2 L10.2 -48.3',null,'#ffe3a5',.75);
  }else if(p.kind==='lab'){
    path(ctx,'M-12 -50 Q-6 -54.8 9.8 -50.2',null,'#5f6380',1.4);
    path(ctx,'M-7.3 -52 Q-5.2 -54.2 -1.5 -52.7 L-2.2 -49.6 Q-5.5 -48 -7.1 -50Z','#b8dbeb');
    path(ctx,'M-.4 -52.4 Q3 -54.2 5.4 -52.1 L4.2 -49.6 Q1.6 -48.6 -.6 -50Z','#c6e3ea');
  }
  cap(ctx,p);
}
function stethoscope(ctx){
  path(ctx,'M-4.5 -28 Q-8 -24.4 -5.2 -21.1 Q-2 -18.9 .4 -21.1 Q2.2 -23.3 1 -27.1 M-2 -20 Q1.4 -14.7 5 -18.1',null,'#51667a',.93);
  oval(ctx,5.4,-18.9,1.53,1.6,'#485770');oval(ctx,5.4,-19,1,1,'#cadce6');
}
export function drawActor(ctx,actor,t=0) {
  const p=palettes[actor.role]||palettes[roleAliases[actor.role]]||palettes.visitor;
  const phase=Number.isFinite(actor.phase)?actor.phase:0,still=actor.reducedMotion===true;
  const motion=still?0:t,walk=actor.walking&&!still;
  const beat=walk?Math.sin(motion*10+phase):0,breath=Math.sin(motion*2.18+phase);
  const side=actor.facing==='left'||actor.facing==='right',back=actor.facing==='up';
  const scale=Number.isFinite(actor.scale)?actor.scale:1;
  ctx.save();ctx.translate(actor.x,actor.y);ctx.scale(scale,scale);ctx.lineJoin='round';ctx.lineCap='round';
  oval(ctx,0,-.3,12.7,3.1,'rgba(68,53,85,.16)');oval(ctx,0,-.6,8.7,1.8,'rgba(68,53,85,.13)');
  if(actor.facing==='left')ctx.scale(-1,1);
  const sway=walk?Math.abs(beat)*1.25:breath*.27;
  ctx.translate(0,-sway);
  leg(ctx,p,-1,-beat*(side?.72:.36)+(side?.04:.12),back,side);
  leg(ctx,p,1,beat*(side?.72:.36)-(side?.04:.12),back,side);
  ctx.rotate(walk?beat*.035:breath*.009);
  const wave=actor.pose==='cheer'&&!back;
  const handProp=back?null:p.kind==='rx'?'bottle':p.kind==='rn'?'board':null;
  arm(ctx,p,-1,.27+beat*.47,back,null);
  coat(ctx,p,back,side);
  if(p.kind==='md'&&!back)stethoscope(ctx);
  if(p.kind==='rx'&&!back){
    path(ctx,'M-6.7 -28.1 L3.9 -10.5',null,'#8a715e',1.22);
    path(ctx,'M2.5 -15.4 L8.6 -16.4 10.4 -9.5 3.5 -8.3Z','#91bc94');cross(ctx,6.6,-12.4,1.9,'#fff3db');
  }
  ctx.save();ctx.translate(0,breath*.12);
  const blink=!still&&((motion*1.06+phase)%4.7+4.7)%4.7<.145;
  head(ctx,p,back,side,blink,wave&&p.kind==='rx'?'wink':wave);
  ctx.restore();
  arm(ctx,p,1,wave?(-2.08+Math.sin(motion*3.3+phase)*.15):(-.22-beat*.47),back,handProp);
  ctx.restore();
}
