'use strict';
/**
 * Arena Live — serveur sans dépendance (Node >= 18).
 *
 *  /          page publique (spectateurs, via QR code)
 *  /ecran     écran de projection (2e écran de l'animateur)
 *  /admin     console de l'animateur (protégée par ADMIN_PIN)
 *  /health    sonde de santé
 *
 * Le temps réel passe par Server-Sent Events (/api/stream).
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ADMIN_PIN = process.env.ADMIN_PIN || '1234';
const ASSIST_PIN = process.env.ASSIST_PIN || ''; // 2e animateur (facultatif) : sinon le PIN principal est demandé
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'state.json');
const PUBLIC_DIR = __dirname; // tous les fichiers sont dans le même dossier
const KEEPALIVE_MS = 10 * 60 * 1000; // Render free s'endort après 15 min sans requête
const SELF_URL = process.env.RENDER_EXTERNAL_URL || process.env.SELF_URL || '';

if (ADMIN_PIN === '1234') {
  console.warn('⚠️  ADMIN_PIN par défaut (1234) : définissez la variable ADMIN_PIN en production.');
}

let state = null;
let rev = 0;
const clients = new Map(); // res -> rôle ('spectator' | 'ecran' | 'admin' | 'aide')
let votes = { id: null, counts: [], voters: new Set() }; // sondage du public
const Tour = require('./tour.js');
let preds = { tour: null, users: new Map() }; // pronostics : tid -> { name, picks:{matchId:'h'|'d'|'a'} }
let predsCache = null;

try {
  const saved = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  state = saved.state || null;
  rev = saved.rev || 0;
} catch (_) { /* premier démarrage */ }

/* ---------- utilitaires ---------- */
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest();
const pinOk = (req) => crypto.timingSafeEqual(sha(req.headers['x-pin'] || ''), sha(ADMIN_PIN));

const json = (res, code, obj) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
};

const rates = new Map();
function rateOk(key, max, windowMs) {
  const now = Date.now(); let r = rates.get(key);
  if (!r || now > r.t + windowMs) { r = { n: 0, t: now }; rates.set(key, r); }
  r.n++;
  if (rates.size > 5000) for (const [k, v] of rates) if (now > v.t + windowMs) rates.delete(k);
  return r.n <= max;
}
// anti brute-force sur le PIN
const fails = new Map();
const FAIL_WINDOW = 10 * 60 * 1000;
function auth(req, res) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  let f = fails.get(ip);
  if (f && Date.now() > f.t + FAIL_WINDOW) { fails.delete(ip); f = null; }
  if (f && f.n >= 10) { json(res, 429, { error: 'Trop de tentatives, réessayez plus tard.' }); return false; }
  if (pinOk(req)) { fails.delete(ip); return true; }
  f = f || { n: 0, t: 0 };
  f.n++; f.t = Date.now(); fails.set(ip, f);
  json(res, 401, { error: 'PIN incorrect' });
  return false;
}

function readBody(req, limit = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(new Error('Corps trop gros')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

/* ---------- diffusion ---------- */
const viewerCount = () => { let n = 0; for (const r of clients.values()) if (r === 'spectator') n++; return n; };
const votesOut = () => ({ id: votes.id, counts: votes.counts });
/* pronostics : classement (top 10) + répartition des choix par match, recalculés seulement quand quelque chose change */
function predsOut() {
  const t = state && state.tour;
  if (!t || !t.pred || !t.pred.on && !t.pred.show) return null;
  if (predsCache) return predsCache;
  const byId = {}; (t.matches || []).forEach((m) => { byId[m.id] = m; });
  const counts = {}, board = [];
  for (const u of preds.users.values()) {
    let pts = 0, ok = 0, n = 0;
    for (const id of Object.keys(u.picks)) {
      const m = byId[id]; if (!m) continue;
      const c = counts[id] || (counts[id] = [0, 0, 0]); c[u.picks[id] === 'h' ? 0 : u.picks[id] === 'd' ? 1 : 2]++;
      if (m.done && !m.bye) { n++; if (Tour.outcome(m) === u.picks[id]) { ok++; pts += 3; } }
    }
    board.push({ n: u.name, p: pts, c: ok, t: n });
  }
  board.sort((a, b) => b.p - a.p || b.c - a.c || a.n.localeCompare(b.n));
  predsCache = { board: board.slice(0, 10), counts, players: preds.users.size };
  return predsCache;
}
const payload = () => JSON.stringify({ state, rev, now: Date.now(), viewers: viewerCount(), votes: votesOut(), preds: predsOut() });
let voteTimer = null;
function scheduleVotes() { if (voteTimer) return; voteTimer = setTimeout(() => { voteTimer = null; broadcast(); }, 700); }
function broadcast() {
  const msg = 'data: ' + payload() + '\n\n';
  for (const c of clients.keys()) c.write(msg);
}
// Nombre de spectateurs : message léger, groupé (évite une rafale quand tout le monde scanne en même temps)
let viewersTimer = null;
function scheduleViewers() {
  if (viewersTimer) return;
  viewersTimer = setTimeout(() => {
    viewersTimer = null;
    const msg = 'event: viewers\ndata: ' + viewerCount() + '\n\n';
    for (const c of clients.keys()) c.write(msg);
  }, 1500);
}
// Re-synchronise l'horloge des clients et garde les connexions ouvertes
setInterval(() => { if (clients.size) broadcast(); }, 20000).unref();

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
      fs.writeFileSync(DATA_FILE, JSON.stringify({ state, rev }));
    } catch (_) { /* disque éphémère : on ignore */ }
  }, 500);
}

