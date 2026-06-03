'use strict';

const DEFAULT_HABITS = [
  { id:'lever',        name:'Lever à 05h30',                        time:'05:30',           cat:'corps'  },
  { id:'priere-matin', name:'Prière + rituel matinal',               time:'05:30 – 06:15',   cat:'spirit' },
  { id:'entretien',    name:'Entretien corps (douche, soins)',        time:'06:15 – 07:00',   cat:'corps'  },
  { id:'menage-mat',   name:'Tâches ménagères matinales',            time:'07:00 – 07:45',   cat:'menage' },
  { id:'etudes1',      name:'Études — bloc 1 (université / génie)',  time:'08:00 – 10:00',   cat:'etudes' },
  { id:'etudes2',      name:'Études — bloc 2 (data / BDD)',          time:'10:15 – 12:00',   cat:'etudes' },
  { id:'sportkit',     name:'SportKit SN — développement',           time:'13:30 – 16:00',   cat:'dev'    },
  { id:'revisions',    name:'Révisions / projets scolaires',         time:'16:00 – 17:00',   cat:'etudes' },
  { id:'sport',        name:'Sport — MMA / Boxe',                    time:'17:00 – 20:00',   cat:'sport'  },
  { id:'rangement',    name:'Rangement chambre',                     time:'17:30 – 18:30',   cat:'menage' },
  { id:'priere-soir',  name:'Prière du soir + planification J+1',    time:'20:30 – 21:00',   cat:'spirit' },
  { id:'coucher',      name:'Coucher avant 21h30',                   time:'21:30',           cat:'perso'  },
];

const CAT_META = {
  spirit: { label:'Spirituel',  pill:'pill-spirit', color:'#a78bfa' },
  corps:  { label:'Corps',      pill:'pill-corps',  color:'#22c78a' },
  etudes: { label:'Études',     pill:'pill-etudes', color:'#3b82f6' },
  dev:    { label:'Dev',        pill:'pill-dev',    color:'#fb7185' },
  sport:  { label:'Sport',      pill:'pill-sport',  color:'#ef4444' },
  menage: { label:'Ménage',     pill:'pill-menage', color:'#f59e0b' },
  perso:  { label:'Perso',      pill:'pill-perso',  color:'#6ee7b7' },
};

const MOTTOS = [
  'Discipline = liberté',
  'Ceinture noire mindset',
  'Un jour à la fois',
  'Tu avances',
  'Continue comme ça',
  'Chaque habitude compte',
  'Régularité > intensité',
  'Bien joué !',
];

const TODAY = new Date();
let viewMonth = TODAY.getMonth();
let viewYear  = TODAY.getFullYear();

