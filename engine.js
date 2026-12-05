import {advanceShift} from './shift.js';
// All products and worksheets are fictional practice material. Quantities are cartons.
export const CATALOG = [
  { id: 'A', name: 'กล่องฝึก A', strength: 'SIM-A1', form: 'กล่องฝึกสีฟ้า' },
  { id: 'B', name: 'กล่องฝึก B', strength: 'SIM-B1', form: 'กล่องฝึกสีม่วง' },
];

export const OPTIONS = {
  strength: CATALOG.map(x => x.strength),
  units: ['1 ชิ้น', '2 ชิ้น'],
  sig: ['ติดป้ายฟ้า', 'ติดป้ายม่วง', 'ติดป้ายเขียว'],
};

export const LIMITS = { perRequest: 4, perDay: 8, stockCap: 6, delayMs: 3000, cooldownMs: 5000 };
const row = (item, units, sig, qty) => ({ item, strength: CATALOG.find(x => x.id === item).strength, units, sig, qty });

export const CASES = [
  { id: 'label', title: 'ตรวจป้ายก่อนส่งมอบ', patient: 'ผู้รับบริการจำลอง ก', order: [row('A', '1 ชิ้น', 'ติดป้ายฟ้า', 1)] },
  { id: 'quantity', title: 'ตรวจจำนวนและเบิกกล่อง', patient: 'ผู้รับบริการจำลอง ข', order: [row('B', '2 ชิ้น', 'ติดป้ายม่วง', 2)] },
  { id: 'mixed', title: 'จัดกล่องสองรายการ', patient: 'ผู้รับบริการจำลอง ค', order: [row('A', '2 ชิ้น', 'ติดป้ายเขียว', 1), row('B', '1 ชิ้น', 'ติดป้ายฟ้า', 1)] },
];

const fields = ['item', 'strength', 'units', 'sig', 'qty'];
const fieldNames = { item: 'ชนิดกล่อง', strength: 'ความแรงจำลอง', units: 'หน่วยต่อครั้ง', sig: 'คำสั่งบนป้าย', qty: 'จำนวน' };
const products = new Map(CATALOG.map(x => [x.id, x]));
const worksheets = new Map(CASES.map(x => [x.id, x]));
const key = 'mcs-hospital-workspace-v1';
const clone = data => JSON.parse(JSON.stringify(data));
const fail = message => { throw new Error(message); };
const dayAt = time => new Date(time + 7 * 3600000).toISOString().slice(0, 10);
const integer = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const rooms = new Set(['Information','Registration','Pharmacy','Emergency','Treatment','OPD','Storage','Dental','Ward','Meeting','Lab','Entrance','Lounge','Core1','Core2']);
const groups = { labels: 'label', inventory: 'quantity', combined: 'mixed' };
const missions = {
  information:{ target:1, xp:80, rp:20 }, pharmacy:{ target:1, xp:100, rp:25 },
  storage:{ target:1, xp:100, rp:25 }, restock:{ target:1, xp:150, rp:40 }, dispense:{ target:3, xp:200, rp:50 },
};
const awards = { first_visit:['visits',1], first_case:['dispenses',1], case_10:['dispenses',10], resupply:['receipts',1], daily_hero:['completedDays',1] };

function campusAt(date) {
  return { date, visits:{}, visitsToday:{}, missions:{}, counts:{}, carry:{}, badges:{},
    stats:{visits:0,dispenses:0,receipts:0,completedDays:0}, dayComplete:false, xp:0, rp:0 };
}

function updateBadges(c) {
  for (const [id,[stat,target]] of Object.entries(awards)) {
    if (c.stats[stat] >= target) c.badges[id] = true;
  }
}

function finishDay(c) {
  if (!c.dayComplete && Object.entries(missions).every(([id,m])=>c.missions[id] && (c.counts[id] || 0)>=m.target)) {
    c.dayComplete = true;
    c.stats.completedDays++;
  }
  updateBadges(c);
}

