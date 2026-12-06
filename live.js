/* Code partagé : temps serveur, SSE, rendu du tableau, sons, QR code */
(function (global) {
  'use strict';

  const AUDIO_LIB = {
    sifflet_long: 'https://assets.mixkit.co/active_storage/sfx/2569/2569-preview.mp3',
    sifflet_court: 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3',
    sifflet_triple: 'https://assets.mixkit.co/active_storage/sfx/2570/2570-preview.mp3',
    buzzer_stade: 'https://assets.mixkit.co/active_storage/sfx/1008/1008-preview.mp3',
    buzzer_court: 'https://assets.mixkit.co/active_storage/sfx/1009/1009-preview.mp3',
    buzzer_hockey: 'https://assets.mixkit.co/active_storage/sfx/1010/1010-preview.mp3',
    air_horn: 'https://assets.mixkit.co/active_storage/sfx/2017/2017-preview.mp3',
    air_horn_triple: 'https://assets.mixkit.co/active_storage/sfx/2018/2018-preview.mp3',
    goal_modern: 'https://assets.mixkit.co/active_storage/sfx/2012/2012-preview.mp3',
    goal_stadium: 'https://assets.mixkit.co/active_storage/sfx/2013/2013-preview.mp3',
    fanfare_succes: 'https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3',
    faute_ding: 'https://assets.mixkit.co/active_storage/sfx/2653/2653-preview.mp3',
    faute_buzz: 'https://assets.mixkit.co/active_storage/sfx/1003/1003-preview.mp3',
    basket_swish: 'https://assets.mixkit.co/active_storage/sfx/2101/2101-preview.mp3',
    impact_sec: 'https://assets.mixkit.co/active_storage/sfx/2610/2610-preview.mp3',
    cloche_boxe: 'https://assets.mixkit.co/active_storage/sfx/1012/1012-preview.mp3',
    alerte_tm: 'https://assets.mixkit.co/active_storage/sfx/1005/1005-preview.mp3',
    whoosh_rapide: 'https://assets.mixkit.co/active_storage/sfx/2590/2590-preview.mp3',
    magic_bling: 'https://assets.mixkit.co/active_storage/sfx/2015/2015-preview.mp3',
    drum_roll: 'https://assets.mixkit.co/active_storage/sfx/2615/2615-preview.mp3',
    applause_short: 'https://assets.mixkit.co/active_storage/sfx/2630/2630-preview.mp3',
    cheer_crowd: 'https://assets.mixkit.co/active_storage/sfx/2635/2635-preview.mp3',
    danger_alarm: 'https://assets.mixkit.co/active_storage/sfx/1001/1001-preview.mp3',
    laser_shot: 'https://assets.mixkit.co/active_storage/sfx/2580/2580-preview.mp3',
    cyber_ding: 'https://assets.mixkit.co/active_storage/sfx/2000/2000-preview.mp3',
    sci_fi_alert: 'https://assets.mixkit.co/active_storage/sfx/1004/1004-preview.mp3',
    metal_hit: 'https://assets.mixkit.co/active_storage/sfx/2612/2612-preview.mp3',
    game_over: 'https://assets.mixkit.co/active_storage/sfx/2010/2010-preview.mp3',
    level_up: 'https://assets.mixkit.co/active_storage/sfx/2011/2011-preview.mp3',
    notification: 'https://assets.mixkit.co/active_storage/sfx/2005/2005-preview.mp3',
  };


  /* ---- bibliothèque de sons synthétisés (aucun fichier à charger, marche partout) ---- */
  const N = { C4:261.63, D4:293.66, E4:329.63, F4:349.23, G4:392, A4:440, B4:493.88, C5:523.25, D5:587.33, E5:659.25, F5:698.46, G5:783.99, A5:880, B5:987.77, C6:1046.5, E6:1318.51, G6:1567.98 };
  const T = (t, d, type, f, g, o) => Object.assign({ t, d, type, f, g }, o || {});
  const NS = (t, d, f, g, o) => Object.assign({ t, d, type: 'noise', f, g }, o || {});
  const WH = (t, d, f) => T(t, d, 'sine', f, 0.35, { trem: 34, vib: [6, 45], sus: 0.85 });
  const melody = (type, notes, start, step, d, g, o) => notes.map((n, i) => T(start + i * step, d, type, N[n], g, o));
  const rep = (n, every, fn) => Array.from({ length: n }, (_, i) => fn(i * every, i));
  const rnd = (i) => { const x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); };
  const horn = (t, d) => [220, 277, 330].map((f) => T(t, d, 'sawtooth', f, 0.16, { sus: 0.9 }));
  const crowd = (t, d, g) => NS(t, d, 900, g, { f1: 1800, q: 0.7, sus: 0.7 });
  const bell = (t, f, d) => [T(t, d, 'sine', f, 0.25, { sus: 0.05 }), T(t, d * 0.8, 'sine', f * 1.5, 0.13, { sus: 0.05 }), T(t, d * 0.55, 'sine', f * 2, 0.09, { sus: 0.05 })];

  const SYNTH = {};
  const def = (key, label, cat, steps) => { SYNTH[key] = { label, cat, steps: [].concat.apply([], steps) }; };

  const C1 = 'Sifflets';
  def('sifflet_arbitre', "Sifflet d'arbitre (long)", C1, [WH(0, 1.0, 2900)]);
  def('sifflet_court_s', 'Sifflet court', C1, [WH(0, 0.28, 2900)]);
  def('sifflet_double', 'Double sifflet', C1, [WH(0, 0.22, 2900), WH(0.32, 0.22, 2900)]);
  def('sifflet_triple_s', 'Triple sifflet', C1, [0, 0.3, 0.6].map((t) => WH(t, 0.22, 2900)));
  def('sifflet_aigu', 'Sifflet aigu', C1, [WH(0, 0.8, 3600)]);
  def('sifflet_grave', 'Sifflet grave', C1, [WH(0, 0.9, 2200)]);
  def('sifflet_trille', 'Sifflet à trille', C1, [T(0, 0.9, 'sine', 2900, 0.35, { trem: 34, vib: [14, 260], sus: 0.85 })]);
  def('sifflet_montant', 'Sifflet montant', C1, [T(0, 0.7, 'sine', 2000, 0.35, { f1: 3400, trem: 34, sus: 0.85 })]);

  const C2 = 'Klaxons & buzzers';
  def('buzzer_salle', 'Buzzer de salle', C2, [T(0, 1.2, 'sawtooth', 120, 0.28, { sus: 0.9 }), T(0, 1.2, 'square', 123, 0.18, { sus: 0.9 })]);
  def('buzzer_court_s', 'Buzzer court', C2, [T(0, 0.4, 'sawtooth', 160, 0.3, { sus: 0.85 })]);
  def('buzzer_basket', 'Buzzer basket', C2, [T(0, 1.0, 'sawtooth', 380, 0.25, { sus: 0.9 }), T(0, 1.0, 'square', 190, 0.2, { sus: 0.9 })]);
  def('klaxon_stade', 'Klaxon de stade', C2, [horn(0, 1.3)]);
  def('klaxon_double', 'Klaxon double', C2, [horn(0, 0.5), horn(0.65, 0.5)]);
  def('klaxon_triple', 'Klaxon triple', C2, [0, 0.45, 0.9].map((t) => horn(t, 0.35)));
  def('corne_brume', 'Corne de brume', C2, [T(0, 2, 'sawtooth', 98, 0.28, { sus: 0.9 }), T(0, 2, 'sawtooth', 147, 0.2, { sus: 0.9 })]);
  def('sirene_montante', 'Sirène montante', C2, [T(0, 1.2, 'sawtooth', 400, 0.2, { f1: 1000, sus: 0.9 })]);
  def('sirene_police', 'Sirène deux tons', C2, [0, 0.45, 0.9, 1.35].map((t, i) => T(t, 0.42, 'square', i % 2 ? 700 : 950, 0.16, { sus: 0.9 })));

  const C3 = 'Buts & célébrations';
  def('but_classique', 'But classique', C3, [melody('square', ['C5', 'E5', 'G5', 'C6'], 0, 0.12, 0.18, 0.18), [T(0.5, 0.9, 'square', N.C6, 0.14, { sus: 0.8 }), crowd(0.3, 1.6, 0.22)]]);
  def('but_stade', 'But en tribune', C3, [horn(0, 0.9), [crowd(0.1, 2.2, 0.3)]]);
  def('but_corne', 'But klaxon + foule', C3, [horn(0, 0.4), horn(0.5, 1.0), [crowd(0.2, 2, 0.25)]]);
  def('but_tada', 'Ta-da !', C3, [[T(0, 0.18, 'triangle', N.C5, 0.25), T(0.18, 0.18, 'triangle', N.G5, 0.25), T(0.36, 1.0, 'triangle', N.C6, 0.28, { sus: 0.5 }), T(0.36, 1.0, 'triangle', N.E6, 0.2, { sus: 0.5 }), T(0.36, 1.0, 'triangle', N.G6, 0.15, { sus: 0.5 })]]);
  def('but_arcade', 'But arcade', C3, [melody('square', ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], 0, 0.07, 0.1, 0.15)]);
  def('but_sirene', 'But sirène + foule', C3, [[T(0, 0.5, 'sawtooth', 500, 0.18, { f1: 1200 }), T(0.5, 0.5, 'sawtooth', 1200, 0.18, { f1: 500 }), crowd(0.3, 1.8, 0.25)]]);
  def('foule_cheer', 'Foule en délire', C3, [[crowd(0, 2.4, 0.35), NS(0, 2.4, 2500, 0.08, { q: 0.5 })]]);
  def('applaudissements', 'Applaudissements', C3, [rep(42, 0.055, (t, i) => NS(t + rnd(i) * 0.03, 0.05, 1800 + rnd(i + 3) * 2500, 0.12 + rnd(i + 7) * 0.1, { q: 0.8, sus: 0.3 }))]);
  def('charge', 'Charge !', C3, [melody('square', ['G4', 'C5', 'E5', 'G5'], 0, 0.18, 0.16, 0.2), [T(0.72, 0.6, 'square', N.G5, 0.2, { sus: 0.8 })]]);

  const C4 = 'Alertes & sanctions';
  def('carton_ding', 'Ding (sanction)', C4, [[T(0, 0.7, 'sine', 1320, 0.3, { sus: 0.1 }), T(0, 0.7, 'sine', 1980, 0.12, { sus: 0.1 })]]);
  def('carton_buzz', 'Buzz double', C4, [[T(0, 0.22, 'square', 110, 0.25, { sus: 0.9 }), T(0.3, 0.22, 'square', 110, 0.25, { sus: 0.9 })]]);
  def('alerte_triple', 'Triple bip', C4, [[0, 0.18, 0.36].map((t) => T(t, 0.12, 'square', 1000, 0.18, { sus: 0.9 }))]);
  def('alarme', 'Alarme', C4, [[0, 0.25, 0.5, 0.75, 1.0, 1.25].map((t, i) => T(t, 0.22, 'square', i % 2 ? 800 : 1100, 0.15, { sus: 0.9 }))]);
  def('erreur', 'Erreur', C4, [[T(0, 0.5, 'sawtooth', 300, 0.25, { f1: 120, sus: 0.7 })]]);
  def('gong', 'Gong', C4, [[T(0, 2.6, 'sine', 110, 0.35, { sus: 0.05 }), T(0, 2.4, 'sine', 220, 0.2, { sus: 0.05 }), T(0, 2.0, 'sine', 331, 0.14, { sus: 0.05 }), T(0, 1.6, 'sine', 447, 0.1, { sus: 0.05 })]]);
  def('cloche', 'Cloche', C4, [bell(0, 880, 1.8)]);
  def('cloche_boxe', 'Cloche de ring', C4, [bell(0, 1040, 0.5), bell(0.28, 1040, 0.5), bell(0.56, 1040, 0.9)]);
  def('tm_double', 'Double bip (temps mort)', C4, [[T(0, 0.15, 'square', 800, 0.18, { sus: 0.9 }), T(0.25, 0.15, 'square', 800, 0.18, { sus: 0.9 })]]);
  def('notif_douce', 'Notification douce', C4, [[T(0, 0.2, 'sine', 880, 0.25), T(0.15, 0.4, 'sine', 1320, 0.25, { sus: 0.2 })]]);
  def('sonar', 'Sonar', C4, [[T(0, 1.2, 'sine', 1000, 0.3, { sus: 0.02 }), T(0.5, 1.0, 'sine', 1000, 0.12, { sus: 0.02 })]]);

  const C5 = 'Jingles & fanfares';
  def('fanfare_royale', 'Fanfare royale', C5, [melody('sawtooth', ['C5', 'C5', 'C5', 'G5'], 0, 0.2, 0.16, 0.14), [T(0.8, 0.8, 'sawtooth', N.C6, 0.13), T(0.8, 0.8, 'sawtooth', N.E5, 0.1), T(0.8, 0.8, 'sawtooth', N.G5, 0.1)]]);
  def('jingle_victoire', 'Jingle de victoire', C5, [melody('triangle', ['C5', 'E5', 'G5', 'C6', 'G5', 'C6', 'E6'], 0, 0.12, 0.2, 0.25)]);
  def('jingle_defaite', 'Jingle de défaite', C5, [melody('triangle', ['G4', 'E4', 'D4', 'C4'], 0, 0.25, 0.35, 0.28, { sus: 0.5 })]);
  def('suspense', 'Suspense', C5, [[T(0, 2, 'sine', 110, 0.3, { f1: 220, trem: 8, sus: 0.9 })]]);
  def('roulement', 'Roulement de tambour', C5, [rep(36, 0.045, (t) => NS(t, 0.05, 500, 0.18, { ft: 'lowpass', q: 0.5, sus: 0.5 })), [NS(1.65, 1.2, 6000, 0.25, { ft: 'highpass', q: 0.5, sus: 0.05 })]]);
  def('cymbale', 'Cymbale', C5, [[NS(0, 1.5, 6000, 0.25, { ft: 'highpass', q: 0.5, sus: 0.05 })]]);

  const C6 = 'Percussions & effets';
  def('kick', 'Grosse caisse', C6, [[T(0, 0.35, 'sine', 150, 0.6, { f1: 40, sus: 0.1 })]]);
  def('caisse_claire', 'Caisse claire', C6, [[NS(0, 0.2, 1800, 0.35, { ft: 'highpass', sus: 0.1 }), T(0, 0.12, 'triangle', 180, 0.3, { sus: 0.1 })]]);
  def('clap', 'Clap', C6, [[0, 0.02, 0.04].map((t) => NS(t, 0.06, 1500, 0.3, { q: 1, sus: 0.1 })), [NS(0.06, 0.25, 1500, 0.25, { q: 1, sus: 0.1 })]]);
  def('tom', 'Tom', C6, [[T(0, 0.4, 'sine', 200, 0.5, { f1: 90, sus: 0.1 })]]);
  def('bloc_bois', 'Bloc de bois', C6, [[T(0, 0.1, 'sine', 880, 0.35, { sus: 0.05 })]]);
  def('swoosh', 'Swoosh', C6, [[NS(0, 0.5, 300, 0.3, { f1: 3500, q: 1.5, sus: 0.5 })]]);
  def('swoosh_descendant', 'Swoosh descendant', C6, [[NS(0, 0.5, 3500, 0.3, { f1: 300, q: 1.5, sus: 0.5 })]]);
  def('boing', 'Boing', C6, [[T(0, 0.4, 'sine', 200, 0.35, { f1: 700, sus: 0.5 })]]);
  def('bulle', 'Bulle', C6, [[T(0, 0.12, 'sine', 400, 0.3, { f1: 1200, sus: 0.5 })]]);

  const C7 = 'Rétro 8-bit';
  def('coin', 'Pièce', C7, [[T(0, 0.08, 'square', 988, 0.18, { sus: 0.9 }), T(0.08, 0.4, 'square', 1319, 0.18, { sus: 0.5 })]]);
  def('power_up', 'Power-up', C7, [melody('square', ['C5', 'E5', 'G5', 'C6', 'E6', 'G6'], 0, 0.06, 0.09, 0.15)]);
  def('game_over_8bit', 'Game over', C7, [melody('square', ['C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'], 0, 0.1, 0.12, 0.16)]);
  def('level_up_8bit', 'Niveau suivant', C7, [melody('square', ['G4', 'B4', 'D5', 'G5'], 0, 0.1, 0.1, 0.16), [T(0.45, 0.5, 'square', N.G5, 0.16, { sus: 0.7 })]]);
  def('laser_s', 'Laser', C7, [[T(0, 0.3, 'square', 1800, 0.15, { f1: 200, sus: 0.9 })]]);
  def('bonus_brillant', 'Bonus brillant', C7, [melody('triangle', ['C6', 'E6', 'G6', 'E6', 'G6'], 0, 0.07, 0.12, 0.2)]);

  let actx = null, noiseBuf = null;
  function ctx() {
    if (!actx) { const C = global.AudioContext || global.webkitAudioContext; if (!C) return null; actx = new C(); }
    if (actx.state === 'suspended') actx.resume();
    return actx;
  }
  function runStep(c, t0, s) {
    const t = t0 + s.t, d = s.d, g = s.g == null ? 0.3 : s.g;
    const out = c.createGain();
    out.connect(c.destination);
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(g, t + Math.min(0.01, d / 4));
    out.gain.setValueAtTime(g, t + Math.max(0.011, d * (s.sus == null ? 0.6 : s.sus)));
    out.gain.exponentialRampToValueAtTime(0.0001, t + d);
    if (s.type === 'noise') {
      if (!noiseBuf) {
        noiseBuf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const src = c.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
      const f = c.createBiquadFilter(); f.type = s.ft || 'bandpass';
      f.frequency.setValueAtTime(s.f, t);
      if (s.f1) f.frequency.exponentialRampToValueAtTime(s.f1, t + d);
      f.Q.value = s.q || 1;
      src.connect(f); f.connect(out);
      src.start(t); src.stop(t + d + 0.05);
    } else {
      const o = c.createOscillator(); o.type = s.type || 'sine';
      o.frequency.setValueAtTime(s.f, t);
      if (s.f1) o.frequency.exponentialRampToValueAtTime(s.f1, t + d);
      let node = o;
      if (s.vib) {
        const l = c.createOscillator(); l.frequency.value = s.vib[0];
        const lg = c.createGain(); lg.gain.value = s.vib[1];
        l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.05);
      }
      if (s.trem) {
        const am = c.createGain(); am.gain.value = 0.5;
        const l = c.createOscillator(); l.frequency.value = s.trem;
        const lg = c.createGain(); lg.gain.value = 0.5;
        l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + d + 0.05);
        o.connect(am); node = am;
      }
      node.connect(out);
      o.start(t); o.stop(t + d + 0.05);
    }
  }
  function playKey(key) {
    try {
      if (SYNTH[key]) {
        const c = ctx(); if (!c) return;
        const t0 = c.currentTime + 0.02;
        SYNTH[key].steps.forEach((s) => runStep(c, t0, s));
      } else if (AUDIO_LIB[key]) {
        new Audio(AUDIO_LIB[key]).play().catch(() => {});
      }
    } catch (_) { /* son indisponible */ }
  }
  /* liste pour les menus : [{cat, items:[{key,label}]}] */
  function soundCatalog() {
    const groups = {};
    Object.keys(SYNTH).forEach((k) => { (groups[SYNTH[k].cat] = groups[SYNTH[k].cat] || []).push({ key: k, label: SYNTH[k].label }); });
    const list = Object.keys(groups).map((cat) => ({ cat, items: groups[cat] }));
    list.push({ cat: 'Web (Mixkit)', items: Object.keys(AUDIO_LIB).map((k) => ({ key: k, label: k.replace(/_/g, ' ') })) });
    return list;
  }


  /* ---- effets plein écran (confettis, feux d'artifice, emojis…) ---- */
  const FX = (() => {
    const R = (a, b) => a + Math.random() * (b - a);
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const COLORS = ['#ff4d5e', '#ffd23f', '#2ecc71', '#4fd8ff', '#a66bff', '#ff8a2b', '#ff5fd2', '#ffffff'];
    const GOLD = ['#ffd23f', '#ffb703', '#fff1a8', '#ffe066', '#f4a261'];
    const mk = (o) => Object.assign({ kind: 'rect', x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, life: 3, age: 0, delay: 0, size: 10, rot: Math.random() * 6.28, vr: 0, color: '#fff', emoji: '', fade: true, wob: 0 }, o);
    const rain = (n, dur, fn) => Array.from({ length: n }, () => { const p = fn(); p.delay = Math.random() * dur; return mk(p); });
    const burst = (x, y, n, fn, delay) => Array.from({ length: n }, () => { const p = fn(); p.x = x; p.y = y; p.delay = delay || 0; return mk(p); });

    const cannons = (W, H) => [[0, 1], [W, -1]].flatMap(([x, dir]) => burst(x, H, 90, () => {
      const th = R(0.95, 1.4), sp = R(650, 1150);
      return { vx: dir * sp * Math.cos(th), vy: -sp * Math.sin(th), g: 900, drag: 0.975, life: R(2.6, 4), size: R(7, 13), color: pick(COLORS), vr: R(-12, 12), wob: 0.6 };
    }));
    const confettiRain = (W) => rain(170, 2.6, () => ({ x: R(0, W), y: R(-40, -10), vx: R(-40, 40), vy: R(160, 330), g: 60, life: 6, size: R(7, 12), color: pick(COLORS), vr: R(-8, 8), wob: 1, fade: false }));
    const fireworks = (W, H, palette, n) => {
      const out = [];
      for (let i = 0; i < (n || 6); i++) {
        const x = R(0.15 * W, 0.85 * W), y = R(0.14 * H, 0.5 * H), col = palette ? null : pick(COLORS);
        out.push(...burst(x, y, 70, () => { const a = R(0, 6.283), sp = R(120, 420); return { kind: 'circle', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 260, drag: 0.955, life: R(1.1, 1.7), size: R(2.5, 5), color: palette ? pick(palette) : col }; }, i * 0.5 + R(0, 0.2)));
      }
      return out;
    };
    const emojiDown = (list, n, dur, o) => (W) => rain(n, dur, () => Object.assign({ kind: 'emoji', emoji: pick(list), x: R(0, W), y: R(-50, -20), vx: R(-30, 30), vy: R(150, 320), g: 120, life: 7, size: R(30, 58), vr: R(-2, 2), wob: 1, fade: false }, o || {}));
    const emojiUp = (list, n, dur, o) => (W, H) => rain(n, dur, () => Object.assign({ kind: 'emoji', emoji: pick(list), x: R(0, W), y: H + 40, vx: R(-30, 30), vy: -R(160, 360), g: -8, life: 6, size: R(30, 62), vr: R(-1, 1), wob: 1.2, fade: false }, o || {}));
    const fountain = (W, H, rect) => rain(rect ? 150 : 170, 1.6, () => {
      const sp = R(550, 950), a = R(-0.5, 0.5);
      return { kind: rect ? 'rect' : 'circle', x: W / 2, y: H, vx: Math.sin(a) * sp, vy: -Math.cos(a) * sp, g: 950, drag: 0.985, life: R(1.0, 1.9), size: rect ? R(7, 12) : R(2.5, 5), color: rect ? pick(COLORS) : pick(GOLD.concat(['#ff8a2b', '#fff'])), vr: R(-10, 10) };
    });

    const E = {};
    const fx = (key, label, icon, cat, sound, spawn, flash) => { E[key] = { label, icon, cat, sound, spawn, flash }; };
    const A = 'Confettis & fête', B = "Feux d'artifice", C = 'Emojis', D = 'Sport', F = 'Ambiance';

    fx('confettis_canon', 'Canons à confettis', '🎉', A, 'but_tada', (W, H) => cannons(W, H));
    fx('confettis_pluie', 'Pluie de confettis', '🎊', A, 'applaudissements', (W) => confettiRain(W));
    fx('serpentins', 'Serpentins', '🎀', A, 'but_arcade', (W) => rain(70, 2.2, () => ({ kind: 'ribbon', x: R(0, W), y: R(-60, -20), vx: R(-50, 50), vy: R(120, 260), g: 40, life: 8, size: R(8, 14), color: pick(COLORS), vr: R(-6, 6), wob: 1.6, fade: false })));
    fx('fontaine_confettis', 'Fontaine de confettis', '⛲', A, 'swoosh', (W, H) => fountain(W, H, true));
    fx('emoji_fete', 'Fête !', '🥳', A, 'jingle_victoire', emojiDown(['🎉', '🥳', '🎊', '🎈', '🪅'], 60, 2.4));
    fx('pizza', 'Pizza party', '🍕', A, 'bulle', emojiDown(['🍕'], 40, 2.4));
    fx('canards', 'Pluie de canards', '🦆', A, 'boing', emojiDown(['🦆'], 40, 2.4));

    fx('feu_artifice', "Feu d'artifice", '🎆', B, 'cymbale', (W, H) => fireworks(W, H, null, 7));
    fx('feu_or', "Feu d'artifice doré", '✨', B, 'cloche', (W, H) => fireworks(W, H, GOLD, 7));
    fx('etincelles', 'Fontaine d\'étincelles', '🎇', B, 'swoosh', (W, H) => fountain(W, H, false));
    fx('grand_final', 'Grand final', '🏁', B, 'fanfare_royale', (W, H) => cannons(W, H).concat(fireworks(W, H, null, 8), confettiRain(W)));
    fx('victoire', 'Victoire !', '🏆', B, 'jingle_victoire', (W, H) => cannons(W, H).concat(fireworks(W, H, GOLD, 6), emojiDown(['🏆', '🥇', '👑'], 30, 2.5)(W)));

    fx('coeurs', 'Pluie de coeurs', '❤️', C, 'notif_douce', emojiUp(['❤️', '💖', '💛', '💙', '💚'], 60, 2.4));
    fx('ballons', 'Ballons', '🎈', C, 'bulle', emojiUp(['🎈'], 45, 2.4));
    fx('applaudir', 'Applaudissements', '👏', C, 'applaudissements', emojiUp(['👏'], 55, 2.4));
    fx('flammes', 'Flammes', '🔥', C, 'swoosh', emojiUp(['🔥'], 70, 2, { size: 60 }));
    fx('couronnes', 'Couronnes', '👑', C, 'coin', emojiDown(['👑'], 40, 2.4));
    fx('trophees', 'Trophées', '🏆', C, 'fanfare_royale', emojiDown(['🏆', '🥇', '🥈', '🥉'], 45, 2.4));
    fx('pouces', 'Pouces levés', '👍', C, 'notif_douce', emojiUp(['👍'], 45, 2.4));
    fx('etoiles', 'Étoiles', '⭐', C, 'bonus_brillant', (W) => rain(80, 2.4, () => ({ kind: 'star', x: R(0, W), y: R(-40, -10), vx: R(-30, 30), vy: R(140, 300), g: 80, life: 8, size: R(14, 30), color: pick(GOLD), vr: R(-4, 4), wob: 0.8, fade: false })));
    fx('fusees', 'Fusées', '🚀', C, 'sirene_montante', emojiUp(['🚀'], 30, 2, { size: 56 }));
    fx('fous_rires', 'Fous rires', '😂', C, 'boing', emojiDown(['😂', '🤣', '😆', '🤩'], 55, 2.4));

    fx('pluie_sport', 'Pluie de ballons', '⚽', D, 'but_classique', emojiDown(['⚽', '🏀', '🏐', '🏈', '🎾', '🏉', '🏒', '⚾'], 70, 2.6));
    fx('foot', 'Ballons de foot', '⚽', D, 'kick', emojiDown(['⚽'], 45, 2.4));
    fx('basket', 'Ballons de basket', '🏀', D, 'basket_swish', emojiDown(['🏀'], 45, 2.4));
    fx('rugby', 'Ballons de rugby', '🏉', D, 'kick', emojiDown(['🏉'], 45, 2.4));
    fx('volley', 'Ballons de volley', '🏐', D, 'kick', emojiDown(['🏐'], 45, 2.4));
    fx('medailles', 'Médailles', '🥇', D, 'cloche', emojiDown(['🥇', '🥈', '🥉', '🏅'], 45, 2.4));

    fx('neige', 'Neige', '❄️', F, 'suspense', emojiDown(['❄️', '❄️', '❅'], 90, 3, { vy: R(60, 130), size: R(22, 40), vr: R(-1, 1) }));
    fx('bulles', 'Bulles', '🫧', F, 'bulle', (W, H) => rain(60, 2.4, () => ({ kind: 'ring', x: R(0, W), y: H + 30, vx: R(-20, 20), vy: -R(80, 200), g: -5, life: 8, size: R(10, 38), color: '#bfe9ff', wob: 1, fade: false })));
    fx('pluie_or', 'Pluie de pièces', '🪙', F, 'coin', (W) => rain(70, 2.4, () => ({ kind: Math.random() < 0.5 ? 'emoji' : 'circle', emoji: '🪙', x: R(0, W), y: R(-40, -10), vx: R(-20, 20), vy: R(180, 340), g: 200, life: 8, size: R(14, 40), color: pick(GOLD), fade: false })));
    fx('eclairs', 'Éclairs', '⚡', F, 'game_over_8bit', emojiDown(['⚡'], 40, 1.8, { size: 60 }), 1.6);
    fx('flash', 'Flash', '💡', F, 'cymbale', () => [], 2.0);
    fx('pluie', 'Pluie', '🌧️', F, 'swoosh', (W) => rain(160, 3, () => ({ kind: 'circle', x: R(0, W), y: R(-40, -10), vx: -30, vy: R(700, 1000), g: 0, life: 3, size: R(1.5, 3), color: '#9fd3ff', fade: false })));
    fx('fantomes', 'Fantômes', '👻', F, 'sonar', emojiUp(['👻', '🎃'], 35, 2.4));

    let cv = null, c2 = null, parts = [], extras = [], running = false, last = 0;
    const size = () => ({ W: global.innerWidth, H: global.innerHeight });
    function resize() {
      const dpr = Math.min(2, global.devicePixelRatio || 1), s = size();
      cv.width = s.W * dpr; cv.height = s.H * dpr; c2.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function ensure() {
      if (cv) return;
      cv = document.createElement('canvas'); cv.className = 'fx-canvas';
      document.body.appendChild(cv); c2 = cv.getContext('2d');
      resize(); global.addEventListener('resize', resize);
    }
    function star(c, r) {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      c.closePath(); c.fill();
    }
    function tick(now) {
      const s = size(), dt = Math.min(0.05, (now - last) / 1000); last = now;
      c2.clearRect(0, 0, s.W, s.H);
      parts = parts.filter((p) => {
        if (p.delay > 0) { p.delay -= dt; return true; }
        p.age += dt;
        const k = Math.pow(p.drag, dt * 60);
        p.vx *= k; p.vy = p.vy * k + p.g * dt;
        p.x += p.vx * dt + Math.sin(p.age * 3 + p.rot) * p.wob * 30 * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
        if (p.age > p.life || p.y > s.H + 100 || p.x < -200 || p.x > s.W + 200 || (p.vy < 0 && p.y < -160 && p.age > 0.5)) return false;
        const f = p.age / p.life;
        c2.save();
        c2.globalAlpha = p.fade && f > 0.65 ? Math.max(0, 1 - (f - 0.65) / 0.35) : 1;
        c2.translate(p.x, p.y); c2.rotate(p.kind === 'emoji' ? Math.sin(p.age * 2 + p.rot) * 0.4 : p.rot);
        c2.fillStyle = p.color; c2.strokeStyle = p.color;
        if (p.kind === 'rect') { c2.scale(1, Math.cos(p.age * 9 + p.rot)); c2.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6); }
        else if (p.kind === 'ribbon') { c2.scale(1, Math.cos(p.age * 5 + p.rot)); c2.fillRect(-p.size * 0.18, -p.size * 1.6, p.size * 0.36, p.size * 3.2); }
        else if (p.kind === 'circle') { c2.beginPath(); c2.arc(0, 0, p.size, 0, 6.283); c2.fill(); }
        else if (p.kind === 'ring') { c2.lineWidth = 2; c2.beginPath(); c2.arc(0, 0, p.size, 0, 6.283); c2.stroke(); }
        else if (p.kind === 'star') star(c2, p.size);
        else { c2.font = p.size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(p.emoji, 0, 0); }
        c2.restore();
        return true;
      });
      extras = extras.filter((x) => {   // flash doux (3 pulsations max, pas de stroboscope)
        x.t += dt; if (x.t > x.dur) return false;
        c2.save(); c2.globalAlpha = 0.45 * Math.max(0, Math.sin((x.t / x.dur) * Math.PI * 3)); c2.fillStyle = '#fff'; c2.fillRect(0, 0, s.W, s.H); c2.restore();
        return true;
      });
      if (parts.length || extras.length) global.requestAnimationFrame(tick);
      else { running = false; c2.clearRect(0, 0, s.W, s.H); }
    }
    function play(key) {
      const e = E[key]; if (!e) return;
      ensure();
      const s = size();
      if (parts.length < 1500) parts = parts.concat(e.spawn(s.W, s.H));
      if (e.flash) extras.push({ t: 0, dur: e.flash });
      if (!running) { running = true; last = performance.now(); global.requestAnimationFrame(tick); }
    }
    const catalog = () => {
      const g = {};
      Object.keys(E).forEach((k) => { (g[E[k].cat] = g[E[k].cat] || []).push({ key: k, label: E[k].label, icon: E[k].icon, sound: E[k].sound }); });
      return Object.keys(g).map((cat) => ({ cat, items: g[cat] }));
    };
    return { play, catalog, list: E };
  })();

  /* ---- thèmes ---- */
  const THEMES = [
    { k: 'nuit', n: 'Nuit', c: 'linear-gradient(135deg,#1f2b4a,#05070c)' },
    { k: 'stade', n: 'Pelouse', c: 'linear-gradient(135deg,#17703a,#052212)' },
    { k: 'arena', n: 'Arena', c: 'linear-gradient(135deg,#1747c9,#030821)' },
    { k: 'sunset', n: 'Sunset', c: 'linear-gradient(135deg,#2a0a4d,#e8590c)' },
    { k: 'neon', n: 'Néon', c: 'linear-gradient(135deg,#ff2bd6,#0b0220 55%,#00f0ff)' },
    { k: 'or', n: 'Noir & or', c: 'linear-gradient(135deg,#d4af37,#14110a 60%)' },
    { k: 'feu', n: 'Feu', c: 'linear-gradient(135deg,#ff8a2b,#4a0a06)' },
    { k: 'glace', n: 'Glace', c: 'linear-gradient(135deg,#ffffff,#a9cdf7)' },
    { k: 'jour', n: 'Jour', c: 'linear-gradient(135deg,#ffffff,#d9dde5)' },
    { k: 'rose', n: 'Rose', c: 'linear-gradient(135deg,#ff5fb0,#4a0b30)' },
    { k: 'violet', n: 'Violet', c: 'linear-gradient(135deg,#8b5cf6,#1b0b4a)' },
    { k: 'ocean', n: 'Océan', c: 'linear-gradient(135deg,#19d3d8,#064a5c)' },
    { k: 'bordeaux', n: 'Bordeaux', c: 'linear-gradient(135deg,#b3213f,#2a0612)' },
    { k: 'carbone', n: 'Carbone', c: 'linear-gradient(135deg,#ff8a3d,#16181c 60%)' },
    { k: 'oled', n: 'Noir pur', c: 'linear-gradient(135deg,#3ddc97,#000 55%)' },
    { k: 'citron', n: 'Citron', c: 'linear-gradient(135deg,#d4ff3a,#141a00 60%)' },
    { k: 'menthe', n: 'Menthe', c: 'linear-gradient(135deg,#ffffff,#8fe0bd)' },
    { k: 'lavande', n: 'Lavande', c: 'linear-gradient(135deg,#ffffff,#b9a2f7)' },
    { k: 'sable', n: 'Sable', c: 'linear-gradient(135deg,#fffaf0,#e0c48c)' },
  ];
  const setTheme = (k) => { document.documentElement.dataset.theme = THEMES.some((t) => t.k === k) ? k : 'nuit'; };

  /* ---- temps : on se cale sur l'horloge du serveur ---- */
  let offset = 0;
  const now = () => Date.now() + offset;
  const syncTime = (serverNow) => { if (typeof serverNow === 'number') offset = serverNow - Date.now(); };

  const fmt = (sec) => {
    sec = Math.max(0, Math.ceil(sec));
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  };

  /* clock = { running, base (s restantes à t0), elapsed (s de jeu cumulées à t0), t0 (ms serveur) } */
  function clockInfo(s, t) {
    t = t == null ? now() : t;
    const c = s.clock;
    const d = c.running ? Math.max(0, (t - c.t0) / 1000) : 0;
    return { rem: Math.max(0, c.base - d), el: c.elapsed + Math.min(d, c.base) };
  }

  const PERIOD_WORDS = {"handball": "MI-TEMPS", "football": "MI-TEMPS", "futsal": "MI-TEMPS", "foot7": "MI-TEMPS", "basket": "QUART-TEMPS", "basket3x3": "MATCH", "rugby": "MI-TEMPS", "rugby7": "MI-TEMPS", "rugby13": "MI-TEMPS", "foot_us": "QUART-TEMPS", "gaelic": "MI-TEMPS", "hurling": "MI-TEMPS", "aussie": "QUART-TEMPS", "hockey": "PÉRIODE", "hockey_gazon": "QUART-TEMPS", "roller_hockey": "MI-TEMPS", "waterpolo": "QUART-TEMPS", "floorball": "PÉRIODE", "lacrosse": "QUART-TEMPS", "netball": "QUART-TEMPS", "korfball": "MI-TEMPS", "ultimate": "MI-TEMPS", "baseball": "MANCHE", "softball": "MANCHE", "kabaddi": "MI-TEMPS", "volley": "SET", "beachvolley": "SET", "badminton": "SET", "tt": "MANCHE", "tennis": "SET", "padel": "SET", "squash": "MANCHE", "pelote": "PARTIE", "sepak": "SET", "boxe": "ROUND", "judo": "COMBAT", "taekwondo": "ROUND", "escrime": "ROUND", "lutte": "PÉRIODE", "mma": "ROUND", "petanque": "PARTIE", "flechettes": "LEG", "chrono": "PÉRIODE"};
  const periodWord = (sport) => PERIOD_WORDS[sport] || 'PÉRIODE';

  function play(kind, state) {
    const k = state && state.sounds && state.sounds[kind];
    if (k) playKey(k);
  }

  function connect(onState, onStatus, role, onViewers) {
    const es = new EventSource('/api/stream' + (role ? '?role=' + role : ''));
    es.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      syncTime(m.now);
      if (onViewers && typeof m.viewers === 'number') onViewers(m.viewers);
      onState(m.state, m);
    };
    if (onViewers) es.addEventListener('viewers', (e) => onViewers(parseInt(e.data, 10) || 0));
    es.onopen = () => onStatus && onStatus(true);
    es.onerror = () => onStatus && onStatus(false);
    return es;
  }

  function qr(el, url, size) {
    el.textContent = '';
    if (global.QRCode) {
      new global.QRCode(el, { text: url, width: size, height: size, colorDark: '#000000', colorLight: '#ffffff', correctLevel: global.QRCode.CorrectLevel.M });
    } else {
      el.textContent = url;
    }
  }

  /* ---- tableau d'affichage (spectateurs + écran de projection) ---- */
  const TEMPLATE = `
  <div class="board">
    <div class="b-top"><span class="b-sport"></span><span class="b-period"></span><span class="b-status"></span></div>
    <div class="b-clock"><span class="b-ct">--:--</span></div>
    <div class="b-teams">
      <div class="b-team" data-side="h"><img class="b-logo" alt=""><div class="b-name"></div><div class="b-score">0</div><div class="b-tm"></div><div class="b-excl"></div></div>
      <div class="b-vs">VS</div>
      <div class="b-team" data-side="a"><img class="b-logo" alt=""><div class="b-name"></div><div class="b-score">0</div><div class="b-tm"></div><div class="b-excl"></div></div>
    </div>
    <div class="b-banner"><div><div class="b-banner-title"></div><div class="b-banner-sub"></div></div></div>
  </div>
  <div class="toasts"></div>
  <div class="celebrate"><div class="cel-big"></div><div class="cel-sub"></div></div>`;

  function mountBoard(root, opts) {
    opts = opts || {};
    root.innerHTML = TEMPLATE;
    const q = (s) => root.querySelector(s);
    const el = {
      sport: q('.b-sport'), period: q('.b-period'), status: q('.b-status'), clock: q('.b-ct'), clockBox: q('.b-clock'),
      banner: q('.b-banner'),
      bt: q('.b-banner-title'), bs: q('.b-banner-sub'), toasts: q('.toasts'), cel: q('.celebrate'),
      celBig: q('.cel-big'), celSub: q('.cel-sub'),
    };
    let S = null, lastEvt, exNodes = [];
    const prevScore = { h: null, a: null };

    function toast(text, color) {
      const d = document.createElement('div');
      d.className = 'toast';
      d.textContent = text;
      if (color) d.style.borderColor = color;
      el.toasts.appendChild(d);
      setTimeout(() => d.remove(), 3000);
    }

    let celTimer = null;
    function celebrate(big, sub, color, textColor) {
      el.celBig.textContent = big; el.celSub.textContent = sub || '';
      el.celBig.style.color = textColor || ''; el.celSub.style.color = textColor || '';
      const n = String(big).length;
      el.celBig.style.fontSize = n > 16 ? 'clamp(2.2rem, 10vw, 6.5rem)' : n > 9 ? 'clamp(3rem, 14vw, 9rem)' : '';
      el.cel.style.setProperty('--cel', color || 'var(--accent)');
      el.cel.classList.remove('on'); void el.cel.offsetWidth; el.cel.classList.add('on');
      clearTimeout(celTimer); celTimer = setTimeout(() => el.cel.classList.remove('on'), 2700);
    }

    function render(state) {
      S = state;
      if (state) setTheme(state.theme);
      if (!state) {
        el.bt.textContent = 'En attente du match…';
        el.bs.textContent = "Le score s'affichera ici dès que l'animateur lance le match.";
        el.banner.classList.add('show');
        return;
      }
      if (!state.active) {
        el.bt.textContent = 'Panneau éteint';
        el.bs.textContent = "Merci d'avoir suivi le match !";
        el.banner.classList.add('show');
      } else {
        el.banner.classList.remove('show');
      }

      el.sport.textContent = state.sportLabel || '';
      el.period.textContent = state.periodCount > 1 ? `${periodWord(state.sport)} ${state.period}/${state.periodCount}` : '';

      ['h', 'a'].forEach((side) => {
        const t = state.teams[side];
        const box = q(`.b-team[data-side="${side}"]`);
        const logo = box.querySelector('.b-logo');
        if (t.logo && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(t.logo)) {
          if (logo.getAttribute('src') !== t.logo) logo.src = t.logo;
          logo.style.display = 'block';
        } else { logo.removeAttribute('src'); logo.style.display = 'none'; }
        const name = box.querySelector('.b-name');
        name.textContent = t.name;
        box.style.setProperty('--team', t.color);
        const sc = box.querySelector('.b-score');
        const v = String(state.score[side]);
        if (sc.textContent !== v) {
          sc.textContent = v;
          if (prevScore[side] !== null) { sc.classList.remove('pop'); void sc.offsetWidth; sc.classList.add('pop'); }
        }
        prevScore[side] = state.score[side];
        const tmBox = box.querySelector('.b-tm');
        tmBox.textContent = '';
        const total = state.tm ? state.tm.total : 0;
        for (let i = 1; i <= total; i++) {
          const d = document.createElement('div');
          d.className = 'dot' + (i <= state.tm[side] ? ' on' : '');
          tmBox.appendChild(d);
        }
      });

      // exclusions sous chaque équipe (le décompte est mis à jour par tick())
      exNodes = [];
      ['h', 'a'].forEach((side) => {
        const box = q(`.b-team[data-side="${side}"] .b-excl`);
        box.textContent = '';
        (state.exclusions || []).filter((ex) => ex.side === side).forEach((ex) => {
          const c = document.createElement('div');
          c.className = 'ex-card';
          const p = document.createElement('div');
          p.className = 'ex-player';
          p.textContent = ex.player;
          const tm = document.createElement('div');
          tm.className = 'ex-time';
          c.append(p, tm);
          box.appendChild(c);
          exNodes.push({ ex, card: c, time: tm });
        });
      });

      // évènement (toast + son éventuel sur l'écran de projection)
      const evId = state.evt ? state.evt.id : null;
      if (lastEvt === undefined) {
        lastEvt = evId;
      } else if (evId !== null && evId !== lastEvt) {
        lastEvt = evId;
        if (state.evt.fx) FX.play(state.evt.fx);
        if (state.evt.big) celebrate(state.evt.big, state.evt.sub, state.evt.color, /^#[0-9a-fA-F]{6}$/.test(state.evt.textColor || '') ? state.evt.textColor : '');
        else if (state.evt.text) toast(state.evt.text, state.evt.color);
        if (opts.vibrate && state.evt.kind === 'goal' && navigator.vibrate) navigator.vibrate([120, 60, 120]);
        if (opts.sound && opts.sound()) { if (state.evt.sound) playKey(state.evt.sound); else play(state.evt.kind, state); }
      }
      tick();
    }

    function tick() {
      if (!S) return;
      const t = now();
      if (S.timeout && S.timeout.active) {
        el.clock.textContent = 'TM ' + fmt((S.timeout.endsAt - t) / 1000);
        el.clockBox.classList.add('tm');
        el.status.textContent = '🛑 TEMPS MORT · ' + S.teams[S.timeout.side].name;
      } else {
        el.clockBox.classList.remove('tm');
        el.clock.textContent = S.periodDur === 0 ? '--:--' : fmt(clockInfo(S, t).rem);
        el.status.textContent = S.periodDur === 0 ? '' : (S.clock.running ? '▶ EN COURS' : '⏸ PAUSE');
      }
      const el_ = clockInfo(S, t).el;
      exNodes.forEach((n) => {
        const left = n.ex.dur - (el_ - n.ex.startElapsed);
        if (left <= 0) { n.card.style.display = 'none'; return; }
        n.card.style.display = '';
        n.card.classList.toggle('urgent', left <= 10);
        n.time.textContent = fmt(left);
      });
    }

    return { render, tick, toast };
  }

  global.Live = { AUDIO_LIB, THEMES, fx: FX, now, syncTime, fmt, clockInfo, periodWord, play, playKey, soundCatalog, setTheme, connect, qr, mountBoard };
})(window);
