// Regular observations, stored beside symptom entries so backup, restore and clear include them
const V = [ // key, label, unit, min, max, step
  ['temp','Temperature','°C',30,45,0.1], ['sys','Systolic (top)','mmHg',50,260,1], ['dia','Diastolic (bottom)','mmHg',30,160,1],
  ['pulse','Pulse','bpm',25,250,1], ['spo2','Blood oxygen','%',50,100,1], ['resp','Respiration','breaths/min',4,80,1]];
const CARDS = [['Temperature','°C',['temp']],['Blood pressure','mmHg',['sys','dia']],['Pulse','bpm',['pulse']],['Blood oxygen','%',['spo2']],['Respiration','/min',['resp']]];
const readings = () => [...(AppState.data.vitals || [])].sort((a, b) => new Date(b.ts) - new Date(a.ts));
const val = (r, keys) => keys.map(k => r[k] == null ? '–' : Number(r[k])).join('/');
const summary = r => CARDS.filter(c => c[2].some(k => r[k] != null)).map(c => `${c[0]} ${val(r, c[2])} ${c[1]}`).join(', ');
const latest = () => CARDS.map(([label, unit, keys]) => {
  const r = readings().find(x => keys.some(k => x[k] != null));
  return `<div class="card"><div class="soft">${label}</div><div class="stat">${r ? val(r, keys) : '–'}</div><div class="soft">${r ? unit + ', ' + fmtDate(r.ts) : 'Not logged'}</div></div>`;
}).join('');

TABS.splice(1, 0, { id:'vitals', label:'Vitals', icon:'M3 12h4l3 8 4-16 3 8h4' });
document.querySelector('main').insertAdjacentHTML('beforeend', '<div id="view-vitals" class="view-panel hidden"></div>');

let vCharts = [];
window.render_vitals = function () {
  const el = document.getElementById('view-vitals'), list = readings();
  const now = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  el.innerHTML = `<div class="dash">
    <div class="wide"><h1 class="font-display font-semibold">Vitals</h1><div class="soft">Fill in only what you measured.</div></div>
    <div class="wide obs">${latest()}</div>
    <form id="vForm" class="card wide obs">${V.map(([k, l, u, min, max, step]) => `<label>${l} <small>${u}</small><input name="${k}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}"></label>`).join('')}
      <label class="full">When<input name="ts" type="datetime-local" value="${now}" max="${now}" required></label>
      <label class="full">Note<input name="note" maxlength="200"></label>
      <button class="cta full">Save reading</button><p id="vMsg" class="soft full" role="alert"></p></form>
    ${CARDS.map((c, i) => `<section class="card"><h2>${c[0]} (${c[1]})</h2><div style="height:150px"><canvas id="v${i}"></canvas></div></section>`).join('')}
    <section class="card wide"><h2>Readings</h2>${list.map(r => `<div class="row"><div style="flex:1"><b>${fmtDate(r.ts)}, ${fmtTime(r.ts)}</b><div class="soft">${summary(r)}${r.note ? '. ' + escapeHtml(r.note) : ''}</div></div><button data-del="${escapeHtml(r.id)}" class="soft">Delete</button></div>`).join('') || '<p class="soft">No readings yet.</p>'}
      ${list.length ? '<button id="vPdf" class="cta">Download vitals PDF</button>' : ''}</section>
    <p class="soft wide">This app records readings but doesn’t interpret them. If you feel very unwell, call 999. For urgent advice, call 111.</p></div>`;

  el.querySelector('#vForm').onsubmit = ev => {
    ev.preventDefault();
    const f = new FormData(ev.target), r = { id: 'v_' + Date.now(), ts: new Date(f.get('ts')).toISOString(), note: f.get('note').trim() };
    V.forEach(([k]) => { if (f.get(k) !== '') r[k] = Number(f.get(k)); });
    const msg = el.querySelector('#vMsg');
    if (!V.some(([k]) => k in r)) return msg.textContent = 'Enter at least one measurement.';
    if (('sys' in r) !== ('dia' in r)) return msg.textContent = 'Enter both blood pressure numbers.';
    (AppState.data.vitals ||= []).push(r); queueSave(); render_vitals();
  };
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    if (!confirm('Delete this reading?')) return;
    AppState.data.vitals = AppState.data.vitals.filter(r => r.id !== b.dataset.del); queueSave(); render_vitals();
  });
  el.querySelector('#vPdf')?.addEventListener('click', () => {
    const doc = new window.jspdf.jsPDF();
    doc.text('Vital signs', 14, 16);
    doc.autoTable({ startY: 22, head: [['Date and time', 'Temp °C', 'BP mmHg', 'Pulse bpm', 'SpO2 %', 'Resp /min', 'Note']],
      body: readings().map(r => [fmtDate(r.ts) + ' ' + fmtTime(r.ts), val(r, ['temp']), val(r, ['sys','dia']), val(r, ['pulse']), val(r, ['spo2']), val(r, ['resp']), r.note || '']) });
    doc.save('vitals.pdf');
  });

  vCharts.forEach(c => c.destroy());
  vCharts = CARDS.map(([, , keys], i) => {
    const d = list.filter(r => keys.some(k => r[k] != null)).slice(0, 30).reverse();
    return new Chart(el.querySelector('#v' + i), { type: 'line',
      data: { labels: d.map(r => new Date(r.ts).toLocaleDateString(undefined, { day:'numeric', month:'short' })),
        datasets: keys.map((k, n) => ({ data: d.map(r => r[k]), borderColor: n ? '#D9A441' : '#2F5D53', tension: .3 })) },
      options: { maintainAspectRatio: false, plugins: { legend: { display: false } } } });
  });
};

const today = render_today;
render_today = function () {
  today();
  const dash = document.querySelector('#view-today .dash');
  dash.insertAdjacentHTML('beforeend', `<section class="card wide"><h2>Latest vitals</h2><div class="obs">${latest()}</div><button class="cta" style="margin-top:10px">Log vitals</button></section>`);
  dash.lastElementChild.querySelector('button').onclick = () => setActiveTab('vitals');
};
if (AppState.ready) setActiveTab(AppState.activeTab);