function campusEvent(s, id) {
  const c = s.campus;
  c.counts[id] = Math.min(missions[id].target,(c.counts[id]||0)+1);
  if (id === 'dispense') c.stats.dispenses++;
  if (id === 'restock') c.stats.receipts++;
  finishDay(c);
}

function campusAction(s, op, p) {
  const c=s.campus;
  if(op==='visit') {
    if(!rooms.has(p.id)) fail('ไม่พบห้องที่ต้องการเข้าชม');
    if(c.visitsToday[p.id]) return false;
    c.visits[p.id]=true;
    c.visitsToday[p.id]=true;
    c.stats.visits++;
    const id={Information:'information',Pharmacy:'pharmacy',Storage:'storage'}[p.id];
    if (id) campusEvent(s,id);
    else updateBadges(c);
    return;
  }
  const ids=p.id==='all'?Object.keys(missions):[p.id];
  if(ids.some(id=>!Object.hasOwn(missions,id))) fail('ไม่พบภารกิจ');
  let changed=false;
  for(const id of ids) {
    if(op==='registerMission') {
      if(!c.missions[id]) { c.missions[id]='registered';changed=true; }
    } else {
      const m=missions[id];
      const count=c.missions[id]==='registered' && (c.counts[id]||0)>=m.target ? 1 : 0;
      const total=count+(c.carry[id]||0);
      if(!total) continue;
      c.xp+=total*m.xp; c.rp+=total*m.rp;
      if(count) c.missions[id]='claimed';
      delete c.carry[id];
      changed=true;
    }
  }
  if(op==='claimMission' && !changed) fail('ยังไม่มีรางวัลที่รับได้');
  finishDay(c);
  return changed;
}

export function campusProgress(s) {
  const c=s.campus||campusAt(s.daily.date);
  return {
    date:c.date, xp:c.xp, rp:c.rp, stats:{...c.stats},
    missions:Object.entries(missions).map(([id,m])=>({
      id,...m,count:c.counts[id]||0,accepted:Boolean(c.missions[id]),claimed:c.missions[id]==='claimed',carried:c.carry[id]||0,
      claimable:(c.carry[id]||0)>0 || (c.missions[id]==='registered'&&(c.counts[id]||0)>=m.target),
    })),
    badges:Object.entries(awards).map(([id,[stat,target]])=>({id,count:Math.min(target,c.stats[stat]),target,unlocked:Boolean(c.badges[id])})),
  };
}

function autoCase(s, random) {
  const all=CASES.filter(c=>s.group==='all'||groups[s.group]===c.id);
  if(s.learningMode==='cycle') return all[s.serial%all.length].id;
  if(s.learningMode==='random') return all[Math.floor(random()*all.length)].id;
  // Prefer untried worksheets, then sample in proportion to observed mismatch rates.
  const unseen=all.filter(c=>!s.learning[c.id]?.attempts);
  if(unseen.length) return unseen[Math.floor(random()*unseen.length)].id;
  const weighted=all.map(c=>{
    const record=s.learning[c.id];
    const misses=Object.values(record.errors).reduce((a,b)=>a+b,0);
    const channelCount=Math.max(1,fields.length*c.order.length);
    return {id:c.id,weight:1+3*misses/(record.attempts*channelCount)};
  });
  let mark=random()*weighted.reduce((v,x)=>v+x.weight,0);
  for (const p of weighted) {mark-=p.weight;if(mark<0) return p.id;}
  return weighted.at(-1).id;
}

function fresh(time) {
  return {
    version: 1, serial: CASES.length,
    queue: CASES.map((c, i) => ({ id: 'Q' + (i + 1), caseId: c.id, number: i + 1 })),
    active: null, stock: { A: 1, B: 0 }, history: [], requests: [], ledger: [],
    daily: { date: dayAt(time), completed: 0, received: 0 }, nextAllowed: 0,
    campus:campusAt(dayAt(time)),group:'all',learningMode:'cycle',learning:{},
  };
}

