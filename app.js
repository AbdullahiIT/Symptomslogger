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
  const all = AppState.data.entries;
  const on = d => all.filter(e => new Date(e.ts).toDateString() === d.toDateString());
  const now = new Date(), today = on(now), h = now.getHours();
  const week = [6,5,4,3,2,1,0].map(i => {
    const d = new Date(); d.setDate(d.getDate() - i);
    const list = on(d), max = list.length ? Math.max(...list.map(e => e.painLevel)) : 0;
    return `<div>${d.toLocaleDateString(undefined, { weekday:'narrow' })}<b style="${max ? 'background:' + painColor(max) : ''}">${max || '·'}</b></div>`;
  }).join('');
  const rows = today.map(e => `<div class="row"><span class="lvl" style="background:${painColor(e.painLevel)}">${Number(e.painLevel)}</span><div><div class="font-semibold">${escapeHtml(e.symptom)}</div><div class="text-sm" style="color:var(--ink-soft)">${fmtTime(e.ts)}${e.location ? ', ' + escapeHtml(e.location) : ''}</div></div></div>`).join('');
  const streak = currentStreak();
  document.getElementById('view-today').innerHTML = `<div class="max-w-xl mx-auto">
    <p class="text-sm" style="color:var(--ink-soft)">${now.toLocaleDateString(undefined, { weekday:'long', day:'numeric', month:'long' })}</p>
    <h1 class="font-display text-3xl font-semibold mb-4">Good ${h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'}</h1>
    <section class="hero"><div class="font-semibold">Your last 7 days</div>
      <div class="text-sm" style="opacity:.8">Highest pain each day${streak ? `. ${streak}-day logging streak` : ''}</div><div class="week">${week}</div></section>
    <h2 class="font-display text-xl font-semibold mt-6">Today’s entries</h2>
    ${rows || '<div class="py-6"><p class="mb-4">Nothing logged yet today.</p><button class="cta" onclick="openLog()">Log a symptom</button></div>'}
  </div>`;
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
