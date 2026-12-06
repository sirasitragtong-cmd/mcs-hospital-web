let mode='device';
try{if(globalThis.sessionStorage?.getItem('mcs-profile-mode')==='guest')mode='guest';}catch{}

export const modeEvents=globalThis.window||new EventTarget();
export const getMode=()=>mode;

export function setMode(next){
  if(next!=='guest'&&next!=='device')throw new Error('ไม่พบโปรไฟล์');
  if(next===mode)return;
  mode=next;
  try{globalThis.sessionStorage?.setItem('mcs-profile-mode',next);}catch{}
  modeEvents.dispatchEvent(new Event('mcs-mode-change'));
}