function insufficient(s, rows) {
  const demand = { A: 0, B: 0 };
  for (const x of rows) demand[x.item] += x.qty;
  const missing = CATALOG.filter(x => demand[x.id] > s.stock[x.id]);
  if (missing.length) {
    fail('ของในคลังไม่พอ ' + missing.map(x => x.name + ' ขาด ' + (demand[x.id] - s.stock[x.id]) + ' กล่อง').join(' และ ') + ' กรุณาพักใบงานแล้วไปเบิกของ');
  }
}

function sanitizeRows(rows) {
  if (!Array.isArray(rows) || rows.length > 8) fail('ใบงานรับได้สูงสุด 8 รายการ');
  return rows.map(x => {
    if (!x || !products.has(x.item) || !OPTIONS.strength.includes(x.strength) ||
        !OPTIONS.units.includes(x.units) || !OPTIONS.sig.includes(x.sig) || !integer(x.qty, 1, 999)) {
      fail('กรอกทุกช่องให้ครบ และใช้จำนวนเต็ม 1–999');
    }
    return Object.fromEntries(fields.map(f => [f, x[f]]));
  });
}

function display(field, value) {
  if (value == null) return '—';
  return field === 'item' ? products.get(value).name : String(value);
}

function grade(expected, actual) {
  // Match each submitted row at most once, regardless of worksheet order.
  const memo = new Map();
  function match(i, mask) {
    if (i === expected.length) return { points: 0, chosen: [] };
    const k = i + ':' + mask;
    if (memo.has(k)) return memo.get(k);
    const skipped = match(i + 1, mask);
    let best = { points: skipped.points, chosen: [-1, ...skipped.chosen] };
    for (let j = 0; j < actual.length; j++) {
      if (mask & (1 << j)) continue;
      const points = fields.filter(f => expected[i][f] === actual[j][f]).length;
      const tail = match(i + 1, mask | (1 << j));
      if (points + tail.points > best.points || (best.chosen[0] < 0 && points + tail.points === best.points)) {
        best = { points: points + tail.points, chosen: [j, ...tail.chosen] };
      }
    }
    memo.set(k, best);
    return best;
  }
  const best = match(0, 0);
  const score = Math.round(100 * best.points / (fields.length * Math.max(1, expected.length, actual.length)));
  const details = [];
  for (let i = 0; i < expected.length; i++) {
    const selected = actual[best.chosen[i]];
    for (const f of fields) {
      const match = expected[i][f] === selected?.[f];
      details.push({
        line: i + 1, field: f, fieldName: fieldNames[f], expected: display(f, expected[i][f]),
        actual: display(f, selected?.[f]), match,
        reason: match ? 'ตรงกับใบงานต้นฉบับ' : 'ต้นฉบับระบุ' + fieldNames[f] + 'เป็น ' + display(f, expected[i][f]),
      });
    }
  }
  actual.forEach((x, j) => {
    if (!best.chosen.includes(j)) details.push({ line: j + 1, field: 'extra', fieldName: 'รายการเกิน', expected: '—',
      actual: display('item', x.item), match: false, reason: 'ต้นฉบับไม่มีรายการนี้' });
  });
  return { score, passed: score >= 80, details };
}