/* ---------- maintien en éveil tant que le panneau est allumé ---------- */
let keepTimer = null;
function updateKeepAlive() {
  const wanted = !!(state && state.active);
  if (wanted && !keepTimer && SELF_URL) {
    keepTimer = setInterval(() => { fetch(SELF_URL.replace(/\/$/, '') + '/health').catch(() => {}); }, KEEPALIVE_MS);
    console.log('Keep-alive activé (panneau allumé)');
  } else if (!wanted && keepTimer) {
    clearInterval(keepTimer); keepTimer = null;
    console.log('Keep-alive coupé (panneau éteint) : le service pourra se mettre en veille');
  }
}
updateKeepAlive();

/* ---------- fichiers statiques ---------- */
const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/ecran': ['ecran.html', 'text/html; charset=utf-8'],
  '/admin': ['admin.html', 'text/html; charset=utf-8'],
  '/live.js': ['live.js', 'application/javascript; charset=utf-8'],
  '/board.css': ['board.css', 'text/css; charset=utf-8'],
  '/theme.css': ['theme.css', 'text/css; charset=utf-8'],
  '/aide': ['aide.html', 'text/html; charset=utf-8'],
  '/admin-extra.js': ['admin-extra.js', 'application/javascript; charset=utf-8'],
  '/tour.js': ['tour.js', 'application/javascript; charset=utf-8'],
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const p = url.pathname.replace(/\/+$/, '') || '/';
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'same-origin');

  try {
    if (req.method === 'GET' && p === '/health') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok'); }

    if (req.method === 'GET' && p === '/api/state') return json(res, 200, { state, rev, now: Date.now() });

    if (req.method === 'GET' && p === '/api/stream') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write('retry: 2000\n\n');
      res.write('data: ' + payload() + '\n\n');
      const r = url.searchParams.get('role');
      clients.set(res, r === 'admin' || r === 'ecran' || r === 'aide' ? r : 'spectator');
      scheduleViewers();
      req.on('close', () => { clients.delete(res); scheduleViewers(); });
      return;
    }

    if (req.method === 'POST' && p === '/api/login') { if (!auth(req, res)) return; return json(res, 200, { ok: true }); }
    if (req.method === 'POST' && p === '/api/ping') { if (!auth(req, res)) return; res.writeHead(204); return res.end(); }

    if (req.method === 'POST' && p === '/api/vote') {
      let b; try { b = JSON.parse(await readBody(req, 2048)); } catch (_) { return json(res, 400, { error: 'JSON invalide' }); }
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if (!rateOk('vote:' + ip, 40, 60000)) return json(res, 429, { error: 'Trop de votes' });
      const poll = state && state.poll;
      if (!poll || !poll.open || String(poll.id) !== String(b.poll) || String(poll.id) !== votes.id) return json(res, 409, { error: 'Sondage fermé' });
      const opt = parseInt(b.opt, 10), t = String(b.tid || '').slice(0, 40);
      if (!(opt >= 0 && opt < votes.counts.length) || !t) return json(res, 400, { error: 'Vote invalide' });
      if (votes.voters.has(t) || votes.voters.size >= 20000) return json(res, 200, { ok: true, dup: true });
      votes.voters.add(t); votes.counts[opt]++; scheduleVotes();
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && p === '/api/pred') {
      let b; try { b = JSON.parse(await readBody(req, 2048)); } catch (_) { return json(res, 400, { error: 'JSON invalide' }); }
      const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
      if (!rateOk('pred:' + ip, 120, 60000)) return json(res, 429, { error: 'Trop de pronostics' });
      const t = state && state.tour;
      if (!t || !t.pred || !t.pred.on) return json(res, 409, { error: 'Pronostics fermés' });
      const m = (t.matches || []).find((x) => x.id === String(b.mid));
      const tid = String(b.tid || '').slice(0, 40), pick = String(b.pick);
      if (!m || !tid || m.done || m.live || t.cur === m.id || !m.h || !m.a) return json(res, 409, { error: 'Match fermé aux pronostics' });
      if (!(pick === 'h' || pick === 'a' || (pick === 'd' && !m.nd))) return json(res, 400, { error: 'Choix invalide' });
      if (preds.tour !== t.id) preds = { tour: t.id, users: new Map() };
      let u = preds.users.get(tid);
      if (!u) { if (preds.users.size >= 5000) return json(res, 429, { error: 'Complet' }); u = { name: 'Anonyme', picks: {} }; preds.users.set(tid, u); }
      const nm = String(b.name || '').replace(/[<>&"'\u0000-\u001f]/g, '').trim().slice(0, 16); if (nm) u.name = nm;
      u.picks[m.id] = pick; predsCache = null; scheduleVotes();
      return json(res, 200, { ok: true });
    }

    if (req.method === 'POST' && p === '/api/assist') {
      const given = String(req.headers['x-pin'] || '');
      const okPin = (ASSIST_PIN && crypto.timingSafeEqual(sha(given), sha(ASSIST_PIN))) || pinOk(req);
      if (!okPin) {
        if (!rateOk('assist-fail:' + (req.socket.remoteAddress || ''), 10, FAIL_WINDOW)) return json(res, 429, { error: 'Trop de tentatives' });
        return json(res, 401, { error: 'PIN incorrect' });
      }
      if (url.searchParams.get('check')) return json(res, 200, { ok: true });
      let b; try { b = JSON.parse(await readBody(req, 4096)); } catch (_) { return json(res, 400, { error: 'JSON invalide' }); }
      const allowed = { foul: 1, poss: 1, addtime: 1, msg: 1 };
      if (!allowed[b.type]) return json(res, 400, { error: 'Commande inconnue' });
      const cmd = { type: b.type, side: b.side === 'a' ? 'a' : 'h', delta: b.delta === -1 ? -1 : 1, text: String(b.text || '').slice(0, 40), min: Math.max(0, Math.min(30, parseInt(b.min, 10) || 0)) };
      let n = 0; const msg = 'event: cmd\ndata: ' + JSON.stringify(cmd) + '\n\n';
      for (const [c, role] of clients) if (role === 'admin') { c.write(msg); n++; }
      return n ? json(res, 200, { ok: true }) : json(res, 503, { error: "L'animateur principal n'est pas connecté" });
    }

    if (req.method === 'POST' && p === '/api/state') {
      if (!auth(req, res)) return;
      let body;
      try { body = JSON.parse(await readBody(req)); } catch (_) { return json(res, 400, { error: 'JSON invalide' }); }
      const s = body && body.state;
      if (!s || typeof s !== 'object' || Array.isArray(s) || !s.teams || !s.score || !s.clock) {
        return json(res, 400, { error: 'État invalide' });
      }
      const pid = s.poll && s.poll.id ? String(s.poll.id) : null;
      if (pid !== votes.id) votes = { id: pid, counts: pid ? new Array(Math.min(8, (s.poll.opts || []).length)).fill(0) : [], voters: new Set() };
      if (!s.tour || (preds.tour && preds.tour !== s.tour.id)) preds = { tour: s.tour ? s.tour.id : null, users: new Map() };
      predsCache = null;
      state = s; rev++;
      broadcast(); save(); updateKeepAlive();
      return json(res, 200, { ok: true, rev });
    }

    if (req.method === 'GET' && STATIC[p]) {
      const [file, type] = STATIC[p];
      const headers = { 'Content-Type': type, 'Cache-Control': 'no-cache' };
      if (p === '/admin' || p === '/aide') { headers['Cache-Control'] = 'no-store'; headers['X-Robots-Tag'] = 'noindex'; }
      return fs.readFile(path.join(PUBLIC_DIR, file), (err, data) => {
        if (err) { res.writeHead(404); return res.end('Not found'); }
        res.writeHead(200, headers); res.end(data);
      });
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: 'Erreur serveur' });
  }
});

server.listen(PORT, () => console.log(`Arena Live sur http://localhost:${PORT}  (admin : /admin)`));

process.on('SIGTERM', () => { server.close(() => process.exit(0)); setTimeout(() => process.exit(0), 3000).unref(); });
