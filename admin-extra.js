/* Arena Live — extensions de la console animateur
   (fautes, possession, chrono, prolongation/TAB, compos, tournoi, sponsors, sondage, options, export, raccourcis…) */

const SETS_SPORTS = ['volley', 'beachvolley', 'badminton', 'tt', 'tennis', 'padel', 'squash', 'sepak', 'pelote'];
const POSS_KIND = { basket: 'POSSESSION', basket3x3: 'POSSESSION', foot_us: 'POSSESSION', netball: 'POSSESSION', korfball: 'POSSESSION', ultimate: 'DISQUE',
  volley: 'SERVICE', beachvolley: 'SERVICE', badminton: 'SERVICE', tt: 'SERVICE', tennis: 'SERVICE', padel: 'SERVICE', squash: 'SERVICE', sepak: 'SERVICE', pelote: 'SERVICE',
  baseball: 'À LA BATTE', softball: 'À LA BATTE' };
const FOUL_LIMIT = { basket: 5, basket3x3: 7, futsal: 6 };

const OPT_DEFS = [
  { g: '👁️ Affichage public', k: 'viewersProj', t: 'bool', d: false, l: "Nombre de spectateurs en direct sur l'écran de projection" },
  { g: '👁️ Affichage public', k: 'viewersPhone', t: 'bool', d: false, l: 'Nombre de spectateurs en direct sur les téléphones' },
  { g: '👁️ Affichage public', k: 'showStats', t: 'bool', d: true, l: 'Meilleur marqueur et cartons sous chaque équipe' },
  { g: '👁️ Affichage public', k: 'showPeriodScores', t: 'bool', d: true, l: 'Score détaillé par période (ex : MT1 7-5)' },
  { g: '👁️ Affichage public', k: 'showFouls', t: 'bool', d: true, l: "Fautes d'équipe (avec alerte au seuil)" },
  { g: '👁️ Affichage public', k: 'showPoss', t: 'bool', d: true, l: 'Possession / service (pastille sur l\'équipe)' },
  { g: '👁️ Affichage public', k: 'showSpons', t: 'bool', d: true, l: 'Bandeau des sponsors en bas de l\'écran' },
  { g: '📏 Règles du match', k: 'foulLimit', t: 'num', d: 0, min: 0, max: 30, l: "Seuil de fautes d'équipe (0 = aucun)" },
  { g: '📏 Règles du match', k: 'tmSec', t: 'num', d: 60, min: 10, max: 300, l: "Durée d'un temps mort (secondes)" },
  { g: '📏 Règles du match', k: 'otMin', t: 'num', d: 5, min: 1, max: 30, l: "Durée d'une prolongation (minutes)" },
  { g: '📏 Règles du match', k: 'soRounds', t: 'num', d: 5, min: 1, max: 10, l: 'Tirs par équipe aux tirs au but' },
  { g: '📏 Règles du match', k: 'lineupSec', t: 'num', d: 12, min: 4, max: 60, l: "Durée d'affichage des compos (secondes)" },
  { g: '🤖 Automatismes', k: 'alert1min', t: 'bool', d: true, l: 'Alerte « 1 minute restante »' },
  { g: '🤖 Automatismes', k: 'sndWarn', t: 'sound', d: 'sifflet_arbitre', l: "Son de l'alerte" },
  { g: '🤖 Automatismes', k: 'goalFx', t: 'fx', d: '', l: 'Animation automatique à chaque but' },
  { g: '🤖 Automatismes', k: 'autoIntro', t: 'bool', d: true, l: "Message d'accueil au lancement du match" },
  { g: '🤖 Automatismes', k: 'autoLineup', t: 'bool', d: false, l: 'Présenter les compos au lancement' },
];
const OPT_DEFAULTS = {}; OPT_DEFS.forEach((d) => { OPT_DEFAULTS[d.k] = d.d; });
let OPTS = Object.assign({}, OPT_DEFAULTS);
const SPONS = { logos: [], texts: [], intro: '' };
let TOUR = null;

/* ---------------- options (config + popup) ---------------- */
let _soundOpts = '', _fxOpts = '';
function optSelectHTML(kind) {
  if (kind === 'sound') {
    if (!_soundOpts) _soundOpts = Live.soundCatalog().map((g) => '<optgroup label="' + esc(g.cat) + '">' + g.items.map((it) => '<option value="' + esc(it.key) + '">' + esc(it.label) + '</option>').join('') + '</optgroup>').join('');
    return _soundOpts;
  }
  if (!_fxOpts) _fxOpts = '<option value="">— aucune —</option>' + Object.keys(Live.fx.list).map((k) => '<option value="' + esc(k) + '">' + esc(Live.fx.list[k].icon + ' ' + Live.fx.list[k].label) + '</option>').join('');
  return _fxOpts;
}
function renderOptsInto(id) {
  const box = $(id); if (!box) return;
  box.innerHTML = '';
  const groups = [];
  OPT_DEFS.forEach((d) => { if (!groups.includes(d.g)) groups.push(d.g); });
  groups.forEach((g) => {
    const sec = document.createElement('div'); sec.className = 'config-section';
    sec.innerHTML = '<h3>' + esc(g.toUpperCase()) + '</h3>';
    OPT_DEFS.filter((d) => d.g === g).forEach((d) => {
      const row = document.createElement('label'); row.className = 'opt-row';
      const lab = document.createElement('span'); lab.textContent = d.l; row.appendChild(lab);
      let inp;
      if (d.t === 'bool') { inp = document.createElement('input'); inp.type = 'checkbox'; inp.checked = !!OPTS[d.k]; inp.onchange = () => setOpt(d.k, inp.checked); }
      else if (d.t === 'num') { inp = document.createElement('input'); inp.type = 'number'; inp.min = d.min; inp.max = d.max; inp.value = OPTS[d.k]; inp.onchange = () => setOpt(d.k, Math.max(d.min, Math.min(d.max, parseInt(inp.value, 10) || 0))); }
      else { inp = document.createElement('select'); inp.innerHTML = optSelectHTML(d.t); inp.value = OPTS[d.k]; inp.onchange = () => { setOpt(d.k, inp.value); if (d.t === 'sound') Live.playKey(inp.value); }; }
      row.appendChild(inp); sec.appendChild(row);
    });
    box.appendChild(sec);
  });
}
function refreshOpts() {
  renderOptsInto('opts-cfg'); renderOptsInto('opts-pop');
  if ($('q-vproj')) { $('q-vproj').checked = !!OPTS.viewersProj; $('q-vphone').checked = !!OPTS.viewersPhone; }
}
let _optT = null;
function setOpt(k, v) {
  OPTS[k] = v;
  if (S) { S.opts = OPTS; if (S.active) { clearTimeout(_optT); _optT = setTimeout(() => commit(), 150); render(); } }
  refreshOpts();
}
function openOpts() { refreshOpts(); $('opts-popup').style.display = 'flex'; }
function closeOpts() { $('opts-popup').style.display = 'none'; }