function _key(y, m, d)   { return `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }
function _todayKey()     { return _key(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate()); }

function loadHabits() {
  try {
    const s = localStorage.getItem('hf_habits');
    return s ? JSON.parse(s) : JSON.parse(JSON.stringify(DEFAULT_HABITS));
  } catch(e) { return JSON.parse(JSON.stringify(DEFAULT_HABITS)); }
}
function saveHabits(h) { localStorage.setItem('hf_habits', JSON.stringify(h)); }

function loadLogs() {
  try { return JSON.parse(localStorage.getItem('hf_logs') || '{}'); } catch(e) { return {}; }
}
function saveLogs(l) { localStorage.setItem('hf_logs', JSON.stringify(l)); }

let habits = loadHabits();
let logs   = loadLogs();

function getDayLog(y, m, d) {
  const k = _key(y, m, d);
  if (!logs[k]) logs[k] = {};
  return logs[k];
}

function completionRate(y, m, d) {
  const log = getDayLog(y, m, d);
  if (Object.keys(log).length === 0) return null;
  const done = habits.filter(h => log[h.id]).length;
  return Math.round((done / habits.length) * 100);
}

function calcStreak() {
  let streak = 0;
  const d = new Date(TODAY);
  while (true) {
    const rate = completionRate(d.getFullYear(), d.getMonth(), d.getDate());
    if (rate === null || rate < 50) break;
    streak++;
    d.setDate(d.getDate() - 1);
    if (streak > 365) break;
  }
  return streak;
}

function calcBestStreak() {
  const allKeys = Object.keys(logs).sort();
  if (!allKeys.length) return 0;
  let best = 0, cur = 0;
  allKeys.forEach(k => {
    const [y, m, d] = k.split('-').map(Number);
    const rate = completionRate(y, m - 0, d);
    if (rate !== null && rate >= 50) { cur++; best = Math.max(best, cur); }
    else cur = 0;
  });
  return best;
}

function calcMonthAvg(y, m) {
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let total = 0, count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(y, m, d);
    if (dt > TODAY) break;
    const rate = completionRate(y, m, d);
    if (rate !== null) { total += rate; count++; }
  }
  return count > 0 ? Math.round(total / count) : 0;
}

function countPerfectDays(y, m) {
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    if (completionRate(y, m, d) === 100) count++;
  }
  return count;
}

function isPastTime(timeStr) {
  const now = new Date();
  const end = timeStr.includes('–') ? timeStr.split('–')[1].trim() : timeStr.trim();
  const parts = end.split(/[h:]/);
  if (parts.length < 2) return false;
  const hh = parseInt(parts[0]);
  const mm = parseInt(parts[1]) || 0;
  const cutoff = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm);
  return now > cutoff;
}

function toggleHabit(id) {
  const log = getDayLog(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  log[id] = !log[id];
  saveLogs(logs);
  if (log[id]) showToast(MOTTOS[Math.floor(Math.random() * MOTTOS.length)]);
  renderToday();
  renderDashboard();
}

function resetToday() {
  showModal('Réinitialiser', 'Effacer toutes les cases cochées d\'aujourd\'hui ?', () => {
    logs[_todayKey()] = {};
    saveLogs(logs);
    renderToday();
    renderDashboard();
    closeModal();
  });
}

function renderToday() {
  const log     = getDayLog(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const done    = habits.filter(h => log[h.id]).length;
  const total   = habits.length;
  const pct     = Math.round((done / total) * 100);
  const circ    = 201.06;
  const offset  = circ - (circ * pct / 100);

  document.getElementById('ring-fg').style.strokeDashoffset = offset;
  document.getElementById('ring-pct').textContent = pct + '%';

  const opts   = { weekday:'long' };
  const opts2  = { day:'numeric', month:'long', year:'numeric' };
  const dayStr = TODAY.toLocaleDateString('fr-FR', opts);
  const dtStr  = TODAY.toLocaleDateString('fr-FR', opts2);
  document.getElementById('today-dayname').textContent = dayStr.charAt(0).toUpperCase() + dayStr.slice(1);
  document.getElementById('today-datestr').textContent = dtStr;

  const streak = calcStreak();
  const banner = document.getElementById('streak-banner');
  if (streak >= 3) {
    banner.className = 'streak-banner show';
    banner.innerHTML = `<span class="streak-fire">&#9889;</span> ${streak} jours de streak — tu es en feu !`;
  } else {
    banner.className = 'streak-banner';
  }

  const cats = [...new Set(habits.map(h => h.cat))];
  const container = document.getElementById('habits-container');
  container.innerHTML = '';

  cats.forEach(cat => {
    const catHabits = habits.filter(h => h.cat === cat);
    const group = document.createElement('div');
    group.className = 'cat-group';
    const lbl = document.createElement('div');
    lbl.className = 'cat-group-label';
    lbl.textContent = CAT_META[cat]?.label || cat;
    group.appendChild(lbl);
    catHabits.forEach(h => {
      const isDone   = !!log[h.id];
      const isMissed = !isDone && isPastTime(h.time);
      const item = document.createElement('div');
      item.className = 'habit-item' + (isDone ? ' done' : isMissed ? ' missed' : '');
      item.setAttribute('role', 'checkbox');
      item.setAttribute('aria-checked', isDone);
      item.setAttribute('tabindex', '0');
      item.onclick = () => toggleHabit(h.id);
      item.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') toggleHabit(h.id); };
      const checkIcon = isDone
        ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
        : isMissed
        ? `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`
        : '';
      const pilClass = CAT_META[cat]?.pill || 'pill-perso';
      const catLabel = CAT_META[cat]?.label || cat;
      item.innerHTML = `
        <div class="habit-check">${checkIcon}</div>
        <div class="habit-info">
          <div class="habit-name">${h.name}</div>
          <div class="habit-time">${h.time}</div>
        </div>
        <span class="habit-cat-pill ${pilClass}">${catLabel}</span>
      `;
      group.appendChild(item);
    });
    container.appendChild(group);
  });
}