function tick(s, time) {
  let changed = false;
  const today = dayAt(time);
  if(!s.campus) {s.campus=campusAt(s.daily.date);changed=true;}
  if(!s.group || !(s.group==='all'||Object.hasOwn(groups,s.group))) {s.group='all';changed=true;}
  if(!['cycle','adaptive','random'].includes(s.learningMode)) {s.learningMode='cycle';changed=true;}
  if(!s.learning) {s.learning={};changed=true;}
  const c=s.campus;
  if(c.date!==today) {
    for(const [id,m] of Object.entries(missions)) if(c.missions[id]==='registered' && (c.counts[id]||0)>=m.target) c.carry[id]=(c.carry[id]||0)+1;
    c.date=today;c.counts={};c.missions={};c.visitsToday={};c.dayComplete=false;
    changed=true;
  }
  if (s.daily.date !== today) {
    s.daily = { date: today, completed: 0, received: 0 };
    changed = true;
  }
  const r = s.requests[0];
  if (r?.status !== 'pending' || time < r.readyAt) return changed;
  let budget = Math.min(LIMITS.perRequest, Math.max(0, LIMITS.perDay - s.daily.received));
  let accepted = 0;
  let requested = 0;
  for (const l of r.lines) {
    l.approved = Math.min(l.requested, budget, Math.max(0, LIMITS.stockCap - s.stock[l.item]));
    budget -= l.approved;
    accepted += l.approved;
    requested += l.requested;
  }
  r.status = accepted === 0 ? 'rejected' : accepted === requested ? 'approved' : 'partial';
  r.decision = r.status;
  return true;
}

function ledger(s, time, item, delta, ref, lot = '', expiry = '') {
  s.stock[item] += delta;
  s.ledger.unshift({ at: time, item, delta, balance: s.stock[item], ref, lot, expiry });
  s.ledger = s.ledger.slice(0, 100);
}

function stockTask(s) {
  if (s.active && !s.active.paused) fail('พักใบงานปัจจุบันก่อนทำรายการคลัง');
}

function warehouse(s, op, p, time, makeId) {
  const r = s.requests.find(x => x.id === p.id);
  if (op === 'receive' && r?.status === 'received') return;
  stockTask(s);
  if (op === 'request') {
    if (s.requests.some(x => !['received', 'rejected'].includes(x.status))) fail('มีใบเบิกที่ต้องดำเนินการให้เสร็จก่อน');
    if (time < s.nextAllowed) fail('รอ ' + Math.ceil((s.nextAllowed - time) / 1000) + ' วินาทีก่อนส่งใบเบิกใหม่');
    if (!p.lines || typeof p.lines !== 'object' || Array.isArray(p.lines) ||
        Object.entries(p.lines).some(([item, qty]) => !products.has(item) || !integer(qty, 0, 999))) {
      fail('ระบุจำนวนเต็ม 0–999 ของกล่องฝึกในแค็ตตาล็อก');
    }
    const id = makeId('R');
    const expiry = dayAt(time + 90 * 86400000);
    const lines = CATALOG.filter(x => p.lines[x.id] > 0).map(x => ({
      item: x.id, requested: p.lines[x.id], approved: 0, label: x.name, strength: x.strength,
      expiry, lot: id + '-' + x.id, delivered: null,
    }));
    if (!lines.length) fail('เลือกกล่องที่ต้องการเบิกอย่างน้อยหนึ่งรายการ');
    s.requests.unshift({ id, status: 'pending', at: time, readyAt: time + LIMITS.delayMs, lines });
    s.requests = s.requests.slice(0, 40);
    s.nextAllowed = time + LIMITS.cooldownMs;
    return;
  }
  if (!r) fail('ไม่พบใบเบิกนี้');
  if (op === 'inspect') {
    if (r.status === 'inspection') return;
    if (!['approved', 'partial'].includes(r.status)) fail('ยังเปิดตรวจรับใบเบิกนี้ไม่ได้');
    r.status = 'inspection';
    let first = true;
    for (const l of r.lines.filter(x => x.approved)) {
      l.delivered = { label: l.label, strength: l.strength, qty: l.approved + (first ? 1 : 0), expiry: l.expiry };
      first = false;
    }
    return;
  }
  if (r.status !== 'inspection') fail('เปิดตรวจรับของก่อนทำรายการ');
  const approved = r.lines.filter(l => l.approved > 0);
  if (op === 'correct') {
    for (const l of approved) l.delivered = { label: l.label, strength: l.strength, qty: l.approved, expiry: l.expiry };
    return;
  }
  if (op !== 'receive') fail('ไม่พบคำสั่งคลัง');
  const keys = ['label', 'strength', 'qty', 'expiry'];
  if (approved.some(l => l.delivered.label !== l.label || l.delivered.strength !== l.strength ||
      l.delivered.qty !== l.approved || l.delivered.expiry !== l.expiry)) {
    fail('กล่องที่ส่งมาไม่ตรงกับใบเบิก กรุณาขอให้เจ้าหน้าที่แก้ของก่อน');
  }
  if (!p.lines || Object.keys(p.lines).length !== approved.length || approved.some(l =>
    !p.lines[l.item] || keys.some(k => p.lines[l.item][k] !== l.delivered[k]))) {
    fail('ผลตรวจรับไม่ตรง กรุณาตรวจชื่อ ความแรง จำนวน และวันหมดอายุทุกแถว');
  }
  for (const l of approved) {
    ledger(s, time, l.item, l.approved, r.id, l.lot, l.expiry);
    s.daily.received += l.approved;
  }
  r.status = 'received';
  r.receivedAt = time;
  campusEvent(s,'restock');
}

