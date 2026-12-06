import { FORM_LABELS, MEDICINES, medicineById, findMedicines } from './formulary-data.js';

const escape = value => String(value).replace(/[&<>"']/g, symbol => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[symbol]);

function pack(type) {
  return `<span class="fm-pack fm-pack-${type}" aria-hidden="true"><i></i><b></b><em></em></span>`;
}

function detail(medicine) {
  const source = new URL(medicine.source).hostname.endsWith('moph.go.th') ? 'ฐานข้อมูลยา อย. ไทย' : 'ฉลากยาบน DailyMed';
  const other = MEDICINES.filter(m => m.name === medicine.name && m.id !== medicine.id);
  return `<div class="fm-dossier-body">
    <div class="fm-sample" data-kind="${medicine.category}" aria-hidden="true"><div class="fm-pedestal"></div>${pack(medicine.category)}</div>
    <div class="fm-specimen">
      <h3 tabindex="-1" data-fm-name lang="en">${escape(medicine.name)}</h3>
      <p>${escape(medicine.thai)}</p>
    </div>
    <dl class="fm-facts">
      <div><dt>${medicine.category === 'liquid' || medicine.category === 'injection' ? 'ความเข้มข้น' : medicine.category === 'patch' ? 'อัตราปลดปล่อยยา' : 'ความแรง'}</dt><dd>${escape(medicine.strength)}${medicine.id === 'amoxicillin-250-suspension' ? ' หลังผสมน้ำ' : ''}</dd></div>
      <div><dt>รูปแบบยา</dt><dd>${escape(medicine.form)}</dd></div>
    </dl>
    ${other.length ? `<div class="fm-alternative"><strong>รูปแบบอื่นในคลัง</strong>${other.map(m => `<button type="button" data-fm-related="${m.id}">${escape(m.form)} · ${escape(m.strength)} <span aria-hidden="true">↗</span></button>`).join('')}</div>` : ''}
    <a class="fm-source" href="${escape(medicine.source)}" target="_blank" rel="noopener noreferrer">${source} <span aria-hidden="true">↗</span></a>
  </div>`;
}

function row(medicine, selected) {
  return `<li><button type="button" class="fm-drug" data-fm-id="${medicine.id}" data-kind="${medicine.category}" aria-pressed="${selected === medicine.id}">
    <span class="fm-drug-icon" aria-hidden="true">${pack(medicine.category)}</span>
    <span class="fm-drug-name"><strong lang="en">${escape(medicine.name)}</strong><small>${escape(medicine.thai)} · ${FORM_LABELS[medicine.category]}</small></span>
    <span class="fm-drug-strength">${escape(medicine.strength)}</span><span class="fm-chevron" aria-hidden="true">›</span>
  </button></li>`;
}

export function renderFormulary(root, {back, medicineId} = {}) {
  let selected = medicineById(medicineId)?.id || MEDICINES[0].id;
  let category = '';
  root.innerHTML = `<section class="fm-catalogue" aria-label="คลังยาของโรงพยาบาล MCS">
    <header class="fm-banner">
      <div class="fm-banner-copy">${back ? '<button type="button" class="fm-return" data-fm-back><span aria-hidden="true">←</span> กลับไปใบสั่งยา</button>' : ''}
        <h1>คลังยา</h1><p>บัญชียาทั้งหมดของโรงพยาบาลจำลอง MCS</p>
      </div>
      <div class="fm-cabinet" aria-hidden="true"><div class="fm-cabinet-contents">${pack('liquid')}${pack('tablet')}${pack('capsule')}${pack('liquid')}${pack('patch')}</div><div class="fm-wood"></div></div>
    </header>
    <div class="fm-workspace">
      <section class="fm-register" aria-label="ค้นหาบัญชียา">
        <label class="fm-search"><span class="fm-glass" aria-hidden="true"></span>
          <span class="visually-hidden">ค้นหาชื่อยา หรือความแรง</span><input type="search" autocomplete="off" placeholder="ค้นหาชื่อไทย อังกฤษ หรือความแรง" data-fm-search></label>
        <div class="fm-index-bar"><p data-fm-count role="status"></p><label>รูปแบบ <select data-fm-filter aria-label="กรองตามรูปแบบยา"><option value="">ทั้งหมด</option>${Object.entries(FORM_LABELS).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label></div>
        <ul class="fm-list" aria-label="รายการยา"></ul><div class="fm-empty" hidden><strong>ไม่พบรายการยา</strong><p>ลองค้นด้วยชื่อสามัญ หรือเปลี่ยนรูปแบบยา</p><button type="button" data-fm-clear>แสดงยาทั้งหมด</button></div>
      </section>
      <section class="fm-dossier" aria-label="รายละเอียดรายการยา">
        <header class="fm-dossier-head"><span class="fm-tab" aria-hidden="true"></span><h2>รายละเอียดรายการยา</h2></header>
        <button type="button" class="fm-list-back" data-fm-list><span aria-hidden="true">←</span> กลับไปบัญชียา</button>
        <div data-fm-detail></div>
      </section>
    </div>
  </section>`;
  const q = selector => root.querySelector(selector);
  const view = q('.fm-catalogue'), search = q('[data-fm-search]'), list = q('.fm-list'), dossier = q('[data-fm-detail]');
  view.classList.toggle('fm-reading', Boolean(medicineById(medicineId)));
  const small = () => matchMedia('(max-width: 740px)').matches;
  const controller = new AbortController();
  const listen = {signal: controller.signal};

  function refresh() {
    const found = findMedicines(search.value, category);
    if (!found.some(m => m.id === selected)) selected = found[0]?.id;
    q('[data-fm-count]').textContent = found.length === MEDICINES.length ? `ยาทั้งหมด ${found.length} รายการ` : `พบ ${found.length} จาก ${MEDICINES.length} รายการ`;
    list.innerHTML = found.map(m => row(m,selected)).join('');
    q('.fm-empty').hidden = Boolean(found.length);
    q('.fm-dossier').hidden = !selected;
    dossier.innerHTML = selected ? detail(medicineById(selected)) : '';
  }
  function openItem(id, related = false) {
    if (!medicineById(id)) return;
    if (related && !findMedicines(search.value, category).some(m => m.id === id)) {
      search.value = ''; category = ''; q('[data-fm-filter]').value = '';
    }
    selected = id;
    const previousScroll = list.scrollTop;
    refresh();
    list.scrollTop = previousScroll;
    view.classList.add('fm-reading');
    if (small() || related) q('[data-fm-name]').focus();
    else q(`[data-fm-id="${selected}"]`)?.focus({preventScroll:true});
  }
  search.addEventListener('input', refresh, listen);
  q('[data-fm-filter]').addEventListener('change', e => {category = e.target.value;refresh();}, listen);
  view.addEventListener('click', e => {
    const button = e.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-fm-back')) {back?.();return;}
    if (button.hasAttribute('data-fm-clear')) {
      search.value = ''; category = ''; q('[data-fm-filter]').value = ''; refresh(); search.focus(); return;
    }
    if (button.hasAttribute('data-fm-list')) {
      view.classList.remove('fm-reading');
      const target = q(`[data-fm-id="${selected}"]`) || search;
      target.focus();return;
    }
    if (button.dataset.fmId) openItem(button.dataset.fmId);
    if (button.dataset.fmRelated) openItem(button.dataset.fmRelated, true);
  }, listen);
  refresh();
  if (medicineId && !small()) {
    const active = list.querySelector('[aria-pressed=true]');
    if (active) list.scrollTop += active.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - active.clientHeight) / 2;
  }
  return () => controller.abort();
}
