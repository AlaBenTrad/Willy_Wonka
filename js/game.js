// Déroulé du jeu : menu, phase 1 (4 défis), tableau 3D, boutons, sons et musique.
// Expose window.WonkaUI, utilisé par la phase 2 (phase2.js).
window.addEventListener('DOMContentLoaded', () => {
  const sc = document.querySelector('a-scene'), CH = window.CHALLENGES;
  const E = (tag, at, parent) => { const e = document.createElement(tag); for (const k in at) e.setAttribute(k, at[k]); (parent || sc).appendChild(e); return e; };
  const T = (v, at, parent) => E('a-text', Object.assign({ value: v, align: 'center', color: '#fff3e0', 'wrap-count': 50 }, at), parent);

  // Données d'un poids, ou null si son composant n'est pas (encore) initialisé
  const wdata = (el) => (el.components && el.components.weight ? el.components.weight.data : null);

  // Vérifie qu'un objet 3D et tous ses parents sont réellement visibles
  const isActuallyVisible = (obj) => {
    let cur = obj;
    while (cur) { if (cur.visible === false) return false; cur = cur.parent; }
    return true;
  };

  // Empile les textes de haut en bas sans chevauchement (hauteur réelle mesurée).
  // Si la place manque, l'ensemble est réduit proportionnellement.
  const textH = (t) => { const c = t.components && t.components.text; return c && c.mesh ? c.mesh.scale.y : 0.2; };
  const flow = (list, top, bottom, z, customGap) => {
    const items = list.filter((t) => String(t.getAttribute('value') || '').trim() !== '');
    list.forEach((t) => { if (!items.includes(t)) t.object3D.visible = false; });
    if (!items.length) return;
    const gap = customGap !== undefined ? customGap : 0.11;
    const hs = items.map(textH);
    const total = hs.reduce((a, b) => a + b, 0) + gap * (items.length - 1);
    const k = total > top - bottom ? (top - bottom) / total : 1;
    let y = top;
    items.forEach((t, i) => {
      const h = hs[i] * k;
      t.object3D.visible = true;
      t.object3D.scale.setScalar(k);
      t.object3D.position.set(0, y - h / 2, z);
      y -= h + gap * k;
    });
  };

  // ---- Sons synthétisés (secours si la musique MP3 est absente) ----
  const Snd = {
    on: true,
    start() {
      Music.play();
      if (this.c) return;
      const C = this.c = new (window.AudioContext || window.webkitAudioContext)();
      this.g = C.createGain(); this.g.connect(C.destination);
      const notes = [261.6, 329.6, 392.0, 493.9, 523.3, 493.9, 392.0, 329.6];
      let k = 0;
      setInterval(() => {
        if (!this.on || !Music.failed) return;
        this.n(notes[k % notes.length], 1.1, 0.045, 'sine');
        k++;
      }, 750);
    },
    n(f, d, v, type, delay) {
      const C = this.c; if (!C || !this.on) return;
      const t = C.currentTime + (delay || 0), o = C.createOscillator(), g = C.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(this.g); o.start(t); o.stop(t + d + 0.05);
    },
    fx(k) {
      if (k === 'btn') this.n(784, 0.09, 0.09, 'triangle');
      if (k === 'grab') this.n(660, 0.12, 0.12, 'triangle');
      if (k === 'drop') this.n(200, 0.2, 0.18);
      if (k === 'bad') { this.n(392, 0.25, 0.09); this.n(330, 0.35, 0.09, 'sine', 0.18); }
      if (k === 'ok') [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => this.n(f, 0.45, 0.14, 'triangle', i * 0.1));
    },
    toggle() {
      this.on = !this.on;
      Music.setMuted(!this.on);
      if (this.g) this.g.gain.value = this.on ? 1 : 0;
      if (!this.on && typeof VO !== 'undefined') VO.stop();
      const btn = document.getElementById('btn-mute');
      if (btn) btn.textContent = this.on ? '🔊 Musique' : '🔇 Muet';
    }
  };

  // ---- Musique de fond : audio/music.mp3, lancée dès que le navigateur l'autorise ----
  const MUSIC_SRC = 'audio/music.mp3';
  const Music = {
    a: null, started: false, failed: false,
    init() {
      const a = this.a = new Audio(MUSIC_SRC);
      a.loop = true; a.volume = 0.35; a.preload = 'auto';
      a.addEventListener('error', () => { this.failed = true; });
      a.addEventListener('playing', () => { this.started = true; this.failed = false; });
      this.play();
      const kick = () => { this.play(); Snd.start(); };
      ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.addEventListener(ev, kick, { passive: true }));
    },
    play() {
      if (this.started || !this.a) return;
      const p = this.a.play(); if (p && p.catch) p.catch(() => {});
    },
    setMuted(m) { if (this.a) this.a.muted = m; }
  };
  Music.init();

  // ---- Voix-off MP3 (audio/vo/*.mp3) avec baisse automatique de la musique ----
  const VO = {
    a: new Audio(),
    baseVolume: 0.35,
    duckVolume: 0.12,
    queue: [],
    playing: false,
    currentKey: null,
    files: {
      'welcome':      'audio/vo/welcome.mp3',
      'menu':         'audio/vo/menu.mp3',
      'intro-0':      'audio/vo/intro-0.mp3',
      'intro-1':      'audio/vo/intro-1.mp3',
      'p1-m0-start':  'audio/vo/p1-m0-start.mp3',
      'p1-m1-start':  'audio/vo/p1-m1-start.mp3',
      'p1-m2-start':  'audio/vo/p1-m2-start.mp3',
      'p1-m3-start':  'audio/vo/p1-m3-start.mp3',
      'p1-ok':        'audio/vo/p1-ok.mp3',
      'p1-bad':       'audio/vo/p1-bad.mp3',
      'p1-finish':    'audio/vo/p1-finish.mp3',
      'p2-start':       'audio/vo/p2-start.mp3',
      'p2-s1-ok':  'audio/vo/p2-s1-ok.mp3',
      'p2-s2-ok':  'audio/vo/p2-s2-ok.mp3',
      'p2-recipe-start':  'audio/vo/p2-recipe-start.mp3',
      'p2-shelves':  'audio/vo/p2-shelves.mp3',
      'p2-gather-done':  'audio/vo/p2-gather-done.mp3',
      'p2-gather-rem':  'audio/vo/p2-gather-rem.mp3',
      'p2-weigh-wrong':  'audio/vo/p2-weigh-wrong.mp3',
      'p2-weigh-reset':  'audio/vo/p2-weigh-reset.mp3',
      'p2-weigh-more':  'audio/vo/p2-weigh-more.mp3',
      'p2-weigh-start':  'audio/vo/p2-weigh-start.mp3',
      'p2-weigh-retry':  'audio/vo/p2-weigh-retry.mp3',
      'p2-weigh-done':  'audio/vo/p2-weigh-done.mp3',
      'p2-mix-ready':  'audio/vo/p2-mix-ready.mp3',
      'p2-mix-spin':  'audio/vo/p2-mix-spin.mp3',
      'p2-quiz-expr':  'audio/vo/p2-quiz-expr.mp3',
      'p1-m0-q':      'audio/vo/p1-m0-start.mp3',
      'p1-m1-q':      'audio/vo/p1-m1-start.mp3',
      'p1-m2-q':      'audio/vo/p1-m2-start.mp3',
      'p1-m3-q':      'audio/vo/p1-m3-start.mp3',
      'p2-q-total':     'audio/vo/p2-quiz-expr.mp3',
      'p2-q-kg':        'audio/vo/p2-quiz-kg.mp3',
      'p2-quiz-kg':  'audio/vo/p2-quiz-kg.mp3',
      'p2-quiz-ok':  'audio/vo/p2-quiz-ok.mp3',
      'p2-check-bad':  'audio/vo/p2-check-bad.mp3',
      'p2-finish':  'audio/vo/p2-finish.mp3',
      'p2-return':  'audio/vo/p2-return.mp3'
    },
    isBusy() {
      if (!this.playing) return false;
      if (this.a.ended || this.a.paused) {
        this.playing = false;
        this.currentKey = null;
        return false;
      }
      return true;
    },
    init() {
      const onFinish = () => {
        this.playing = false;
        this.currentKey = null;
        if (this.queue.length > 0 && Snd.on) {
          const nextKey = this.queue.shift();
          this._startNow(nextKey);
        } else {
          if (Music.a) Music.a.volume = this.baseVolume;
        }
      };
      this.a.addEventListener('ended', onFinish);
      this.a.addEventListener('error', onFinish);
    },
    fallbacks: {
      'p1-m0-q': 'p1-m0-start',
      'p1-m1-q': 'p1-m1-start',
      'p1-m2-q': 'p1-m2-start',
      'p1-m3-q': 'p1-m3-start',
      'p2-q-total': 'p2-quiz-expr',
      'p2-q-kg': 'p2-quiz-kg'
    },
    _startNow(key) {
      if (!Snd.on || !key) return;
      const primary = this.files[key];
      const fbKey = this.fallbacks && this.fallbacks[key];
      const fallback = fbKey ? this.files[fbKey] : null;
      const src = primary || fallback;
      if (!src) {
        this.playing = false;
        this.currentKey = null;
        return;
      }
      this.playing = true;
      this.currentKey = key;
      const finish = () => {
        this.playing = false;
        this.currentKey = null;
        if (this.queue.length > 0 && Snd.on) {
          const nextKey = this.queue.shift();
          this._startNow(nextKey);
        } else if (Music.a) {
          Music.a.volume = this.baseVolume;
        }
      };
      this.a.onerror = null;
      if (primary && fallback && primary !== fallback) {
        this.a.onerror = () => {
          this.a.onerror = finish;
          this.a.src = fallback;
          const retry = this.a.play();
          if (retry && retry.catch) retry.catch(finish);
        };
      } else {
        this.a.onerror = finish;
      }
      this.a.src = src;
      if (Music.a) Music.a.volume = this.duckVolume;
      const p = this.a.play();
      if (p && p.catch) p.catch(() => {
        if (primary && fallback && primary !== fallback) {
          this.a.src = fallback;
          const retry = this.a.play();
          if (retry && retry.catch) retry.catch(finish);
        } else {
          finish();
        }
      });
    },
    play(key) {
      if (!Snd.on || !key) return;
      if (this.isBusy()) {
        // Ne pas couper l'MP3 en cours : éviter les doublons consécutifs identiques
        if (this.currentKey !== key && this.queue[this.queue.length - 1] !== key) {
          this.queue.push(key);
        }
        return;
      }
      this._startNow(key);
    },
    stop() {
      this.queue = [];
      this.playing = false;
      this.currentKey = null;
      this.a.pause();
      this.a.currentTime = 0;
      if (Music.a) Music.a.volume = this.baseVolume;
    }
  };
  VO.init();
  window.WonkaVOPlayer = { play: (k) => VO.play(k), stop: () => VO.stop() };

  const muteBtn = document.getElementById('btn-mute');
  if (muteBtn) muteBtn.addEventListener('click', () => { Snd.start(); Snd.toggle(); });

  // ---- Décor chocolaterie Wonka ----
  function decor() {
    E('a-plane', { position: '0 4 -2', rotation: '90 0 0', width: 12, height: 12, color: '#3b1254' });
    [[3.6, '#6a1b9a'], [3.25, '#ffd166']].forEach(([y, c]) => E('a-cylinder', { position: `0 ${y} -4.8`, rotation: '0 0 90', radius: 0.12, height: 12, color: c }));
    [-5, 5].forEach((x) => { E('a-cylinder', { position: `${x} 2 -4.8`, radius: 0.15, height: 4, color: '#6a1b9a' }); E('a-sphere', { position: `${x} 3.6 -4.8`, radius: 0.22, color: '#ffd166' }); });
    E('a-sphere', { position: '-5 3 -4.55', radius: 0.07, color: '#5a2e18', animation: 'property:position;to:-5 1.2 -4.55;dur:2600;loop:true;easing:easeInQuad' });

    // Grande cuve dorée & violette
    E('a-cylinder', { position: '-4.8 1.1 -3.4', radius: 0.8, height: 2.2, color: '#6a1b9a' });
    E('a-torus', { position: '-4.8 1.6 -3.4', rotation: '90 0 0', radius: 0.8, 'radius-tubular': 0.05, color: '#ffd166' });
    E('a-sphere', { position: '-4.8 2.3 -3.4', radius: 0.8, color: '#4e2512' });
    E('a-sphere', { position: '-4.05 1.1 -3.4', radius: 0.12, color: '#ffd166' });

    // Étagères à bocaux
    const jc = ['#9b5de5', '#ffd166', '#ff4d6d', '#06d6a0', '#4cc9f0'];
    [1.2, 1.9, 2.6].forEach((y, r) => {
      E('a-box', { position: `5.6 ${y} -2.5`, width: 0.5, height: 0.05, depth: 5, color: '#5a2e18' });
      for (let i = 0; i < 6; i++) {
        const z = -4.6 + i * 0.85, c = jc[(i + r) % 5];
        E('a-cylinder', { position: `5.6 ${y + 0.2} ${z}`, radius: 0.16, height: 0.35, color: c, opacity: 0.88 });
        E('a-sphere', { position: `5.6 ${y + 0.43} ${z}`, radius: 0.07, color: '#ffd166' });
      }
    });

    // Bonbons qui tournent doucement
    [[-2.5, 3, -4.2, '#9b5de5'], [2.5, 2.8, -4.2, '#ffd166'], [0, 3.6, -3.5, '#ff4d6d']].forEach(([x, y, z, c]) =>
      E('a-octahedron', { position: `${x} ${y} ${z}`, radius: 0.25, color: c, animation: 'property:rotation;to:0 360 0;dur:12000;loop:true;easing:linear' }));

    // Lumières chaudes
    E('a-entity', { light: 'type:point;color:#ffe29a;intensity:0.95;distance:12', position: '0 3.5 -1.5' });
    E('a-entity', { light: 'type:point;color:#c77dff;intensity:0.45;distance:8', position: '-4 2.5 -3' });

    // Anneaux dorés des plateaux + lueur douce de mise en valeur de la balance
    ['left', 'right'].forEach((s) => {
      const pan = document.getElementById('pan-' + s);
      E('a-torus', { position: '0 0.015 0', rotation: '90 0 0', radius: 0.22, 'radius-tubular': 0.015, color: '#ffd166' }, pan);
      E('a-ring', { position: '0 0.008 0', rotation: '-90 0 0', 'radius-inner': 0.23, 'radius-outer': 0.30, color: '#ffd166', opacity: 0.28, material: 'transparent:true;side:double' }, pan);
    });
    T('WONKA WEIGHTS · LA RECETTE', { position: '0 1.012 -0.88', rotation: '-90 0 0', width: 2.3, color: '#ffd166' });
  }

  // ---- Tableau des missions (partagé par les deux phases) ----
  const G = { i: 0, done: [] };
  let sys;
  const board = E('a-entity', { position: '0 2.68 -2.85', rotation: '12 0 0', animation__p: 'property:scale;from:1 1 1;to:1.05 1.05 1;dur:180;dir:alternate;loop:2;startEvents:pulse' });
  E('a-box', { width: 5.2, height: 2.15, depth: 0.1, color: '#ffd166' }, board);
  E('a-box', { width: 4.98, height: 1.93, depth: 0.1, position: '0 0 0.02', color: '#2b0d3d' }, board);
  const bTitle = T('', { position: '0 0.74 0.1', width: 3.6, 'wrap-count': 36, color: '#ffd166' }, board);
  const bStory = T('', { position: '0 0.34 0.1', width: 3.8, 'wrap-count': 48 }, board);
  const bGoal = T('', { position: '0 -0.08 0.14', width: 3.8, 'wrap-count': 48, color: '#ff9ec4' }, board);
  const bFeed = T('', { position: '0 -0.5 0.1', width: 3.8, 'wrap-count': 48 }, board);
  const layoutBoard = () => flow([bTitle, bStory, bGoal, bFeed], 0.86, -0.62, 0.1, 0.1);

  // 4 étoiles 3D de progression (phase 1 : une par mission)
  const dots = [0, 1, 2, 3].map((i) => E('a-entity', { star: 'size:0.1;color:#6b5a4e', position: `${-0.6 + i * 0.4} -0.84 0.1` }, board));
  const dotsUpdate = (justDone) => dots.forEach((d, i) => {
    d.setAttribute('star', 'color', G.done[i] ? '#ffd166' : '#6b5a4e');
    if (i === justDone) {
      d.removeAttribute('animation__earn');
      d.setAttribute('animation__earn', 'property:scale;from:1.6 1.6 1.6;to:1 1 1;dur:520;easing:easeOutBack');
    }
  });

  // Barre de progression vers la cible (dorée, verte si exacte, rose si trop lourd)
  const barBg = E('a-box', { width: 1.3, height: 0.1, depth: 0.02, position: '1.5 -0.84 0.1', color: '#4a2a63' }, board);
  const barG = E('a-entity', { position: '0.85 -0.84 0.12' }, board);
  const barFill = E('a-box', { width: 1.3, height: 0.08, depth: 0.02, position: '0.65 0 0', color: '#ffd166' }, barG);
  const setBar = (p, exact, over) => {
    barG.setAttribute('scale', `${Math.max(0.001, Math.min(1, p))} 1 1`);
    barFill.setAttribute('color', exact ? '#7CFC9A' : over ? '#ff9ec4' : '#ffd166');
  };

  const mk = (label, x, y, z, color, w, parent) => {
    const bw = w || 1.25;
    const b = E('a-box', { class: 'btn', position: `${x} ${y} ${z}`, width: bw, height: 0.48, depth: 0.14, color }, parent);
    T(label, { position: '0 0 0.075', width: bw * 2.8, color: '#240b36' }, b);
    b.lab = b.lastChild;
    b.lastClickAt = 0;
    return b;
  };
  const B = {
    A: mk('Vérifier', -1.55, 1.48, -2.55, '#ffd166', 1.02),
    B: mk('Recommencer', -0.42, 1.48, -2.55, '#c77dff', 1.05),
    C: mk('Suivant', 0.72, 1.48, -2.55, '#06d6a0', 0.98),
    M: mk('Menu', 1.78, 1.48, -2.55, '#ff9ec4', 0.85)
  };
  const show = (b, on, label) => {
    const state = Boolean(on);
    b.setAttribute('visible', state);
    b.object3D.visible = state;
    b.classList.toggle('btn', state);
    if (label) {
      b.lab.setAttribute('value', label);
      const w = parseFloat(b.getAttribute('width')) || 1.05;
      b.lab.setAttribute('width', w * 2.65);
    }
  };

  // Panneau d'accueil / menu / intro / fin : un ou deux boutons
  const P = { el: E('a-entity', { position: '0 1.75 -0.5', rotation: '8 0 0' }) };
  E('a-box', { width: 3.5, height: 2.3, depth: 0.06, color: '#ffd166' }, P.el);
  E('a-box', { width: 3.36, height: 2.16, depth: 0.06, position: '0 0 0.02', color: '#2b0d3d' }, P.el);
  P.t = T('', { position: '0 0.78 0.06', width: 2.7, 'wrap-count': 36, color: '#ffd166' }, P.el);
  P.b = T('', { position: '0 0.08 0.06', width: 2.6, 'wrap-count': 48 }, P.el);
  P.btn = mk('', 0, -0.82, 0.08, '#ffd166', 1.7, P.el);
  P.btn2 = mk('', 0, -0.82, 0.08, '#06d6a0', 1.38, P.el);
  const placeBtn = (b, x, w) => {
    b.setAttribute('position', `${x} -0.82 0.08`);
    b.setAttribute('width', w);
    b.lab.setAttribute('width', w * 2.5);
  };
  const panel = (t, b, btn, fn, btn2, fn2) => {
    P.t.setAttribute('value', t);
    P.b.setAttribute('value', b);
    const tComp = P.t.components && P.t.components.text;
    const bComp = P.b.components && P.b.components.text;
    if (tComp && tComp.draw) tComp.draw();
    if (bComp && bComp.draw) bComp.draw();
    flow([P.t, P.b], 0.92, -0.44, 0.06, 0.16);
    P.fn = fn; P.fn2 = fn2 || null;
    P.el.setAttribute('visible', true);
    P.el.object3D.visible = true;
    const hb = document.getElementById('help'); if (hb) hb.style.display = 'none';
    if (btn2) { placeBtn(P.btn, -0.82, 1.34); placeBtn(P.btn2, 0.82, 1.34); }
    else placeBtn(P.btn, 0, 1.75);
    show(P.btn, true, btn);
    show(P.btn2, Boolean(btn2), btn2);
  };
  const hidePanel = () => {
    if (sys && sys.refreshRaycasters) setTimeout(() => sys.refreshRaycasters(), 40);
    P.el.setAttribute('visible', false);
    P.el.object3D.visible = false;
    P.fn = null; P.fn2 = null;
    show(P.btn, false); show(P.btn2, false);
  };

  // ---- Modes : phase 1 (balances) ou phase 2 (commande) ----
  // Les éléments marqués data-mode n'existent (visibles et cliquables) que dans leur phase.
  let override = null;   // quand la phase 2 gère les boutons, elle remplace les actions de la phase 1
  const phase2Hooks = { start: null, leave: null, active: false };
  const setMode = (n) => {
    sc.dataset.mode = String(n);
    sc.querySelectorAll('[data-mode]').forEach((el) => { el.object3D.visible = el.dataset.mode === String(n); });
    sc.querySelectorAll('[weight]').forEach((el) => {
      const owner = el.closest('[data-mode]');
      const on = !owner || owner.dataset.mode === String(n);
      const d = wdata(el);
      if (d) el.classList.toggle('grabbable', on && !d.locked);
    });
    dots.forEach((d) => { d.object3D.visible = n === 1; });
    if (sys && sys.refreshRaycasters) setTimeout(() => sys.refreshRaycasters(), 40);
  };

  // Retire les poids de la phase 1 et les portions de la phase 2 posés sur la scène (pas les étagères)
  const clear = () => {
    sc.querySelectorAll('[weight]').forEach((w) => { const d = wdata(w); if (d && !d.spawner) w.parentNode.removeChild(w); });
    sys.update();
  };
  const put = (list, side, nLocked) => list.forEach((m, k) => {
    const e = E('a-entity', { weight: `mass:${m};locked:${k < (nLocked || 0)}` }, document.getElementById('pan-' + side));
    e.dataset.pan = side;
    e.addEventListener('loaded', () => { sys.layout(side); sys.update(); });
  });

  // Anneau du plateau cible qui pulse : guide visuel pour l'enfant
  const setGuide = (side) => {
    document.querySelectorAll('#pan-left a-torus, #pan-right a-torus').forEach((t) => t.removeAttribute('animation__guide'));
    if (!side) return;
    document.querySelectorAll(`#pan-${side === 'L' ? 'left' : 'right'} a-torus`).forEach((t) =>
      t.setAttribute('animation__guide', 'property:scale;from:1 1 1;to:1.35 1.35 1.35;dir:alternate;loop:true;dur:650;easing:easeInOutSine'));
  };

  const sayVO = (text, key) => {
    if (!text) return;
    if (key && typeof VO !== 'undefined') VO.play(key);
    sc.emit('choco-say', { text, voiceOver: true, voKey: key || null });
  };
  // ---- Phase 1 : déroulé des 4 missions ----
  function start(i) {
    G.i = i; G.wrong = G.wrong || [];
    G.wrong[i] = 0;
    const c = CH[i];
    sc.emit('challenge-start', { i });
    clear(); hidePanel();
    board.setAttribute('visible', true); board.object3D.visible = true;
    board.removeAttribute('animation__in');
    board.setAttribute('animation__in', 'property:scale;from:0.88 0.88 0.88;to:1 1 1;dur:380;easing:easeOutBack');
    const hb = document.getElementById('help'); if (hb) hb.style.display = 'none';
    [barBg, barG].forEach((x) => { x.setAttribute('visible', Boolean(c.target)); x.object3D.visible = Boolean(c.target); });
    setBar(0, false, false);
    setGuide(c.target ? c.target.side : null);
    put(c.setup.left, 'left', c.setup.lockedL);
    put(c.setup.right, 'right', c.setup.lockedR);
    bTitle.setAttribute('value', c.title);
    bStory.setAttribute('value', c.story);
    bGoal.setAttribute('value', c.goal);
    bFeed.setAttribute('value', '');
    layoutBoard();
    dotsUpdate();
    show(B.A, true, c.answers ? 'Gauche' : 'Vérifier');
    show(B.B, true, c.answers ? 'Droite' : 'Recommencer');
    show(B.C, false);
    show(B.M, true, 'Menu');
    sayVO(`${c.title} ! ${c.goal || c.story}`, `p1-m${i}-start`);
  }

  function answer(a) {
    const c = CH[G.i], r = c.check({ L: sys.masses('left'), R: sys.masses('right'), answer: a });
    if (!r.ok) G.wrong[G.i] = (G.wrong[G.i] || 0) + 1;
    const n = G.wrong[G.i] || 0;
    // Après 2 erreurs, Choco donne un indice précis (jamais de punition)
    const hint = !r.ok && c.hints && n >= 2 ? c.hints[Math.min(n - 2, c.hints.length - 1)] : null;
    bFeed.setAttribute('value', r.msg);
    bFeed.setAttribute('color', r.ok ? '#7CFC9A' : '#ffd166');
    layoutBoard();
    Snd.fx(r.ok ? 'ok' : 'bad');
    sc.emit('answered', { ok: r.ok, hint });
    if (r.ok) {
      G.done[G.i] = true;
      dotsUpdate(G.i);
      board.emit('pulse');
      setGuide(null);
      show(B.A, false); show(B.B, false);
      show(B.C, true, G.i < CH.length - 1 ? 'Continuer' : 'Mon résultat');
      sayVO(`Bravo ! ${r.msg}`, 'p1-ok');
    } else {
      sayVO(hint ? `${r.msg} Indice : ${hint}` : r.msg, 'p1-bad');
    }
  }

  const finish = () => {
    sc.emit('finished');
    setGuide(null);
    board.setAttribute('visible', false); board.object3D.visible = false;
    [B.A, B.B, B.C, B.M].forEach((b) => show(b, false));
    clear();
    const n = G.done.filter(Boolean).length;
    panel(
      'GOLDEN TICKET DÉBLOQUÉ !',
      `Tu as réussi ${n} missions sur ${CH.length} dans la chocolaterie Wonka !\nRetiens : 1 kg = 1 000 g.`,
      'Rejouer', () => { G.done = []; start(0); },
      'Menu', () => menu()
    );
    sayVO(`Golden Ticket débloqué ! Tu as réussi ${n} missions sur ${CH.length} !`, 'p1-finish');
  };

  // Un seul clic par bouton toutes les 180 ms (évite les doubles clics)
  const triggerBtn = (btnEl) => {
    if (!btnEl || !btnEl.classList.contains('btn') || !isActuallyVisible(btnEl.object3D)) return;
    const now = performance.now();
    if (now - (btnEl.lastClickAt || 0) < 180) return;
    btnEl.lastClickAt = now;
    Snd.fx('btn');
    btnEl.setAttribute('scale', '0.92 0.92 0.92');
    setTimeout(() => btnEl.setAttribute('scale', '1 1 1'), 120);
    btnEl.emit('click');
  };

  // Actions des boutons de la phase 1 (ou de la phase 2 si elle a pris la main)
  const phase1Act = {
    A: () => answer(CH[G.i].answers ? 'left' : null),
    B: () => (CH[G.i].answers ? answer('right') : start(G.i)),
    C: () => (G.i < CH.length - 1 ? start(G.i + 1) : finish()),
    M: () => menu()
  };
  Object.keys(B).forEach((k) => B[k].addEventListener('click', () => (override ? override(k) : phase1Act[k]())));
  P.btn.addEventListener('click', () => { if (P.fn) P.fn(); });
  P.btn2.addEventListener('click', () => { if (P.fn2) P.fn2(); });

  // Boutons pressés avec la gâchette de la manette en VR (lab.js envoie « vr-press »)
  sc.addEventListener('vr-press', (e) => triggerBtn(e.detail.el));

  // ---- Intro, menu et accueil ----
  const intro = [
    ['Bienvenue chez Willy Wonka !', 'Ici, les Wonka Bars, Gobstoppers et rivières de chocolat exigent des pesées parfaites !', 'Suivant'],
    ['Comment jouer ?', '1. Attrape un poids sur l’étagère.\n2. Dépose-le sur un plateau.\n3. Observe : le plateau le plus lourd descend !', 'C’est parti !']
  ];
  const step = (k) => {
    if (k < intro.length) {
      panel(...intro[k], () => step(k + 1));
      sayVO(`${intro[k][0]} ${intro[k][1]}`, `intro-${k}`);
    } else {
      start(0);
    }
  };

  // Menu : Phase 1 (balances) ou Phase 2 (commande de Charlie)
  function menu() {
    if (phase2Hooks.active && phase2Hooks.leave) phase2Hooks.leave();
    override = null;
    clear();
    board.setAttribute('visible', false); board.object3D.visible = false;
    [B.A, B.B, B.C, B.M].forEach((b) => show(b, false));
    setMode(1);
    panel(
      'Choisis ta mission',
      'Phase 1 : les balances (4 défis)\nPhase 2 : la commande de Charlie (5 étapes)',
      'Phase 1', () => step(0),
      'Phase 2', () => { if (phase2Hooks.start) phase2Hooks.start(); }
    );
    sayVO('Choisis ta mission : Phase 1 les balances, ou Phase 2 la commande de Charlie.', 'menu');
  }

  // Pont vers phase2.js : affichage, boutons, mode et nettoyage
  window.WonkaUI = {
    sc, E, T, board, bTitle, bStory, bGoal, bFeed, layoutBoard,
    barBg, barG, setBar, dots, B, show, P, panel, hidePanel, Snd,
    phase2: phase2Hooks,
    setMode,
    setOverride: (fn) => { override = fn; },
    menu: () => menu(),
    clearPieces: () => clear()
  };

  sc.addEventListener('loaded', () => {
    sys = sc.systems.lab;
    const rc = new THREE.Raycaster();

    // Clic souris / tactile sur les boutons visibles
    sc.canvas.addEventListener('pointerdown', (e) => {
      if (sc.is('vr-mode') || (sys && sys.held)) return;
      const b = sc.canvas.getBoundingClientRect();
      rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), sc.camera);
      const visibleBtnObjs = [...sc.querySelectorAll('.btn')].filter((x) => isActuallyVisible(x.object3D)).map((x) => x.object3D);
      const hits = rc.intersectObjects(visibleBtnObjs, true);
      for (const h of hits) {
        if (!isActuallyVisible(h.object)) continue;
        let o = h.object;
        while (o && !(o.el && o.el.classList && o.el.classList.contains('btn'))) o = o.parent;
        if (o && o.el && isActuallyVisible(o.el.object3D)) { e.stopPropagation(); triggerBtn(o.el); break; }
      }
    });


    // --- Direct VR Touch-and-Hold Grab/Release + Button Click + Haptics ---
    let vrHeldEl = null;
    let vrHeldHand = null;
    let vrTouchHighlight = null;
    const vrLastTouchedByHand = new Map();

    function getHandAttrStr(hand) {
      if (!hand || !hand.getAttribute) return '';
      const v = hand.getAttribute('laser-controls');
      if (typeof v === 'string') return v;
      if (v && typeof v === 'object') return String(v.hand || v.model || '');
      return '';
    }
    function getHandHandedness(hand) {
      const attr = getHandAttrStr(hand);
      if (attr.includes('hand:left')) return 'left';
      if (attr.includes('hand:right')) return 'right';
      return null;
    }

    function pulseVrHaptics(hand, intensity = 0.25, durationMs = 35) {
      try {
        const xr = sc.renderer && sc.renderer.xr;
        const session = xr && xr.getSession && xr.getSession();
        if (!session || !session.inputSources) return;
        const wantedHand = getHandHandedness(hand);
        for (const src of session.inputSources) {
          if (!src || !src.gamepad) continue;
          if (wantedHand && src.handedness && src.handedness !== wantedHand) continue;
          const gp = src.gamepad;
          if (gp.hapticActuators && gp.hapticActuators[0] && typeof gp.hapticActuators[0].pulse === 'function') {
            gp.hapticActuators[0].pulse(intensity, durationMs);
          } else if (gp.vibrationActuator && typeof gp.vibrationActuator.playEffect === 'function') {
            gp.vibrationActuator.playEffect('dual-rumble', {
              duration: durationMs,
              strongMagnitude: intensity,
              weakMagnitude: intensity * 0.7
            });
          }
          if (wantedHand) break;
        }
      } catch (_) {}
    }

    function getHandWorldPos(hand, outVec) {
      const out = outVec || new THREE.Vector3();
      if (!hand || !hand.object3D) return null;
      hand.object3D.getWorldPosition(out);
      // Slight forward offset toward controller tip / palm
      const fwd = new THREE.Vector3(0, -0.02, -0.08);
      fwd.applyQuaternion(hand.object3D.getWorldQuaternion(new THREE.Quaternion()));
      out.add(fwd);
      return out;
    }

    function findTouchedGrabbable(hand, maxRadius = 0.24) {
      const hPos = getHandWorldPos(hand);
      if (!hPos) return null;
      let best = null;
      let bestDist = maxRadius;
      const wPos = new THREE.Vector3();
      const items = [...sc.querySelectorAll('.grabbable')];
      for (let i = 0; i < items.length; i++) {
        const el = items[i];
        if (!el || !el.isConnected || !el.object3D) continue;
        if (!isActuallyVisible(el.object3D)) continue;
        const owner = el.closest('[data-mode]');
        if (owner && owner.dataset.mode && sc.dataset.mode && owner.dataset.mode !== sc.dataset.mode) continue;
        el.object3D.getWorldPosition(wPos);
        const d = hPos.distanceTo(wPos);
        if (d < bestDist) {
          bestDist = d;
          best = el;
        }
      }
      return best;
    }

    function findTouchedButton(hand, maxRadius = 0.26) {
      const hPos = getHandWorldPos(hand);
      if (!hPos) return null;
      let best = null;
      let bestDist = maxRadius;
      const bPos = new THREE.Vector3();
      const btns = [...sc.querySelectorAll('.btn')];
      for (let i = 0; i < btns.length; i++) {
        const el = btns[i];
        if (!el || !el.isConnected || !el.object3D) continue;
        if (!isActuallyVisible(el.object3D)) continue;
        el.object3D.getWorldPosition(bPos);
        const d = hPos.distanceTo(bPos);
        if (d < bestDist) {
          bestDist = d;
          best = el;
        }
      }
      return best;
    }

    function findNearestGrabbableToRay(hand, maxDist = 8) {
      const rcComp = hand && hand.components && hand.components.raycaster;
      if (!rcComp || !rcComp.intersections || !rcComp.intersections.length) return null;
      for (let i = 0; i < rcComp.intersections.length; i++) {
        const hit = rcComp.intersections[i];
        if (hit.distance > maxDist) continue;
        let el = hit.object && hit.object.el;
        while (el && !(el.classList && el.classList.contains('grabbable'))) el = el.parentElement;
        if (el && isActuallyVisible(el.object3D)) return el;
      }
      return null;
    }

    function findRayButton(hand) {
      const rcComp = hand && hand.components && hand.components.raycaster;
      if (rcComp && rcComp.intersections && rcComp.intersections.length) {
        for (let i = 0; i < rcComp.intersections.length; i++) {
          let el = rcComp.intersections[i].object && rcComp.intersections[i].object.el;
          while (el && !(el.classList && el.classList.contains('btn'))) el = el.parentElement;
          if (el && isActuallyVisible(el.object3D)) return el;
        }
      }
      return null;
    }

    function setTouchVisual(el, active) {
      if (!el || !el.object3D) return;
      try {
        el.setAttribute('scale', active ? '1.12 1.12 1.12' : '1 1 1');
      } catch (_) {}
    }

    let lastVrToggleAt = 0;
    function vrGrabStart(hand) {
      if (!sys) return false;
      const now = performance.now();
      if (now - lastVrToggleAt < 120) return false;
      lastVrToggleAt = now;
      if (vrHeldEl || (sys.held && sys.held.isConnected)) {
        return vrGrabRelease(hand);
      }
      // 1. Check direct button touch first, then laser button hit
      const touchBtn = findTouchedButton(hand, 0.24);
      if (touchBtn) {
        pulseVrHaptics(hand, 0.35, 35);
        triggerBtn(touchBtn);
        return true;
      }
      const rayBtn = findRayButton(hand);
      if (rayBtn) {
        pulseVrHaptics(hand, 0.35, 35);
        triggerBtn(rayBtn);
        return true;
      }
      // 2. Touch first, then raycast fallback so distant weights can still be grabbed
      const target = findTouchedGrabbable(hand, 0.32) || findNearestGrabbableToRay(hand, 8);
      if (!target) return false;
      const picked = sys.pick(target);
      if (!picked) return false;
      vrHeldEl = picked;
      vrHeldHand = hand;
      sys.held = picked;
      // Attach directly to the joystick / controller hand
      if (hand && hand.object3D && picked.object3D) {
        hand.object3D.attach(picked.object3D);
        picked.object3D.position.set(0, -0.02, -0.10);
        picked.object3D.rotation.set(0, 0, 0);
      }
      setTouchVisual(picked, true);
      pulseVrHaptics(hand, 0.45, 45);
      return true;
    }

    function vrGrabRelease(hand) {
      if (!sys || !vrHeldEl) return false;
      if (hand && vrHeldHand && hand !== vrHeldHand) return false;
      const el = vrHeldEl;
      vrHeldEl = null;
      vrHeldHand = null;
      sys.held = null;
      setTouchVisual(el, false);
      try {
        sys.drop(el);
      } catch (_) {}
      pulseVrHaptics(hand, 0.22, 25);
      return true;
    }

    function pickHandForSource(inputSource) {
      const hands = [...sc.querySelectorAll('[laser-controls]')];
      if (!hands.length) return null;
      if (inputSource && inputSource.handedness) {
        const match = hands.find((h) => getHandAttrStr(h).includes(inputSource.handedness));
        if (match) return match;
      }
      return hands[1] || hands[0];
    }

    function bindVrTouchControls() {
      sc.querySelectorAll('[laser-controls]').forEach((hand) => {
        if (hand.__vrTouchBound) return;
        hand.__vrTouchBound = true;

        const onPress = () => { vrGrabStart(hand); };
        const onRelease = () => { vrGrabRelease(hand); };

        hand.addEventListener('triggerdown', onPress);
        hand.addEventListener('triggerup', onRelease);
        hand.addEventListener('gripdown', onPress);
        hand.addEventListener('gripup', onRelease);
      });
    }

    function bindXrSessionTouch() {
      const xr = sc.renderer && sc.renderer.xr;
      const session = xr && xr.getSession && xr.getSession();
      if (!session || session.__wonkaTouchSessionBound) return;
      session.__wonkaTouchSessionBound = true;

      session.addEventListener('selectstart', (ev) => {
        const hand = pickHandForSource(ev.inputSource);
        if (hand) vrGrabStart(hand);
      });
      session.addEventListener('selectend', (ev) => {
        const hand = pickHandForSource(ev.inputSource);
        vrGrabRelease(hand);
      });
      session.addEventListener('squeezestart', (ev) => {
        const hand = pickHandForSource(ev.inputSource);
        if (hand) vrGrabStart(hand);
      });
      session.addEventListener('squeezeend', (ev) => {
        const hand = pickHandForSource(ev.inputSource);
        vrGrabRelease(hand);
      });
    }

    // Subtle hover ring on the touched element in VR so the user sees what their hand is on
    const vrTouchTick = () => {
      if (sc.is('vr-mode')) {
        const hands = [...sc.querySelectorAll('[laser-controls]')];
        let touched = null;
        for (let i = 0; i < hands.length; i++) {
          const g = findTouchedGrabbable(hands[i], 0.24);
          if (g) { touched = g; break; }
        }
        if (vrTouchHighlight && vrTouchHighlight !== touched && vrTouchHighlight !== vrHeldEl) {
          setTouchVisual(vrTouchHighlight, false);
        }
        vrTouchHighlight = touched;
        if (vrTouchHighlight && vrTouchHighlight !== vrHeldEl) {
          setTouchVisual(vrTouchHighlight, true);
        }
      }
      requestAnimationFrame(vrTouchTick);
    };
    requestAnimationFrame(vrTouchTick);

    bindVrTouchControls();
    let welcomePlayedOnVr = false;
    const playWelcomeInVr = () => {
      if (welcomePlayedOnVr) return;
      welcomePlayedOnVr = true;
      Snd.start();
      if (typeof VO !== 'undefined' && VO.play) VO.play('welcome');
    };
    sc.addEventListener('enter-vr', () => {
      vrHeldEl = null;
      vrHeldHand = null;
      if (sys) sys.held = null;
      bindVrTouchControls();
      setTimeout(bindXrSessionTouch, 150);
      playWelcomeInVr();
    });
    const vrBtn = sc.canvas && sc.canvas.parentElement && sc.canvas.parentElement.querySelector('.a-enter-vr-button');
    if (vrBtn) {
      vrBtn.addEventListener('click', () => {
        Snd.start();
        setTimeout(playWelcomeInVr, 250);
      }, { passive: true });
    }
    sc.addEventListener('exit-vr', () => {
      if (vrHeldEl && sys) {
        const el = vrHeldEl;
        vrHeldEl = null;
        vrHeldHand = null;
        sys.held = null;
        setTouchVisual(el, false);
        try { sys.drop(el); } catch (_) {}
      }
    });

    const pick = sys.pick.bind(sys), drop = sys.drop.bind(sys);
    sys.pick = (el) => { Snd.fx('grab'); sc.emit('weight-grabbed'); return pick(el); };
    sys.drop = (el) => { Snd.fx('drop'); drop(el); sc.emit('weight-dropped', { el }); };

    sc.addEventListener('balance-changed', (e) => {
      const same = e.detail.left === e.detail.right && e.detail.left > 0;
      document.getElementById('pivot').setAttribute('color', same ? '#3ddc84' : '#ef476f');
      const c = CH[G.i];
      if (c && c.target) {
        const val = c.target.side === 'L' ? e.detail.left : e.detail.right;
        setBar(val / c.target.g, val === c.target.g, val > c.target.g);
      }
    });

    decor();
    board.setAttribute('visible', false); board.object3D.visible = false;
    [B.A, B.B, B.C, B.M].forEach((b) => show(b, false));

    // Les étagères de la phase 1 n'existent que dans la phase 1
    sc.querySelectorAll('[weight]').forEach((w) => {
      const d = wdata(w);
      if (d && d.spawner && !d.ing) w.dataset.mode = '1';
    });
    setMode(1);

    panel('Wonka Balance Factory', 'Aide Choco à préparer les pesées de Willy Wonka et décroche ton Golden Ticket !', 'Jouer !', () => { Snd.start(); menu(); });
    sc.emit('choco-say', { text: 'Bienvenue dans Wonka Balance Factory ! Aide Choco à préparer les pesées et décroche ton Golden Ticket !', voiceOver: false, voKey: 'welcome' });
  });
});