function apply(s, op, p, time, makeId, random) {
  if(op==='hospitalShift')return advanceShift(s,p,time);
  if(['visit','registerMission','claimMission'].includes(op)) return campusAction(s,op,p);
  if(op==='setGroup') {
    if(p.group!=='all'&&!Object.hasOwn(groups,p.group)) fail('ไม่พบกลุ่มใบงาน');
    s.group=p.group;return;
  }
  if(op==='setLearningMode') {
    if(!['cycle','adaptive','random'].includes(p.mode)) fail('ไม่พบรูปแบบการเลือกใบงาน');
    s.learningMode=p.mode;return;
  }
  if (['request', 'inspect', 'correct', 'receive'].includes(op)) return warehouse(s, op, p, time, makeId);
  if (op === 'enqueue') {
    const caseId = p.caseId ?? autoCase(s,random);
    if (!worksheets.has(caseId)) fail('ไม่พบแบบฝึกนี้');
    if (s.queue.length >= 30) fail('คิวเต็ม กรุณาทำใบงานในคิวก่อน');
    s.serial++;
    s.queue.push({ id: 'Q' + s.serial, caseId, number: s.serial });
    return;
  }
  if (op === 'start') {
    if (s.active) fail('มีใบงานที่เปิดอยู่ กรุณาทำให้เสร็จก่อนรับคิวใหม่');
    const i = s.queue.findIndex(q => q.id === p.id);
    if (i < 0) fail('ไม่พบคิวที่เลือก');
    const [entry] = s.queue.splice(i, 1);
    const draft = clone(worksheets.get(entry.caseId).order);
    draft[0].sig = draft[0].sig === OPTIONS.sig[0] ? OPTIONS.sig[1] : OPTIONS.sig[0];
    s.active = { ...entry, draft, checked: false, feedback: '', review: false, paused: false, startedAt: time };
    return;
  }
  if (op === 'confirm' && p.id && s.history.some(r => r.id === p.id)) return;
  const a = s.active;
  if (!a || (p.id && p.id !== a.id)) fail('ไม่พบใบงานปัจจุบัน');
  if (op === 'resume') { a.paused = false; return; }
  if (op === 'pause') { a.paused = true; a.review = false; return; }
  if (a.paused) fail('กลับเข้าทำใบงานก่อนดำเนินการต่อ');
  const c = worksheets.get(a.caseId);
  switch (op) {
    case 'draft':
      if (a.review) fail('กดกลับไปแก้ไขก่อนเปลี่ยนใบงาน');
      a.draft = sanitizeRows(p.rows);
      break;
    case 'precheck':
      if (a.review || a.checked) fail('ตรวจเบื้องต้นได้ครั้งเดียวต่อใบงาน');
      a.checked = true;
      a.feedback = grade(c.order, a.draft).score === 100 ? 'รายการสอดคล้องกับต้นฉบับ' : 'ควรทบทวนรายการอีกครั้ง';
      break;
    case 'review':
      insufficient(s, a.draft);
      a.review = true;
      break;
    case 'edit':
      a.review = false;
      break;
    case 'confirm': {
      if (p.id !== a.id || !a.review) fail('ตรวจทานใบงานก่อนกดยืนยันส่ง');
      insufficient(s, a.draft);
      const result = { id: a.id, caseId: c.id, title: c.title, number: a.number, at: time, ...grade(c.order, a.draft) };
      for (const l of a.draft) ledger(s, time, l.item, -l.qty, a.id);
      s.history.unshift(result);
      s.history = s.history.slice(0, 10);
      s.daily.completed++;
      campusEvent(s,'dispense');
      const pattern=s.learning[c.id]||{attempts:0,passes:0,errors:{}};
      pattern.attempts++;
      pattern.passes+=Number(result.passed);
      for(const d of result.details) if(!d.match) pattern.errors[d.field]=(pattern.errors[d.field]||0)+1;
      s.learning[c.id]=pattern;
      s.active = null;
      break;
    }
    default: fail('ไม่พบคำสั่งนี้');
  }
}

