import {icon} from './icons.js';
import {mountTitleScene} from './title-scene.js';

const logo='<span class="lettermark" role="img" aria-label="MCS · Micro Care Simulation"><span class="lettermark-type" aria-hidden="true"><b>M</b><b>C</b><b>S</b><i>+</i></span><span class="lettermark-ribbon" aria-hidden="true">MICRO CARE SIMULATION</span></span>';

export function welcome(root){
  root.innerHTML=`<section class="game-title"><canvas class="title-scenery" aria-hidden="true"></canvas>
    <header class="title-identity"><h1>${logo}</h1><p>ห้องจ่ายยา โรงพยาบาล MCS</p></header>
    <div class="title-commands"><a class="game-start" href="#practice">เข้าตรวจใบสั่งยา <span aria-hidden="true">➜</span></a></div>
    <a class="title-help" href="#entry" aria-label="เลือกโหมดการฝึก">${icon('user',20)}</a></section>`;
  return mountTitleScene(root.querySelector('canvas'));
}
export function entry(root,mode){
  root.innerHTML=`<section class="game-title game-entry"><canvas class="title-scenery" aria-hidden="true"></canvas>
    <div class="game-entry-panel"><div class="entry-symbol" aria-hidden="true">${icon('bag',26)}</div><h1>เข้าโต๊ะเภสัชกร</h1>
      <button type="button" class="game-start" data-enter="device">ฝึกและเก็บงานบนเครื่อง</button>
      <button type="button" class="demo-secondary" data-enter="guest">ฝึกแบบผู้เยี่ยมชม</button>
      <p>ขณะนี้ใช้${mode==='guest'?'โหมดผู้เยี่ยมชม':'โปรไฟล์บนเครื่อง'}<br>งานของผู้เยี่ยมชมจะเริ่มใหม่เมื่อโหลดหน้าเว็บอีกครั้ง</p></div>
    <a class="title-back" href="#welcome">‹ กลับหน้าแรก</a></section>`;
  return mountTitleScene(root.querySelector('canvas'),{variant:'entry'});
}
