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

  const periodWord = (sport) => ({ volley: 'SET', baseball: 'MANCHE' }[sport] || 'PÉRIODE');

  function play(kind, state) {
    try {
      const k = state && state.sounds && state.sounds[kind];
      if (k && AUDIO_LIB[k]) new Audio(AUDIO_LIB[k]).play().catch(() => {});
    } catch (_) { /* son indisponible */ }
  }

  function connect(onState, onStatus) {
    const es = new EventSource('/api/stream');
    es.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (_) { return; }
      syncTime(m.now);
      onState(m.state, m);
    };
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
    <div class="b-clock">--:--</div>
    <div class="b-teams">
      <div class="b-team" data-side="h"><div class="b-name"></div><div class="b-score">0</div><div class="b-tm"></div></div>
      <div class="b-vs">VS</div>
      <div class="b-team" data-side="a"><div class="b-name"></div><div class="b-score">0</div><div class="b-tm"></div></div>
    </div>
    <div class="b-lower">
      <div class="b-panel"><h3>⏱️ EXCLUSIONS</h3><div class="b-excl"></div></div>
      <div class="b-panel"><h3>📜 HISTORIQUE</h3><div class="b-log"></div></div>
    </div>
    <div class="b-banner"><div><div class="b-banner-title"></div><div class="b-banner-sub"></div></div></div>
  </div>
  <div class="toasts"></div>`;

  function mountBoard(root, opts) {
    opts = opts || {};
    root.innerHTML = TEMPLATE;
    const q = (s) => root.querySelector(s);
    const el = {
      sport: q('.b-sport'), period: q('.b-period'), status: q('.b-status'), clock: q('.b-clock'),
      excl: q('.b-excl'), log: q('.b-log'), banner: q('.b-banner'),
      bt: q('.b-banner-title'), bs: q('.b-banner-sub'), toasts: q('.toasts'),
    };
    let S = null, lastEvt, exNodes = [], emptyEx = null;
    const prevScore = { h: null, a: null };

    function toast(text, color) {
      const d = document.createElement('div');
      d.className = 'toast';
      d.textContent = text;
      if (color) d.style.borderColor = color;
      el.toasts.appendChild(d);
      setTimeout(() => d.remove(), 3000);
    }

    function render(state) {
      S = state;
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
        const name = box.querySelector('.b-name');
        name.textContent = t.name;
        name.style.color = t.color;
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

      // exclusions (le décompte est mis à jour par tick())
      el.excl.textContent = '';
      exNodes = [];
      (state.exclusions || []).forEach((ex) => {
        const t = state.teams[ex.side];
        const c = document.createElement('div');
        c.className = 'ex-card';
        c.style.borderLeftColor = t.color;
        const p = document.createElement('div');
        p.className = 'ex-player';
        p.textContent = ex.player + ' · ' + t.name;
        const tm = document.createElement('div');
        tm.className = 'ex-time';
        c.append(p, tm);
        el.excl.appendChild(c);
        exNodes.push({ ex, card: c, time: tm });
      });
      emptyEx = document.createElement('div');
      emptyEx.className = 'empty';
      emptyEx.textContent = 'Aucune exclusion';
      el.excl.appendChild(emptyEx);

      // historique
      el.log.textContent = '';
      (state.log || []).slice(-(opts.logCount || 15)).reverse().forEach((e) => {
        const t = state.teams[e.side];
        const row = document.createElement('div');
        row.className = 'log-row';
        row.style.borderLeftColor = t.color;
        const head = document.createElement('div');
        const time = document.createElement('span');
        time.className = 'log-time';
        time.textContent = '[' + e.time + '] ';
        const lbl = document.createElement('b');
        lbl.textContent = e.label;
        head.append(time, lbl);
        const pl = document.createElement('div');
        pl.style.color = t.color;
        pl.textContent = e.player;
        row.append(head, pl);
        el.log.appendChild(row);
      });
      if (!state.log || !state.log.length) {
        const d = document.createElement('div');
        d.className = 'empty';
        d.textContent = 'Aucun évènement';
        el.log.appendChild(d);
      }

      // évènement (toast + son éventuel sur l'écran de projection)
      const evId = state.evt ? state.evt.id : null;
      if (lastEvt === undefined) {
        lastEvt = evId;
      } else if (evId !== null && evId !== lastEvt) {
        lastEvt = evId;
        if (state.evt.text) toast(state.evt.text, state.evt.color);
        if (opts.sound && opts.sound()) play(state.evt.kind, state);
      }
      tick();
    }

    function tick() {
      if (!S) return;
      const t = now();
      if (S.timeout && S.timeout.active) {
        el.clock.textContent = 'TM ' + fmt((S.timeout.endsAt - t) / 1000);
        el.clock.classList.add('tm');
        el.status.textContent = '🛑 TEMPS MORT · ' + S.teams[S.timeout.side].name;
      } else {
        el.clock.classList.remove('tm');
        el.clock.textContent = S.periodDur === 0 ? '--:--' : fmt(clockInfo(S, t).rem);
        el.status.textContent = S.periodDur === 0 ? '' : (S.clock.running ? '▶ EN COURS' : '⏸ PAUSE');
      }
      const el_ = clockInfo(S, t).el;
      let visible = 0;
      exNodes.forEach((n) => {
        const left = n.ex.dur - (el_ - n.ex.startElapsed);
        if (left <= 0) { n.card.style.display = 'none'; return; }
        n.card.style.display = '';
        visible++;
        n.time.textContent = fmt(left);
      });
      if (emptyEx) emptyEx.style.display = visible ? 'none' : '';
    }

    return { render, tick, toast };
  }

  global.Live = { AUDIO_LIB, now, syncTime, fmt, clockInfo, periodWord, play, connect, qr, mountBoard };
})(window);