export function createEngine({ storage, now = Date.now, random = Math.random, makeId = prefix =>
  prefix + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2)) } = {}) {
  let fallback = null;
  let volatile = !storage;
  function read() {
    if (!volatile) {
      try {
        const raw = storage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.version === 1 && parsed.daily && parsed.stock && Array.isArray(parsed.queue) &&
              Array.isArray(parsed.requests) && Array.isArray(parsed.ledger) && Array.isArray(parsed.history)) return parsed;
        }
      } catch { volatile = true; }
    }
    return fallback ? clone(fallback) : fresh(now());
  }
  function write(s) {
    fallback = clone(s);
    if (!volatile) {
      try { storage.setItem(key, JSON.stringify(s)); } catch { volatile = true; }
    }
  }
  return {
    getState() {
      const s = read();
      if (tick(s, now())) write(s);
      return s;
    },
    act(op, payload = {}) {
      const s = read();
      const time = now();
      const changed=tick(s,time);
      const action=apply(s, op, payload, time, makeId,random);
      if(changed || action!==false) write(s);
      return s;
    },
    restoreState(snapshot) {
      if(!snapshot || snapshot.version!==1 || !snapshot.daily || !snapshot.stock || !Array.isArray(snapshot.queue) ||
          !Array.isArray(snapshot.history)||!Array.isArray(snapshot.requests)||!Array.isArray(snapshot.ledger)) fail('รูปแบบข้อมูลสำรองไม่ถูกต้อง');
      const s=clone(snapshot);
      tick(s,now());
      write(s);return clone(s);
    },
  };
}

let storage;
try { storage = globalThis.localStorage; } catch { /* Storage can be disabled by the browser. */ }
const device=createEngine({storage});
let guest=createEngine(), mode='device';
try {if(globalThis.sessionStorage?.getItem('mcs-profile-mode')==='guest') mode='guest';}catch{}
const selected=()=>mode==='guest'?guest:device;
export const getState=()=>selected().getState();
export const act=(op,p)=>selected().act(op,p);
export const restoreState=snapshot=>selected().restoreState(snapshot);
export const getMode=()=>mode;
export function setMode(next) {
  if(!['device','guest'].includes(next)) fail('ไม่พบโปรไฟล์');
  if(next!==mode) {
    guest=createEngine();
    mode=next;
    try{globalThis.sessionStorage?.setItem('mcs-profile-mode',next);}catch{}
    if(typeof window!=='undefined')window.dispatchEvent(new Event('mcs-mode-change'));
  }
  return getState();
}