/* ---------------- compos ---------------- */
function parseRoster(text) {
  return String(text || '').split('\n').map((x) => x.trim()).filter(Boolean).map((line) => {
    const c = /\((c|cap|capitaine)\)|©/i.test(line), r = /\((r|remp|rempl|remplaçant)\)/i.test(line), g = /\((g|gb|gardien)\)/i.test(line);
    line = line.replace(/\((c|cap|capitaine|r|remp|rempl|remplaçant|g|gb|gardien)\)|©/ig, '').trim();
    const m = line.match(/^#?(\d{1,3})[\s.\-:)]+(.+)$/);
    return { n: m ? m[1] : '', name: (m ? m[2] : line).trim().slice(0, 30), pos: g ? 'Gardien' : '', c, g, r };
  });
}
const rosterName = (r) => (r.n ? r.n + ' ' : '') + r.name;

/* ---------------- enveloppes des fonctions de base ---------------- */
const _applyConfig = applyConfig;
applyConfig = function (s) {
  _applyConfig(s);
  ['h', 'a'].forEach((side) => {
    const all = ROSTER[side].filter((r) => r.name.trim());
    const ros = all.filter((r) => !r.r).concat(all.filter((r) => r.r)).map((r) => ({ n: String(r.n || '').slice(0, 3), name: r.name.trim().slice(0, 30), pos: r.pos || '', c: !!r.c, g: !!r.g, r: !!r.r }));
    s.teams[side].roster = ros;
    s.teams[side].players = ros.map(rosterName);
    s.teams[side].staff = STAFF[side].filter((t) => t.name.trim()).map((t) => ({ role: t.role, name: t.name.trim().slice(0, 30) }));
  });
  s.setMode = SETS_SPORTS.includes(s.sport);
  s.possKind = POSS_KIND[s.sport] || null;
  s.opts = OPTS;
  s.sponsors = { logos: SPONS.logos, texts: SPONS.texts, intro: SPONS.intro };
  s.tour = TOUR;
  s.fouls = s.fouls || { h: 0, a: 0 };
  if (s.poss === undefined) s.poss = null;
  s.addTime = s.addTime || 0;
};
const _fillConfig = fillConfig;
fillConfig = function (s) {
  _fillConfig(s);
  OPTS = Object.assign({}, OPT_DEFAULTS, s.opts || {});
  if (s.sponsors) { SPONS.logos = s.sponsors.logos || []; SPONS.texts = s.sponsors.texts || []; SPONS.intro = s.sponsors.intro || ''; }
  if (s.tour) TOUR = s.tour;
  ['h', 'a'].forEach((side) => {
    const t = s.teams[side];
    ROSTER[side] = (t.roster && t.roster.length ? t.roster : t.players.map((p) => parseRoster(p)[0] || { n: '', name: p })).map((r) => Object.assign({ n: '', name: '', pos: '', c: false, g: false, r: false }, r));
    STAFF[side] = (t.staff || []).map((q) => ({ role: q.role, name: q.name }));
  });
  renderEditors();
  refreshOpts(); renderSpons(); renderTour();
};
const _applyPreset = applyPreset;
applyPreset = function () {
  _applyPreset();
  OPTS.foulLimit = FOUL_LIMIT[$('sport-preset').value] || 0;
  refreshOpts(); renderEditors();
};
const _newState = newState;
newState = function () { const s = _newState(); s.fouls = { h: 0, a: 0 }; s.poss = null; s.addTime = 0; return s; };
const _launch = launch;
launch = function () {
  const first = !S;
  _launch();
  if (first) setTimeout(() => {
    if (!S || !S.active) return;
    if (OPTS.autoIntro && SPONS.intro) sendIntro();
    if (OPTS.autoLineup) setTimeout(showLineup, OPTS.autoIntro && SPONS.intro ? 3400 : 300);
  }, 1000);
};
function sendIntro() {
  const t = SPONS.intro.slice(0, 40);
  commit('msg', t, '#ffd23f', { big: t, sub: S.teams.h.name + '  vs  ' + S.teams.a.name });
}
const _render = render;
render = function () { _render(); try { xRender(); } catch (e) { console.error(e); } };

function cpTab(t) {
  document.querySelectorAll('#cp-tabs button').forEach((b) => b.classList.toggle('on', b.dataset.t === t));
  document.querySelectorAll('.cp-pane').forEach((p) => p.classList.toggle('on', p.id === 'cp-' + t));
}

function xRender() {
  if (!S) return;
  const st = Live.stats(S), o = S.opts || OPTS;
  ['h', 'a'].forEach((side) => {
    $('score-' + side).textContent = S.setMode ? st.cur[side] : S.score[side];
    const f = (S.fouls && S.fouls[side]) || 0, lim = o.foulLimit || 0;
    const fe = $('foul-' + side); fe.textContent = f; fe.classList.toggle('hot', !!(lim && f >= lim));
    $('foul-lim-' + side).textContent = lim ? '/ ' + lim : '';
    const k = st.cards[side], b = st.best[side];
    const parts = [];
    if (S.setMode) parts.push('SETS ' + st.sets[side]);
    if (b) parts.push('⭐ ' + b.name + ' (' + b.pts + ')');
    const cl = (k.j ? '🟨' + k.j + ' ' : '') + (k.r ? '🟥' + k.r + ' ' : '') + (k.b ? '🟦' + k.b + ' ' : '') + (k.w ? '⬜' + k.w : '');
    if (cl) parts.push(cl.trim());
    $('stats-' + side).textContent = parts.join('  ·  ');
  });
  $('add-val').textContent = '+' + (S.addTime || 0) + ' min' + (S.inAdd ? ' ▶' : '');
  $('poss-box').style.display = S.possKind ? '' : 'none';
  if (S.possKind) {
    $('poss-lbl').textContent = S.possKind;
    $('poss-h').classList.toggle('on', S.poss === 'h'); $('poss-a').classList.toggle('on', S.poss === 'a');
    $('poss-h').style.setProperty('--team-on', S.teams.h.color); $('poss-a').style.setProperty('--team-on', S.teams.a.color);
    $('poss-h').textContent = '◀ ' + S.teams.h.name.slice(0, 10); $('poss-a').textContent = S.teams.a.name.slice(0, 10) + ' ▶';
  }
  const nb = $('next-btn'), w = Live.periodWord(S.sport).toLowerCase();
  nb.textContent = S.period >= S.periodCount ? 'Dernière ' + w : '⏭️ ' + w + ' ' + (S.period + 1);
  if ($('q-vproj')) { $('q-vproj').checked = !!o.viewersProj; $('q-vphone').checked = !!o.viewersPhone; }
  renderSO();
  if ($('poll-popup').style.display === 'flex') renderPollLive();
}

/* ---------------- fautes, possession, chrono, additionnel ---------------- */
function addFoul(side, d) {
  if (!S || !S.active) return;
  S.fouls = S.fouls || { h: 0, a: 0 };
  if (d > 0) {
    S.fouls[side]++;
    S.log.push({ id: uid(), side, player: 'ÉQUIPE', label: 'FAUTE', time: gameTime(), val: 0, rawType: 'FOUL', p: S.period });
    const lim = (S.opts || OPTS).foulLimit;
    if (lim && S.fouls[side] === lim) {
      const snd = (S.opts || OPTS).sndWarn; Live.playKey(snd);
      commit('warn', '🚩 ' + S.teams[side].name + ' : ' + lim + ' fautes — BONUS', S.teams[side].color, { sound: snd });
      return;
    }
    commit();
  } else if (S.fouls[side] > 0) {
    for (let i = S.log.length - 1; i >= 0; i--) if (S.log[i].rawType === 'FOUL' && S.log[i].side === side) { S.log.splice(i, 1); break; }
    S.fouls[side]--; commit();
  }
}
function setPoss(side) { if (!S) return; S.poss = S.poss === side ? null : side; commit(); }
function adjClock(d) {
  if (!S || !S.active || S.timeout.active || S.periodDur === 0) return;
  const c = Live.clockInfo(S), run = S.clock.running;
  S.clock = { running: run, base: Math.max(0, c.rem + d), elapsed: c.el, t0: run ? Live.now() : 0 };
  commit();
}
function addTimeMin(d) { if (!S) return; S.addTime = Math.max(0, Math.min(30, (S.addTime || 0) + d)); commit(); }
function playAdd() {
  if (!S || !(S.addTime > 0)) { showToast("Réglez d'abord le temps additionnel (+)"); return; }
  const c = Live.clockInfo(S);
  S.clock = { running: false, base: S.addTime * 60, elapsed: c.el, t0: 0 };
  S.inAdd = true; S.addTime = 0; S.warned = '';
  commit('start', '⏱️ Temps additionnel');
}
function warnCheck(c) {
  const o = S.opts || {};
  if (!o.alert1min || !(S.periodDur * 60 > 90 || S.inAdd)) return;
  if (c.rem > 0 && c.rem <= 60) {
    const key = S.period + (S.inAdd ? 'a' : '');
    if (S.warned !== key) {
      S.warned = key; Live.playKey(o.sndWarn || 'sifflet_arbitre');
      commit('warn', '⏳ 1 MINUTE RESTANTE', '#ff8a2b', { sound: o.sndWarn || 'sifflet_arbitre' });
    }
  }
}

/* ---------------- prolongation, tirs au but, fin de match ---------------- */
function startOvertime() {
  if (!S || !S.active) return;
  const min = (S.opts || OPTS).otMin || 5;
  if (!confirm('Lancer une prolongation de ' + min + ' min ?')) return;
  if (!S.otFrom) S.otFrom = S.periodCount;
  S.periodCount = Math.max(S.periodCount, S.period) + 1; S.period = S.periodCount;
  if (S.periodDur > 0) S.periodDur = min;
  const c = Live.clockInfo(S);
  S.fouls = { h: 0, a: 0 }; S.addTime = 0; S.inAdd = false; S.warned = '';
  S.timeout = { active: false, side: null, endsAt: 0 };
  S.clock = { running: false, base: Math.round(S.periodDur * 60), elapsed: c.el, t0: 0 };
  playSound('end');
  commit('end', '⏱️ PROLONGATION\nPrêt à démarrer', '#ff8a2b', { big: 'PROLONGATION', sub: min + ' minutes' });
}
function startSO() {
  if (!S || !S.active) return;
  if (S.so) { showToast('Les tirs au but sont déjà en cours'); return; }
  if (!confirm('Lancer la séance de tirs au but ?')) return;
  const c = Live.clockInfo(S);
  S.clock = { running: false, base: c.rem, elapsed: c.el, t0: 0 };
  S.so = { on: true, n: (S.opts || OPTS).soRounds || 5, h: [], a: [], seq: [], done: false };
  commit('start', '🥅 TIRS AU BUT', '#ff8a2b', { big: 'TIRS AU BUT', sub: S.teams.h.name + ' - ' + S.teams.a.name });
}
function soShot(side, res) {
  if (!S || !S.so || S.so.done) return;
  S.so[side].push(res); S.so.seq.push(side);
  const t = S.teams[side];
  if (res) commit('goal', '⚽ Tir au but marqué\n' + t.name, t.color, { big: 'MARQUÉ !', sub: t.name });
  else commit('card', '❌ Tir manqué\n' + t.name, t.color);
}
function soUndo() {
  if (!S || !S.so || !S.so.seq.length) return;
  const side = S.so.seq.pop(); S.so[side].pop(); commit();
}
function soEnd() { if (!S || !S.so) return; S.so.done = true; commit('end', '🥅 Fin des tirs au but'); }
function renderSO() {
  const box = $('so-box'); if (!box) return;
  if (!S || !S.so) { box.classList.remove('on'); box.innerHTML = ''; return; }
  box.classList.add('on');
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  let html = '<div class="cp-lbl">TIRS AU BUT' + (S.so.done ? ' (terminés)' : '') + '</div>';
  ['h', 'a'].forEach((s) => {
    html += '<div class="so-row"><span style="color:' + esc(S.teams[s].color) + '">' + esc(S.teams[s].name.slice(0, 14)) + ' · ' + sum(S.so[s]) + '/' + S.so[s].length + '</span>' +
      (S.so.done ? '' : '<button onclick="soShot(\'' + s + '\',1)">✓ Marqué</button><button onclick="soShot(\'' + s + '\',0)">✕ Raté</button>') + '</div>';
  });
  if (!S.so.done) html += '<div class="cp-btns3" style="grid-template-columns:1fr 1fr"><button onclick="soUndo()">↩ Dernier tir</button><button class="end" onclick="soEnd()">🏁 Terminer</button></div>';
  box.innerHTML = html;
}

function resultOf() {
  const st = Live.stats(S), sh = S.setMode ? st.sets.h : S.score.h, sa = S.setMode ? st.sets.a : S.score.a;
  let th = sh, ta = sa, tab = null;
  if (sh === sa && S.so) { tab = [S.so.h.reduce((x, y) => x + y, 0), S.so.a.reduce((x, y) => x + y, 0)]; }
  return { sh, sa, tab, st };
}
function finishMatch() {
  if (!S || !S.active) return;
  if (!S.finished && !confirm('Terminer le match et afficher le résumé à tout le monde ?')) return;
  const c = Live.clockInfo(S);
  S.clock = { running: false, base: c.rem, elapsed: c.el, t0: 0 };
  S.timeout = { active: false, side: null, endsAt: 0 };
  S.finished = true;
  const r = resultOf();
  if (S.tour && S.tour.cur) {
    const m = (S.tour.matches || []).find((x) => x.id === S.tour.cur);
    if (m) { m.sh = r.sh; m.sa = r.sa; if (r.sh === r.sa && r.tab) { /* nul + TAB : on garde le nul pour le classement */ } m.done = true; }
    renderTour();
  }
  playSound('end');
  commit('end', '🏁 FIN DU MATCH');
  showFinish();
}
function showFinish() {
  const r = resultOf(), st = r.st;
  let html = '<div class="l">' + esc(S.sportLabel) + '</div><div class="l"><b style="color:' + esc(S.teams.h.color) + '">' + esc(S.teams.h.name) + '</b> — <b style="color:' + esc(S.teams.a.color) + '">' + esc(S.teams.a.name) + '</b></div>';
  html += '<div class="big">' + r.sh + ' - ' + r.sa + '</div>';
  if (r.tab) html += '<div class="l">Tirs au but : ' + r.tab[0] + ' - ' + r.tab[1] + '</div>';
  if (S.periodCount > 1 && st.per.length) html += '<div class="l">' + st.per.map((p, i) => Live.shortWord(Live.periodWord(S.sport)) + (i + 1) + ' ' + p.h + '-' + p.a).join(' · ') + '</div>';
  ['h', 'a'].forEach((s) => { if (st.scorers[s].length) html += '<div class="l">⚽ ' + esc(S.teams[s].name) + ' : ' + st.scorers[s].map((x) => esc(x[0]) + ' ×' + x[1]).join(', ') + '</div>'; });
  $('finish-sum').innerHTML = html;
  $('next-match-btn').style.display = nextTourMatchObj() ? '' : 'none';
  $('finish-popup').style.display = 'flex';
}
function reopenMatch() {
  if (!S) return;
  S.finished = false;
  if (S.tour && S.tour.cur) { const m = S.tour.matches.find((x) => x.id === S.tour.cur); if (m) m.done = false; renderTour(); }
  $('finish-popup').style.display = 'none';
  commit('ovclose');
}
function saveCard() {
  const cv = Live.summaryCanvas(S);
  const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'resume-match.png'; a.click();
}

/* ---------------- compos, classement, panneaux ---------------- */
function showLineup() { if (!S || !S.active) return; commit('lineup', '', '', { ms: ((S.opts || OPTS).lineupSec || 12) * 1000 }); }
function showTable() {
  if (!S || !S.tour || !S.tour.teams) { showToast("Aucun tournoi : créez-en un dans la configuration (onglet Tournoi)"); return; }
  commit('table', '', '', { ms: 15000 });
}
function closeOv() { if (S) commit('ovclose'); }

/* ---------------- sondage ---------------- */
function openPoll() {
  if (!S || !S.active) { showToast("Lancez d'abord le match"); return; }
  if (S.poll) { $('poll-q').value = S.poll.q; $('poll-opts').value = S.poll.opts.join('\n'); }
  renderPollLive(); pollList(); $('poll-popup').style.display = 'flex';
}
function closePoll() { $('poll-popup').style.display = 'none'; }
function pollFill(which) {
  const names = (s) => S.teams[s].players.map((p) => p.replace(/^\d+\s+/, ''));
  const list = which === 'h' ? names('h') : which === 'a' ? names('a') : names('h').concat(names('a'));
  const cur = $('poll-opts').value.split('\n').map((x) => x.trim()).filter(Boolean);
  $('poll-opts').value = cur.concat(list).slice(0, 8).join('\n');
}
function pollLaunch() {
  const q = $('poll-q').value.trim().slice(0, 60), opts = $('poll-opts').value.split('\n').map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 8);
  if (!q || opts.length < 2) { showToast('Une question et au moins 2 choix'); return; }
  snapPoll();
  S.pollView = null;
  S.poll = { id: uid(), q, opts, open: true };
  commit('msg', '📊 Sondage', '#4fd8ff', { big: '📊 VOTEZ !', sub: q });
  closePoll();
}
function snapPoll() {
  if (!S || !S.poll) return;
  S.pollHist = S.pollHist || [];
  const counts = lastVotes && lastVotes.id === S.poll.id ? lastVotes.counts.slice() : [];
  const i = S.pollHist.findIndex((h) => h.id === S.poll.id);
  const e = { id: S.poll.id, q: S.poll.q, opts: S.poll.opts, counts };
  if (i >= 0) { if (counts.length) S.pollHist[i] = e; } else S.pollHist.push(e);
}
function pollList() {
  const box = $('poll-sel'); if (!box) return;
  if (S && S.poll) snapPoll();
  const h = (S && S.pollHist) || [], sel = (S && S.pollView && S.pollView.ids) || [];
  box.innerHTML = h.length ? h.map((p) => {
    const tot = (p.counts || []).reduce((x, y) => x + (y || 0), 0);
    return '<label class="poll-pick"><input type="checkbox" value="' + p.id + '"' + (sel.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(p.q) + ' <small>(' + tot + ' vote' + (tot > 1 ? 's' : '') + ')</small></label>';
  }).join('') : '<small>Aucun sondage lancé pour l\'instant.</small>';
  if (S && S.pollView && $('poll-mode')) $('poll-mode').value = S.pollView.mode;
}
function pollShowResults() {
  if (!S) return;
  if (S.poll) { snapPoll(); S.poll.open = false; }
  const ids = Array.from(document.querySelectorAll('#poll-sel input:checked')).map((x) => x.value);
  if (!ids.length) { showToast('Cochez au moins un sondage à afficher'); return; }
  S.pollView = { ids, mode: $('poll-mode').value };
  commit('msg', '📊 Résultats', '#4fd8ff', { big: '📊 RÉSULTATS', sub: ids.length > 1 ? ids.length + ' sondages' : (S.pollHist.find((h) => h.id === ids[0]) || {}).q }); renderPollLive(); closePoll();
}
function pollHideResults() { if (S) { S.pollView = null; commit(); renderPollLive(); } }
function pollQuick() {
  if (!S) return;
  if (S.pollView && S.pollView.ids.length) { pollHideResults(); return; }
  if (S.poll) snapPoll();
  if (!S.pollHist || !S.pollHist.length) { showToast('Aucun sondage'); return; }
  openPoll();
}
function pollClose() { if (S && S.poll) { S.poll.open = false; snapPoll(); commit(); renderPollLive(); pollList(); } }
function pollRemove() { if (S) { snapPoll(); S.poll = null; commit(); closePoll(); } }
function renderPollLive() {
  const box = $('poll-live'); if (!box) return;
  if (!S || !S.poll) { box.innerHTML = ''; return; }
  const counts = lastVotes && lastVotes.id === S.poll.id ? lastVotes.counts : [];
  const tot = counts.reduce((x, y) => x + (y || 0), 0);
  box.innerHTML = '<div class="cp-lbl">RÉSULTATS EN DIRECT · ' + tot + ' vote(s) · ' + (S.poll.open ? 'ouvert' : 'clos') + '</div>' +
    S.poll.opts.map((o, i) => '<div><span>' + esc(o) + '</span><b>' + (counts[i] || 0) + (tot ? ' · ' + Math.round((counts[i] || 0) * 100 / tot) + '%' : '') + '</b></div>').join('');
}
function onVotes() { if ($('poll-popup').style.display === 'flex') { renderPollLive(); } }

/* ---------------- sponsors ---------------- */
function shrinkImage(file, maxW, maxH, cb) {
  const img = new Image(), url = URL.createObjectURL(file);
  img.onload = () => {
    let k = Math.min(1, maxW / img.width, maxH / img.height), data = '';
    for (let i = 0; i < 4; i++) {
      const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      data = cv.toDataURL('image/png'); if (data.length < 60000) break; k *= 0.7;
    }
    URL.revokeObjectURL(url); cb(data.length < 60000 ? data : null);
  };
  img.onerror = () => { URL.revokeObjectURL(url); cb(null); };
  img.src = url;
}
function addSponsorLogos(input) {
  const files = Array.from(input.files || []).slice(0, 8);
  let left = files.length;
  files.forEach((f) => shrinkImage(f, 360, 120, (d) => {
    if (d && SPONS.logos.length < 8) SPONS.logos.push(d); else if (!d) showToast('Un logo est trop lourd ou invalide');
    if (--left === 0) { input.value = ''; renderSpons(); pushSpons(); }
  }));
}
function removeSponsor(i) { SPONS.logos.splice(i, 1); renderSpons(); pushSpons(); }
function renderSpons() {
  const box = $('spons-logos'); if (!box) return;
  box.innerHTML = '';
  SPONS.logos.forEach((l, i) => { const d = document.createElement('div'); d.className = 'sl'; d.innerHTML = '<img src="' + l + '" alt=""><button onclick="removeSponsor(' + i + ')">✕</button>'; box.appendChild(d); });
  if ($('spons-texts') && document.activeElement !== $('spons-texts')) $('spons-texts').value = SPONS.texts.join('\n');
  if ($('spons-intro') && document.activeElement !== $('spons-intro')) $('spons-intro').value = SPONS.intro;
}
let _spT = null;
function syncSpons() {
  SPONS.texts = $('spons-texts').value.split('\n').map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 8);
  SPONS.intro = $('spons-intro').value.trim().slice(0, 40);
  clearTimeout(_spT); _spT = setTimeout(pushSpons, 500);
}
function pushSpons() { if (S && S.active) { S.sponsors = { logos: SPONS.logos, texts: SPONS.texts, intro: SPONS.intro }; commit(); } }