function renderDashboard() {
  const streak  = calcStreak();
  const best    = calcBestStreak();
  const avg     = calcMonthAvg(TODAY.getFullYear(), TODAY.getMonth());
  const perfect = countPerfectDays(TODAY.getFullYear(), TODAY.getMonth());

  document.getElementById('d-streak').textContent  = streak;
  document.getElementById('d-best').textContent    = best;
  document.getElementById('d-month').textContent   = avg + '%';
  document.getElementById('d-perfect').textContent = perfect;

  renderCalendar();
  renderProgBars();
}

function renderCalendar() {
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString('fr-FR', { month:'long', year:'numeric' });
  document.getElementById('cal-month-label').textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);

  const heads = document.getElementById('cal-heads');
  heads.innerHTML = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(d => `<div class="cal-head">${d}</div>`).join('');

  const grid = document.getElementById('cal-grid');
  grid.innerHTML = '';

  let first = new Date(viewYear, viewMonth, 1).getDay();
  first = first === 0 ? 6 : first - 1;
  for (let i = 0; i < first; i++) {
    const el = document.createElement('div'); el.className = 'cal-day empty'; grid.appendChild(el);
  }

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(viewYear, viewMonth, d);
    const isToday  = dt.toDateString() === TODAY.toDateString();
    const isFuture = dt > TODAY;
    const el = document.createElement('div');
    el.textContent = d;
    if (isFuture) {
      el.className = 'cal-day future';
    } else {
      const rate = completionRate(viewYear, viewMonth, d);
      let cls = 'cal-day';
      if (isToday) cls += ' today';
      if (rate === 100) cls += ' perfect';
      else if (rate !== null && rate >= 75) cls += ' good';
      else if (rate !== null && rate >= 50) cls += ' partial';
      else if (rate !== null) cls += ' bad';
      el.className = cls;
    }
    grid.appendChild(el);
  }
}

function renderProgBars() {
  const cats = [...new Set(habits.map(h => h.cat))];
  const y = TODAY.getFullYear(), m = TODAY.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const container = document.getElementById('prog-bars');
  container.innerHTML = '';

  cats.forEach(cat => {
    const catHabits = habits.filter(h => h.cat === cat);
    let total = 0, count = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(y, m, d);
      if (dt > TODAY) break;
      const log  = getDayLog(y, m, d);
      const done = catHabits.filter(h => log[h.id]).length;
      total += Math.round((done / catHabits.length) * 100);
      count++;
    }
    const avg   = count > 0 ? Math.round(total / count) : 0;
    const color = CAT_META[cat]?.color || '#888';
    const label = CAT_META[cat]?.label || cat;
    const row   = document.createElement('div');
    row.className = 'prog-row';
    row.innerHTML = `
      <div class="prog-header">
        <span class="prog-name">${label}</span>
        <span class="prog-val">${avg}%</span>
      </div>
      <div class="prog-track">
        <div class="prog-fill" style="width:${avg}%; background:${color};"></div>
      </div>
    `;
    container.appendChild(row);
  });
}

function renderSettingsHabits() {
  const list = document.getElementById('settings-habit-list');
  list.innerHTML = '';
  habits.forEach((h, idx) => {
    const item = document.createElement('div');
    item.className = 'settings-habit-item';
    item.draggable = true;
    item.dataset.idx = idx;
    item.innerHTML = `
      <div class="sh-drag" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" y1="6" x2="15" y2="6"/><line x1="9" y1="12" x2="15" y2="12"/><line x1="9" y1="18" x2="15" y2="18"/></svg>
      </div>
      <div class="sh-info">
        <div class="sh-name">${h.name}</div>
        <div class="sh-time">${h.time}</div>
      </div>
      <span class="habit-cat-pill ${CAT_META[h.cat]?.pill || 'pill-perso'}" style="font-size:10px;">${CAT_META[h.cat]?.label || h.cat}</span>
      <button class="sh-delete" aria-label="Supprimer" onclick="deleteHabit(${idx})">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
      </button>
    `;
    setupDrag(item, idx);
    list.appendChild(item);
  });
}

