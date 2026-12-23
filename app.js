TABS.splice(0, 1, { id:'today', label:'Today', icon:'M3 11l9-8 9 8v10h-6v-6H9v6H3z' });
document.querySelector('main').insertAdjacentHTML('afterbegin', '<div id="view-today" class="view-panel hidden"></div>');
document.body.insertAdjacentHTML('beforeend', '<dialog id="sheet" aria-label="Log a symptom"><button id="close">Close</button></dialog><div id="toast" role="status" hidden></div>');
const sheet = document.getElementById('sheet');
sheet.append(document.getElementById('view-log'));
document.getElementById('view-log').classList.remove('hidden');
document.getElementById('close').onclick = () => sheet.close();
document.getElementById('saveIndicator').insertAdjacentHTML('afterend', '<button id="gear" data-tab="settings" aria-label="Settings">⚙︎ Settings</button>');

function openLog() { render_log(); if (!sheet.open) sheet.showModal(); }
const showTab = setActiveTab;
setActiveTab = id => id === 'log' ? openLog() : showTab(id);

renderNav = function () {
  const on = id => AppState.activeTab === id;
  const btn = t => `<button data-tab="${t.id}" aria-current="${on(t.id)}" class="flex flex-col items-center justify-center gap-1" style="color:${on(t.id) ? 'var(--pine)' : 'var(--ink-soft)'}">${iconSvg(t.icon, 'mx-auto')}<span class="text-[11px] font-medium">${t.label}</span></button>`;
  const main = TABS.filter(t => t.id !== 'settings');
  const m = main.map(btn);
  m.splice(2, 0, '<button class="fab" data-tab="log" aria-label="Log a symptom">+</button>');
  document.getElementById('mobileTabs').innerHTML = m.join('');
  document.getElementById('desktopTabs').innerHTML = main.map(t => `<button data-tab="${t.id}" class="text-sm font-medium px-4 py-2 rounded-full" style="${on(t.id) ? 'background:var(--pine-soft)' : ''}">${t.label}</button>`).join('') + '<button class="cta text-sm" data-tab="log">+ Log</button>';
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => setActiveTab(b.dataset.tab));
};

// A streak stays alive until a whole day is missed
currentStreak = function () {
  const days = new Set(AppState.data.entries.map(e => new Date(e.ts).toDateString()));
  const d = new Date();
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(d.toDateString())) { n++; d.setDate(d.getDate() - 1); }
  return n;
};

window.render_today = function () {
  const all = [...AppState.data.entries].sort((a, b) => new Date(b.ts) - new Date(a.ts));
  const key = d => new Date(d).toDateString();
  const days = [6,5,4,3,2,1,0].map(i => { const d = new Date(); d.setDate(d.getDate() - i); return d; });
  const keys = days.map(key);
  const week = all.filter(e => keys.includes(key(e.ts)));
  const counts = {};
  week.forEach(e => counts[e.symptom] = (counts[e.symptom] || 0) + 1);
  const top = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const avg = week.length ? (week.reduce((n, e) => n + Number(e.painLevel), 0) / week.length).toFixed(1) : '–';
  const bars = days.map(d => {
    const list = week.filter(e => key(e.ts) === key(d));
    const max = list.length ? Math.max(...list.map(e => Number(e.painLevel))) : 0;
    return `<div><span>${max || ''}</span><i style="height:${max ? max * 7 : 3}px;${max ? 'background:' + painColor(max) : ''}"></i>${d.toLocaleDateString(undefined, { weekday:'narrow' })}</div>`;
  }).join('');
  const stat = (v, l) => `<div class="card"><div class="stat">${v}</div><div class="soft">${l}</div></div>`;
  const rows = all.slice(0, 5).map(e => `<div class="row"><span class="lvl" style="background:${painColor(e.painLevel)}">${Number(e.painLevel)}</span><div><div class="font-semibold">${escapeHtml(e.symptom)}</div><div class="soft">${key(e.ts) === key(new Date()) ? 'Today' : fmtDate(e.ts)}, ${fmtTime(e.ts)}${e.location ? ', ' + escapeHtml(e.location) : ''}</div></div></div>`).join('');
  const quick = [...new Set([...all.map(e => e.symptom), ...SYMPTOM_PRESETS])].filter(x => SYMPTOM_PRESETS.includes(x)).slice(0, 6)
    .map(x => `<button class="quick" data-quick="${x}">+ ${x}</button>`).join('');
  const h = new Date().getHours(), streak = currentStreak();
  const el = document.getElementById('view-today');
  el.innerHTML = `<div class="dash">
    <header class="wide"><div class="soft">${new Date().toLocaleDateString(undefined, { weekday:'long', day:'numeric', month:'long' })}</div>
      <h1 class="font-display text-2xl font-semibold">Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}</h1></header>
    <div class="wide stats">${stat(week.length, 'Entries, 7 days')}${stat(avg, 'Average pain')}${stat(streak, 'Day streak')}</div>
    <section class="card"><h2>Log it now</h2><div class="quicks">${quick}</div></section>
    <section class="hero"><h2>Highest pain, last 7 days</h2><div class="bars">${bars}</div>${top ? `<div class="top">Most logged: ${escapeHtml(top)}</div>` : ''}</section>
    <section class="card wide"><h2>Recent entries</h2>${rows || '<p class="soft">No entries yet. Tap a symptom to log your first.</p>'}</section>
  </div>`;
  el.querySelectorAll('[data-quick]').forEach(b => b.onclick = () => { LogForm.symptom = b.dataset.quick; openLog(); });
};

const save = saveLogEntry;
let toastTimer;
saveLogEntry = function () {
  save();
  sheet.close();
  window['render_' + AppState.activeTab]?.();
  const t = document.getElementById('toast');
  t.textContent = 'Entry saved'; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.hidden = true, 2500);
};

addEventListener('pagehide', () => { if (AppState.ready) Store.save(AppState.data); });
if (!location.search.includes('about')) enterApp('today');
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('./sw.js');

// New logo in the header and browser tab
const brand = document.querySelector('#appRoot header > div > div');
brand.innerHTML = '<img src="logo.svg" width="30" height="30" alt=""><span class="font-display font-bold text-lg">Chart</span>';
document.querySelector('link[rel="icon"]').href = 'logo.svg';
document.getElementById('gear').textContent = '⚙︎';
