import {getMode,setMode} from './session.js';
import {icon} from './icons.js';
import {renderRxDesk,clearGuestRxDesk} from './rx-desk.js';
import {renderFormulary} from './formulary.js';

window.addEventListener('mcs-mode-change',clearGuestRxDesk);
const main=document.getElementById('main');
const titles={prescription:'ตรวจใบสั่งยา',warehouse:'คลังยา',map:'แผนที่โรงพยาบาล',welcome:'โรงพยาบาล MCS',entry:'โหมดการฝึก'};
const aliases={map:'map',welcome:'welcome',entry:'entry',settings:'entry',profile:'entry',warehouse:'warehouse',storage:'warehouse'};
let view,revision=0,previousRoute;

function locationState(){
  const [name,id]=location.hash.slice(1).split('/');
  const route=Object.hasOwn(aliases,name)?aliases[name]:'prescription';
  return {route,id:route==='warehouse'&&/^[a-z0-9-]{1,100}$/.test(id||'')?id:undefined};
}
function navigate(path){location.hash=path;}
async function render(){
  const turn=++revision;
  if(typeof view==='function')view();else view?.destroy?.();
  view=null;
  const {route,id}=locationState();
  const fromDesk=previousRoute==='prescription';
  previousRoute=route;
  document.body.dataset.screen=route;
  document.title=titles[route]+' · MCS';
  for(const link of document.querySelectorAll('[data-route]')){
    if(link.dataset.route===route)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
  }
  main.replaceChildren();
  if(route==='prescription'){
    view=renderRxDesk(main,{openFormulary:medicineId=>navigate('warehouse'+(medicineId?'/'+encodeURIComponent(medicineId):''))});
  }else if(route==='warehouse'){
    view=renderFormulary(main,{medicineId:id,back:id||fromDesk?()=>navigate('practice'):undefined});
  }else{
    const module=await (route==='map'?import('./game.js'):import('./hospital.js'));
    if(turn!==revision)return;
    if(route==='map')view=module.renderGame(main,{navigate});
    else if(route==='entry')view=module.entry(main,getMode());
    else view=module.welcome(main);
  }
}
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon,19));
document.querySelector('.skip').addEventListener('click',event=>{event.preventDefault();main.focus();});
main.addEventListener('click',event=>{
  const option=event.target.closest('[data-enter]');
  if(option){setMode(option.dataset.enter);navigate('practice');}
});
window.addEventListener('hashchange',()=>{window.scrollTo(0,0);main.focus({preventScroll:true});render();});
render();