/* ---------------- tournoi ---------------- */
function genTour() {
  const teams = Array.from(new Set($('tour-teams').value.split('\n').map((x) => x.trim().slice(0, 30)).filter(Boolean))).slice(0, 16);
  if (teams.length < 2) { showToast('Il faut au moins 2 équipes'); return; }
  const arr = teams.slice(); if (arr.length % 2) arr.push(null);
  const n = arr.length, rounds = [];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; if (a && b) rounds.push(r % 2 ? [b, a] : [a, b]); }
    arr.splice(1, 0, arr.pop());
  }
  let list = rounds.slice();
  if ($('tour-ar').value === '1') list = list.concat(rounds.map(([a, b]) => [b, a]));
  TOUR = { teams, matches: list.map(([h, a], i) => ({ id: 'm' + (i + 1), h, a, sh: 0, sa: 0, done: false })), cur: null,
    pts: [parseInt($('tour-pw').value, 10) || 0, parseInt($('tour-pd').value, 10) || 0, parseInt($('tour-pl').value, 10) || 0] };
  renderTour(); pushTour();
}
function clearTour() { if (!TOUR || confirm('Supprimer le tournoi ?')) { TOUR = null; renderTour(); pushTour(); } }
function pushTour() { if (S) { S.tour = TOUR; if (S.active) commit(); } }
function renderTour() {
  const lst = $('tour-matches'), tb = $('tour-table'); if (!lst) return;
  lst.innerHTML = ''; tb.innerHTML = '';
  if (!TOUR) { lst.innerHTML = '<div class="cfg-hint">Aucun tournoi. Saisissez les équipes puis « Générer le calendrier ».</div>'; return; }
  if (document.activeElement !== $('tour-teams') && !$('tour-teams').value) $('tour-teams').value = TOUR.teams.join('\n');
  TOUR.matches.forEach((m) => {
    const d = document.createElement('div'); d.className = 'tour-m' + (m.done ? ' done' : '') + (TOUR.cur === m.id ? ' cur' : '');
    d.innerHTML = '<span>' + esc(m.h) + ' <b>' + (m.done ? m.sh + ' - ' + m.sa : 'vs') + '</b> ' + esc(m.a) + '</span>' + (m.done ? '<em>✔</em>' : '') + '<button onclick="startTourMatch(\'' + m.id + '\')">' + (m.done ? 'Rejouer' : '▶ Lancer') + '</button>';
    lst.appendChild(d);
  });
  const rows = Live.standings(TOUR);
  tb.innerHTML = '<table><tr><th>#</th><th>Équipe</th><th>J</th><th>V</th><th>N</th><th>D</th><th>+/-</th><th>Pts</th></tr>' +
    rows.map((r, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(r.team) + '</td><td>' + r.j + '</td><td>' + r.v + '</td><td>' + r.n + '</td><td>' + r.d + '</td><td>' + (r.bp - r.bc) + '</td><td><b>' + r.pts + '</b></td></tr>').join('') + '</table>';
}
function nextTourMatchObj() { return S && S.tour && S.tour.matches ? S.tour.matches.find((m) => !m.done && m.id !== S.tour.cur) : null; }
function nextTourMatch() { const m = nextTourMatchObj(); if (m) { $('finish-popup').style.display = 'none'; startTourMatch(m.id, true); } }
function startTourMatch(id, noConfirm) {
  const m = TOUR && TOUR.matches.find((x) => x.id === id); if (!m) return;
  if (!noConfirm && S && S.active && !S.finished && !confirm('Un match est en cours. Le remplacer par ' + m.h + ' – ' + m.a + ' ?')) return;
  S = null;
  $('cfg-name-h').value = m.h; $('cfg-name-a').value = m.a;
  TOUR.cur = id; m.done = false;
  launch();
}

/* ---------------- configurations sauvegardées ---------------- */
const CFG_KEY = 'arena_cfgs';
function readCfgs() { try { return JSON.parse(localStorage.getItem(CFG_KEY) || '{}'); } catch (e) { return {}; } }
function openCfgs() { renderCfgs(); $('cfgs-popup').style.display = 'flex'; }
function closeCfgs() { $('cfgs-popup').style.display = 'none'; }
function snapshot() {
  const g = (id) => $(id).value;
  return { sport: g('sport-preset'), n: [g('cfg-name-h'), g('cfg-name-a')], c: [g('cfg-color-h'), g('cfg-color-a')], l: [g('list-h'), g('list-a')], r: [ROSTER.h, ROSTER.a], st: [STAFF.h, STAFF.a], logos: { h: logos.h, a: logos.a },
    dur: getDur(), per: g('period-count'), tm: g('cfg-tm-count'), ex: g('ex-dur'),
    cards: { y: $('chk-yellow').checked, r: $('chk-red').checked, b: $('chk-blue').checked, w: $('chk-white').checked, p: $('chk-prison').checked },
    snd: ['goal', 'start', 'end', 'tm', 'card'].map((k) => g('sel-snd-' + k)), theme, opts: OPTS, spons: SPONS };
}
function saveCfg() {
  const name = $('cfg-save-name').value.trim(); if (!name) { showToast('Donnez un nom à la configuration'); return; }
  const all = readCfgs(); all[name] = snapshot();
  try { localStorage.setItem(CFG_KEY, JSON.stringify(all)); showToast('Configuration « ' + name + ' » enregistrée ✔'); $('cfg-save-name').value = ''; }
  catch (e) { showToast('Espace de stockage plein : retirez des logos ou des configurations'); }
  renderCfgs();
}
function loadCfg(name) {
  const c = readCfgs()[name]; if (!c) return;
  $('sport-preset').value = c.sport; showRules();
  $('cfg-name-h').value = c.n[0]; $('cfg-name-a').value = c.n[1]; $('cfg-color-h').value = c.c[0]; $('cfg-color-a').value = c.c[1];
  $('list-h').value = c.l[0]; $('list-a').value = c.l[1];
  ['h', 'a'].forEach((s, i) => { ROSTER[s] = c.r ? c.r[i] : parseRoster(c.l[i]); STAFF[s] = c.st ? c.st[i] : []; }); renderEditors();
  logos.h = c.logos.h || null; logos.a = c.logos.a || null; showLogoPreview('h'); showLogoPreview('a');
  setDur(c.dur); $('period-count').value = c.per; $('cfg-tm-count').value = c.tm; $('ex-dur').value = c.ex;
  $('chk-yellow').checked = c.cards.y; $('chk-red').checked = c.cards.r; $('chk-blue').checked = c.cards.b; $('chk-white').checked = c.cards.w; $('chk-prison').checked = c.cards.p;
  ['goal', 'start', 'end', 'tm', 'card'].forEach((k, i) => { if (c.snd[i]) $('sel-snd-' + k).value = c.snd[i]; });
  OPTS = Object.assign({}, OPT_DEFAULTS, c.opts || {});
  if (c.spons) { SPONS.logos = c.spons.logos || []; SPONS.texts = c.spons.texts || []; SPONS.intro = c.spons.intro || ''; }
  if (c.theme) setTheme(c.theme);
  refreshOpts(); renderSpons(); closeCfgs(); showToast('Configuration « ' + name + ' » chargée ✔');
}
function delCfg(name) { if (!confirm('Supprimer « ' + name + ' » ?')) return; const all = readCfgs(); delete all[name]; localStorage.setItem(CFG_KEY, JSON.stringify(all)); renderCfgs(); }
function renderCfgs() {
  const box = $('cfg-list'); box.innerHTML = ''; const names = Object.keys(readCfgs());
  if (!names.length) { box.innerHTML = '<div class="cfg-hint">Aucune configuration enregistrée.</div>'; return; }
  names.forEach((n) => {
    const d = document.createElement('div'); d.className = 'cfg-item';
    d.innerHTML = '<span>' + esc(n) + '</span>';
    const a = document.createElement('button'); a.textContent = '📂 Charger'; a.onclick = () => loadCfg(n);
    const b = document.createElement('button'); b.textContent = '🗑'; b.style.background = 'var(--danger)'; b.onclick = () => delCfg(n);
    d.append(a, b); box.appendChild(d);
  });
}

/* ---------------- export ---------------- */
function exportCSV() {
  if (!S) return;
  const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
  const rows = [['Temps', 'Période', 'Équipe', 'Joueur', 'Action', 'Points'].map(q).join(';')];
  S.log.forEach((e) => rows.push([e.time, e.p || 1, S.teams[e.side].name, e.player, e.label, e.rawType === 'SCORE' ? e.val : ''].map(q).join(';')));
  const r = resultOf(); rows.push('', ['Score final', r.sh + ' - ' + r.sa].map(q).join(';'));
  const bl = new Blob(['﻿' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'feuille-de-match.csv'; a.click();
}
function printSheet() {
  if (!S) return;
  const r = resultOf(), st = r.st, w = window.open('', '_blank'); if (!w) { showToast('Autorisez les fenêtres pop-up'); return; }
  const lines = S.log.map((e) => '<tr><td>' + esc(e.time) + '</td><td>' + esc(S.teams[e.side].name) + '</td><td>' + esc(e.player) + '</td><td>' + esc(e.label) + '</td></tr>').join('');
  const ros = (s) => ((S.teams[s].roster || []).map((x) => '<li>' + esc((x.n ? x.n + ' ' : '') + x.name + (x.c ? ' ©' : '') + (x.g ? ' (gardien)' : '') + (x.pos && !x.g ? ' — ' + x.pos : '') + (x.r ? ' [remplaçant]' : '')) + '</li>').join('') || S.teams[s].players.map((p) => '<li>' + esc(p) + '</li>').join('')) + ((S.teams[s].staff || []).length ? '</ul><b>Staff</b><ul>' + S.teams[s].staff.map((q) => '<li>' + esc(q.role + ' : ' + q.name) + '</li>').join('') : '');
  w.document.write('<!doctype html><meta charset="utf-8"><title>Feuille de match</title><style>body{font-family:Arial,sans-serif;margin:24px;color:#111}h1{margin:0}table{border-collapse:collapse;width:100%;margin-top:10px}td,th{border:1px solid #bbb;padding:4px 8px;font-size:13px;text-align:left}.big{font-size:44px;font-weight:800;margin:6px 0}.cols{display:flex;gap:30px}ul{margin:4px 0;padding-left:18px}@media print{button{display:none}}</style>' +
    '<button onclick="print()">🖨 Imprimer / PDF</button><h1>Feuille de match — ' + esc(S.sportLabel) + '</h1><div>' + new Date().toLocaleString('fr-FR') + '</div>' +
    '<div class="big">' + esc(S.teams.h.name) + ' ' + r.sh + ' - ' + r.sa + ' ' + esc(S.teams.a.name) + '</div>' +
    (r.tab ? '<div>Tirs au but : ' + r.tab[0] + ' - ' + r.tab[1] + '</div>' : '') +
    (st.per.length > 1 ? '<div>' + st.per.map((p, i) => Live.shortWord(Live.periodWord(S.sport)) + (i + 1) + ' ' + p.h + '-' + p.a).join(' · ') + '</div>' : '') +
    '<div class="cols"><div><h3>' + esc(S.teams.h.name) + '</h3><ul>' + ros('h') + '</ul></div><div><h3>' + esc(S.teams.a.name) + '</h3><ul>' + ros('a') + '</ul></div></div>' +
    '<h3>Historique</h3><table><tr><th>Temps</th><th>Équipe</th><th>Joueur</th><th>Action</th></tr>' + lines + '</table>');
  w.document.close();
}

/* ---------------- 2e animateur, secours, raccourcis ---------------- */
function handleCmd(c) {
  if (!S || !S.active) return;
  if (c.type === 'foul') addFoul(c.side, c.delta);
  else if (c.type === 'poss') setPoss(c.side);
  else if (c.type === 'addtime') addTimeMin(c.delta);
  else if (c.type === 'msg' && c.text) sendMsg(c.text);
}
function copyAide() {
  const u = location.origin + '/aide';
  navigator.clipboard.writeText(u).then(() => showToast('Lien du 2e animateur copié ✔')).catch(() => showToast(u));
}
function pickState(srv) {
  let loc = null; try { loc = JSON.parse(localStorage.getItem('arena_state')); } catch (e) {}
  if (loc && loc.S && loc.S.active && (!srv || loc.t > (srv.updated || 0) + 2000)) {
    if (confirm('Un match plus récent a été retrouvé sur cet ordinateur (copie de secours). Le restaurer ?')) {
      setTimeout(() => { if (S && S.active) commit(); }, 1500);
      return loc.S;
    }
  }
  return srv;
}
/* ---------------- raccourcis clavier personnalisables ---------------- */
const goalFn = (side) => () => { const p = (SPORTS[S.sport] || SPORTS.handball).pts[0]; act(side, 'SCORE', p.v, p.l); };
const KEY_ACTIONS = [
  { id: 'timer', l: 'Démarrer / pause du chrono', d: 'Espace', f: () => toggleTimer() },
  { id: 'goalH', l: 'Point / but domicile', d: '1', f: goalFn('h') },
  { id: 'goalA', l: 'Point / but extérieur', d: '2', f: goalFn('a') },
  { id: 'foulH', l: 'Faute domicile', d: '3', f: () => addFoul('h', 1) },
  { id: 'foulA', l: 'Faute extérieur', d: '4', f: () => addFoul('a', 1) },
  { id: 'tmH', l: 'Temps mort domicile', d: 'T', f: () => startTimeout('h') },
  { id: 'tmA', l: 'Temps mort extérieur', d: 'Y', f: () => startTimeout('a') },
  { id: 'next', l: 'Période suivante', d: 'N', f: () => nextPeriod() },
  { id: 'undo', l: 'Annuler la dernière action', d: 'U', f: () => undoLastEvent() },
  { id: 'poss', l: 'Possession / service (alterner)', d: 'P', f: () => setPoss(S.poss === 'h' ? 'a' : 'h') },
  { id: 'cm1', l: 'Chrono −1 s', d: '←', f: () => adjClock(-1) },
  { id: 'cp1', l: 'Chrono +1 s', d: '→', f: () => adjClock(1) },
  { id: 'cm10', l: 'Chrono −10 s', d: 'Maj+←', f: () => adjClock(-10) },
  { id: 'cp10', l: 'Chrono +10 s', d: 'Maj+→', f: () => adjClock(10) },
  { id: 'lineup', l: 'Afficher les compos', d: 'L', f: () => showLineup() },
  { id: 'table', l: 'Afficher le classement', d: 'C', f: () => showTable() },
  { id: 'closeov', l: 'Fermer le panneau affiché', d: 'X', f: () => closeOv() },
  { id: 'opts', l: 'Options en direct', d: 'O', f: () => openOpts() },
  { id: 'help', l: 'Ouvrir ces raccourcis', d: '?', f: () => openHelp() },
];
let KEYS = {};
function loadKeys() {
  let saved = {}; try { saved = JSON.parse(localStorage.getItem('arena_keys') || '{}'); } catch (e) {}
  KEYS = {}; KEY_ACTIONS.forEach((a) => { KEYS[a.id] = Object.prototype.hasOwnProperty.call(saved, a.id) ? saved[a.id] : a.d; });
}
function saveKeys() { try { localStorage.setItem('arena_keys', JSON.stringify(KEYS)); } catch (e) {} }
const KEY_NAMES = { ' ': 'Espace', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Enter: 'Entrée', Tab: 'Tab' };
function combo(e) {
  let k = e.key; if (['Shift', 'Control', 'Alt', 'Meta'].includes(k)) return '';
  k = KEY_NAMES[k] || (k.length === 1 ? k.toUpperCase() : k);
  return (e.shiftKey && !/^[?!:;,.\/]$|^\d$/.test(k) ? 'Maj+' : '') + k;
}
let capturing = null;
function renderKeys() {
  const box = $('keys-list'); if (!box) return;
  box.innerHTML = '';
  KEY_ACTIONS.forEach((a) => {
    const row = document.createElement('div'); row.className = 'key-row';
    const lab = document.createElement('span'); lab.textContent = a.l;
    const btn = document.createElement('button'); btn.className = 'key-btn' + (capturing === a.id ? ' wait' : '');
    btn.textContent = capturing === a.id ? 'Appuyez sur une touche…' : (KEYS[a.id] || '— aucune —');
    btn.onclick = () => { capturing = capturing === a.id ? null : a.id; renderKeys(); };
    row.append(lab, btn); box.appendChild(row);
  });
}
function resetKeys() { KEYS = {}; KEY_ACTIONS.forEach((a) => { KEYS[a.id] = a.d; }); saveKeys(); capturing = null; renderKeys(); }
function openHelp() { loadKeys(); capturing = null; renderKeys(); $('help-popup').style.display = 'flex'; }
loadKeys();
document.addEventListener('keydown', (e) => {
  // capture d'une nouvelle touche
  if (capturing && $('help-popup').style.display === 'flex') {
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { capturing = null; renderKeys(); return; }
    const c = (e.key === 'Backspace' || e.key === 'Delete') ? '' : combo(e); if (c === '' && e.key !== 'Backspace' && e.key !== 'Delete') return;
    if (c) KEY_ACTIONS.forEach((a) => { if (a.id !== capturing && KEYS[a.id] === c) KEYS[a.id] = ''; });   // une touche = une seule action
    KEYS[capturing] = c; capturing = null; saveKeys(); renderKeys(); return;
  }
  if (!S || !S.active || $('match-screen').style.display === 'none' || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target; if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName)) return;
  if (document.querySelector('.popup[style*="flex"]')) { if (e.key === 'Escape') document.querySelectorAll('.popup').forEach((p) => { p.style.display = 'none'; }); return; }
  const c = combo(e); if (!c) return;
  const a = KEY_ACTIONS.find((x) => KEYS[x.id] && KEYS[x.id] === c);
  if (a) { e.preventDefault(); a.f(); }
}, true);

window.addEventListener('load', () => { refreshOpts(); renderSpons(); renderTour(); });


/* ---------------- éditeur de compos (poste, capitaine, gardien, remplaçant, staff) ---------------- */
const POSITIONS = {
  _: ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'],
  handball: ['Gardien', 'Ailier gauche', 'Arrière gauche', 'Demi-centre', 'Pivot', 'Arrière droit', 'Ailier droit'],
  basket: ['Meneur', 'Arrière', 'Ailier', 'Ailier fort', 'Pivot'], basket3x3: ['Meneur', 'Arrière', 'Ailier', 'Pivot'],
  rugby: ['Pilier', 'Talonneur', '2e ligne', '3e ligne', 'Demi de mêlée', 'Ouvreur', 'Centre', 'Ailier', 'Arrière'],
  rugby7: ['Avant', 'Demi de mêlée', 'Ouvreur', 'Trois-quarts'], rugby13: ['Pilier', 'Talonneur', '2e ligne', '3e ligne', 'Demi', 'Centre', 'Ailier', 'Arrière'],
  volley: ['Passeur', 'Pointu', 'Réceptionneur-attaquant', 'Central', 'Libéro'], beachvolley: ['Joueur'],
  foot_us: ['Quarterback', 'Running back', 'Receveur', 'Ailier rapproché', 'Ligne offensive', 'Ligne défensive', 'Linebacker', 'Défenseur', 'Botteur'],
  hockey: ['Gardien', 'Défenseur', 'Attaquant'], waterpolo: ['Gardien', 'Ailier', 'Centre', 'Défenseur', 'Pointe'],
  netball: ['GS', 'GA', 'WA', 'C', 'WD', 'GD', 'GK'], baseball: ['Lanceur', 'Receveur', '1re base', '2e base', '3e base', 'Arrêt-court', 'Champ gauche', 'Champ centre', 'Champ droit'],
};
const GK_SPORTS = ['football', 'foot7', 'futsal', 'handball', 'hockey', 'hockey_gazon', 'roller_hockey', 'waterpolo', 'floorball', 'lacrosse', 'gaelic', 'hurling', 'ultimate_none', 'netball_none'];
const STAFF_ROLES = ['Entraîneur', 'Entraîneur adjoint', 'Coach', 'Préparateur physique', 'Kiné', 'Médecin', 'Délégué', 'Manager', 'Autre'];
const ROSTER = { h: [], a: [] }, STAFF = { h: [], a: [] };
(function initRoster() { ['h', 'a'].forEach((s) => { ROSTER[s] = parseRoster($('list-' + s).value); }); })();
const posList = () => POSITIONS[$('sport-preset').value] || POSITIONS._;
const hasGK = () => GK_SPORTS.includes($('sport-preset').value);
function syncList(side) { $('list-' + side).value = ROSTER[side].map((r) => (r.n ? r.n + ' ' : '') + r.name + (r.c ? ' (C)' : '') + (r.g ? ' (G)' : '') + (r.r ? ' (R)' : '')).join('\n'); }
function renderEditors() { ['h', 'a'].forEach(renderEditor); }
function renderEditor(side) {
  const box = $('rost-' + side); if (!box) return;
  const gk = hasGK(), pos = posList();
  box.closest('.cfg-team').classList.toggle('no-gk', !gk);
  box.innerHTML = '';
  ROSTER[side].forEach((r, i) => {
    const row = document.createElement('div'); row.className = 'rost-row' + (r.r ? ' sub' : '');
    const num = document.createElement('input'); num.type = 'text'; num.maxLength = 3; num.value = r.n || ''; num.placeholder = '#'; num.oninput = () => { r.n = num.value.replace(/\D/g, ''); syncList(side); };
    const nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 30; nm.value = r.name; nm.placeholder = 'Nom'; nm.oninput = () => { r.name = nm.value; syncList(side); };
    const ps = document.createElement('select'); ps.innerHTML = '<option value="">—</option>' + pos.map((p) => '<option>' + esc(p) + '</option>').join('') + (r.pos && !pos.includes(r.pos) ? '<option>' + esc(r.pos) + '</option>' : ''); ps.value = r.pos || '';
    ps.onchange = () => { r.pos = ps.value; if (gk && r.pos === 'Gardien') r.g = true; renderEditor(side); syncList(side); };
    const chk = (key, title, cls, onchg) => { const c = document.createElement('input'); c.type = 'checkbox'; c.checked = !!r[key]; c.title = title; if (cls) c.className = cls; c.onchange = () => { r[key] = c.checked; if (onchg) onchg(); syncList(side); }; return c; };
    const cap = chk('c', 'Capitaine', '', () => { if (r.c) ROSTER[side].forEach((o) => { if (o !== r) o.c = false; }); renderEditor(side); });
    const gar = chk('g', 'Gardien', 'gk-cell', () => { if (r.g && !r.pos) r.pos = 'Gardien'; renderEditor(side); });
    const sub = chk('r', 'Remplaçant', '', () => renderEditor(side));
    const del = document.createElement('button'); del.textContent = '✕'; del.title = 'Retirer'; del.onclick = () => { ROSTER[side].splice(i, 1); renderEditor(side); syncList(side); };
    row.append(num, nm, ps, cap, gar, sub, del);
    box.appendChild(row);
  });
  const st = $('staff-' + side); st.innerHTML = '';
  STAFF[side].forEach((q, i) => {
    const row = document.createElement('div'); row.className = 'staff-row';
    const rs = document.createElement('select'); rs.innerHTML = STAFF_ROLES.map((x) => '<option>' + esc(x) + '</option>').join(''); rs.value = q.role; rs.onchange = () => { q.role = rs.value; };
    const nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 30; nm.value = q.name; nm.placeholder = 'Nom'; nm.oninput = () => { q.name = nm.value; };
    const del = document.createElement('button'); del.textContent = '✕'; del.onclick = () => { STAFF[side].splice(i, 1); renderEditor(side); };
    row.append(rs, nm, del); st.appendChild(row);
  });
  syncList(side);
}
function addPlayer(side) {
  ROSTER[side].push({ n: '', name: '', pos: '', c: false, g: false, r: false }); renderEditor(side);
  const rows = $('rost-' + side).querySelectorAll('.rost-row'); const last = rows[rows.length - 1]; if (last) { last.scrollIntoView({ block: 'nearest' }); last.querySelectorAll('input')[1].focus(); }
}
function addStaff(side) { STAFF[side].push({ role: 'Entraîneur', name: '' }); renderEditor(side); const l = $('staff-' + side).querySelectorAll('input'); if (l.length) l[l.length - 1].focus(); }
function pasteRoster(side) {
  const t = prompt('Collez la liste (1 joueur par ligne).\nEx :  10 Dupont (C)   |   1 Martin (G)   |   14 Petit (R)', '');
  if (t === null) return;
  const add = parseRoster(t); if (!add.length) return;
  ROSTER[side] = ROSTER[side].filter((r) => r.name.trim() && !/^(Joueur|Adversaire) \d+$/.test(r.name)).concat(add);
  renderEditor(side);
}
window.addEventListener('load', renderEditors);