let dragIdx = null;
function setupDrag(el, idx) {
  el.addEventListener('dragstart', () => { dragIdx = idx; el.style.opacity = '0.4'; });
  el.addEventListener('dragend',   () => { el.style.opacity = '1'; dragIdx = null; });
  el.addEventListener('dragover',  (e) => { e.preventDefault(); });
  el.addEventListener('drop', () => {
    if (dragIdx === null || dragIdx === idx) return;
    const moved = habits.splice(dragIdx, 1)[0];
    habits.splice(idx, 0, moved);
    saveHabits(habits);
    renderSettingsHabits();
  });
}

function deleteHabit(idx) {
  showModal('Supprimer', `Supprimer "${habits[idx].name}" ?`, () => {
    habits.splice(idx, 1);
    saveHabits(habits);
    renderSettingsHabits();
    renderToday();
    closeModal();
    showToast('Habitude supprimée');
  }, 'Supprimer');
}

function addHabit() {
  const nameEl = document.getElementById('new-habit-name');
  const timeEl = document.getElementById('new-habit-time');
  const catEl  = document.getElementById('new-habit-cat');
  const name   = nameEl.value.trim();
  const time   = timeEl.value.trim() || 'Toute la journée';
  const cat    = catEl.value;
  if (!name) { showToast('Entre un nom d\'habitude'); return; }
  const id = 'custom-' + Date.now();
  habits.push({ id, name, time, cat });
  saveHabits(habits);
  nameEl.value = '';
  timeEl.value = '';
  renderSettingsHabits();
  renderToday();
  showToast('Habitude ajoutée !');
}

function exportData() {
  const data = { habits, logs, exportedAt: new Date().toISOString() };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = `habitflow-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Données exportées');
}

function confirmReset() {
  showModal('Effacer toutes les données', 'Cette action est irréversible. Toutes tes données de progression seront perdues.', () => {
    localStorage.removeItem('hf_logs');
    localStorage.removeItem('hf_habits');
    habits = JSON.parse(JSON.stringify(DEFAULT_HABITS));
    logs   = {};
    saveHabits(habits);
    renderAll();
    closeModal();
    showToast('Données effacées');
  }, 'Effacer');
}

let modalAction = null;
function showModal(title, msg, action, confirmLabel = 'Confirmer') {
  document.getElementById('modal-title').textContent  = title;
  document.getElementById('modal-msg').textContent    = msg;
  document.getElementById('modal-confirm-btn').textContent = confirmLabel;
  document.getElementById('modal-backdrop').classList.add('open');
  modalAction = action;
  document.getElementById('modal-confirm-btn').onclick = action;
}
function closeModal() {
  document.getElementById('modal-backdrop').classList.remove('open');
  modalAction = null;
}

let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

function changeMonth(dir) {
  viewMonth += dir;
  if (viewMonth > 11) { viewMonth = 0; viewYear++; }
  if (viewMonth < 0)  { viewMonth = 11; viewYear--; }
  renderCalendar();
}

function switchView(name) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-tab').forEach(t => t.classList.remove('active'));
  document.getElementById('view-' + name).classList.add('active');
  document.querySelector(`[data-view="${name}"]`).classList.add('active');
  if (name === 'dashboard') renderDashboard();
  if (name === 'settings')  renderSettingsHabits();
  window.scrollTo(0, 0);
}

function renderAll() {
  renderToday();
  renderDashboard();
  renderSettingsHabits();
}

renderAll();

setInterval(() => {
  const log = getDayLog(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate());
  const anyUnchecked = habits.some(h => !log[h.id] && isPastTime(h.time));
  if (anyUnchecked) renderToday();

  function setTheme(name, btn) {
  document.documentElement.setAttribute('data-theme', name === 'default' ? '' : name);
  localStorage.setItem('hf_theme', name);
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  showToast('Thème appliqué');
}

function loadTheme() {
  const saved = localStorage.getItem('hf_theme') || 'default';
  const btn = document.querySelector(`[data-theme="${saved}"]`);
  if (btn) setTheme(saved, btn);
}

loadTheme();
}, 60000);