// Phase 2 « La commande de Charlie » : garde-manger, bol de mélange, 5 étapes et badge final.
// S'appuie sur window.WonkaUI (game.js), window.Phase2Logic (phase2-logic.js) et le système « lab » (lab.js).
window.addEventListener('DOMContentLoaded', () => {
  const sc = document.querySelector('a-scene');
  const W = window.WonkaUI, L = window.Phase2Logic, CFG = window.CFG;
  if (!sc || !W || !L) return;
  const E = W.E;
  // Bol un peu décalé vers la droite et zone de dépôt plus généreuse (sans chevaucher le plateau droit)
  const BOWL = { x: 1.98, y: 1.04, z: -1.12, r: 0.45 };               // bol plus haut et un peu plus grand à droite de l'utilisateur
  const PANTRY = { x: -4.65, y: 0.0, z: -1.25 };                    // garde-manger décalé à gauche pour encourager le déplacement
  const ROWS = [{ id: 'cacao', z: -1.05 }, { id: 'sucre', z: -1.35 }, { id: 'lait', z: -1.65 }];
  const COL = { 100: -5.02, 250: -4.72, 500: -4.42 };
  const SNAP_DEFAULT = CFG.SNAP_RADIUS;                   // colonne de chaque taille de portion

  // Données d'une portion, ou null si son composant n'est pas (encore) initialisé
  const wd = (el) => (el.components && el.components.weight ? el.components.weight.data : null);

  const S = {
    on: false, stage: 0, ing: 0, bowl: L.emptyBowl(), mistakes: 0,
    quiz: null, busy: false, seen: {}, done: [false, false, false, false, false]
  };
  let bowlG = null, pile = null, bowlRing = null, bowlLbl = null, zone = null, stars = [];

  // ---------- Affichage ----------
  let voiceTimer = null;
  let activeUtterance = null;
  let cachedFrVoice = null;

  const pickFrenchVoice = () => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
      const voices = window.speechSynthesis.getVoices() || [];
      if (!voices.length) return null;
      cachedFrVoice = voices.find((v) => /^fr(-|_|$)/i.test(v.lang)) || voices[0] || null;
      return cachedFrVoice;
    } catch (_) {
      return null;
    }
  };

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    pickFrenchVoice();
    if (window.speechSynthesis.addEventListener) {
      window.speechSynthesis.addEventListener('voiceschanged', pickFrenchVoice);
    }
  }

  const unlockSpeech = () => {
    try {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      pickFrenchVoice();
      if (window.speechSynthesis.paused && window.speechSynthesis.resume) {
        window.speechSynthesis.resume();
      }
    } catch (_) {}
  };
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => {
    window.addEventListener(ev, unlockSpeech, { passive: true });
  });

  const playVoiceFallbackTone = () => {
    if (voiceTimer) clearTimeout(voiceTimer);
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) {
        const ctx = new C();
        const now = ctx.currentTime;
        [523.25, 659.25, 783.99].forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.11);
          gain.gain.setValueAtTime(0.0001, now + idx * 0.11);
          gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.11 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.11);
          osc.stop(now + idx * 0.11 + 0.24);
        });
        setTimeout(() => ctx.close().catch(() => {}), 800);
        return;
      }
    } catch (_) {}
    W.Snd.fx('btn');
    voiceTimer = setTimeout(() => W.Snd.fx('ok'), 220);
  };

  const speakMascot = (text, opts = {}) => {
    if (!text) return;
    const key = (opts && opts.voKey) || null;
    if (key && window.WonkaVOPlayer && typeof window.WonkaVOPlayer.play === 'function') {
      window.WonkaVOPlayer.play(key);
    }
    sc.emit('choco-say', { text, voiceOver: Boolean(opts && opts.voiceOver), voKey: key });
  };
  const say = (t, voiceOver = true, voKey = null) => speakMascot(t, { voiceOver, voKey });
  const showBoard = (on) => { W.board.setAttribute('visible', on); W.board.object3D.visible = on; };
  const feedColor = (s) => (s === 'exact' ? '#7CFC9A' : (s === 'over' || s === 'high' || s === 'other') ? '#ffb347' : '#ffd166');
  const setText = (title, story, goal, feed) => {
    W.bTitle.setAttribute('value', title || '');
    W.bStory.setAttribute('value', story || '');
    W.bGoal.setAttribute('value', goal || '');
    W.bFeed.setAttribute('value', feed || '');
    W.bFeed.setAttribute('color', '#ffd166');
    W.layoutBoard();
  };
  const setFeed = (msg, state) => {
    W.bFeed.setAttribute('value', msg);
    W.bFeed.setAttribute('color', feedColor(state));
    W.layoutBoard();
  };
  // Trois boutons : A, B, C ; un libellé vide cache le bouton
  const setQuizLayout = (active) => {
    ['A', 'B', 'C'].forEach((k) => {
      const el = W.B[k];
      if (!el) return;
      el.setAttribute('width', active ? 1.02 : 1.05);
      el.setAttribute('height', active ? 0.38 : 0.48);
      el.setAttribute('position', active
        ? `${k === 'A' ? -1.42 : k === 'C' ? 1.42 : 0} 1.42 -2.7`
        : `${k === 'A' ? -1.35 : k === 'C' ? 1.35 : 0} 1.38 -2.7`);
    });
  };
  const setBtns = (a, b, c) => {
    if (!a && !b && !c) setQuizLayout(false);
    [['A', a], ['B', b], ['C', c]].forEach(([k, lab]) => W.show(W.B[k], Boolean(lab), lab || undefined));
  };
  const recipeText = () => {
    const parts = L.RECIPE.map((r) => `${L.fmt(r.g)} de ${L.INGREDIENTS[r.id].name}`);
    return parts.slice(0, -1).join(', ') + ' et ' + parts[parts.length - 1];
  };
  const sumText = () => {
    const t = L.recipeTotal();
    return `${L.RECIPE.map((r) => L.fmt(r.g)).join(' + ')} = ${L.fmt(t)} = ${L.kgText(t)}`;
  };
  const statusText = () => L.RECIPE.map((r) => `${L.INGREDIENTS[r.id].label} : ${S.seen[r.id] ? 'OK' : 'pas encore'}`).join('  ·  ');

  // ---------- Construction de la scène (une fois) ----------
  function buildPantry() {
    // Le garde-manger est tourné légèrement vers l'utilisateur pour une perspective confortable
    const pan = E('a-entity', { 'data-mode': '2' });
    const px = PANTRY.x, pz = PANTRY.z;
    const station = E('a-entity', { position: `${px} 0 ${pz}`, rotation: '0 34 0' }, pan);
    E('a-box', { position: '0 0.45 0', width: 1.35, height: 0.9, depth: 0.95, color: '#7a4228' }, station);
    E('a-box', { position: '0 0.95 0', width: 1.48, height: 0.1, depth: 1.08, color: '#5a2e18' }, station);
    // Deux étagères de bocaux à l'arrière du garde-manger
    [1.4, 1.9].forEach((y) => {
      E('a-box', { position: `0 ${y} -0.48`, width: 1.45, height: 0.05, depth: 0.25, color: '#5a2e18' }, station);
      ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#c77dff'].forEach((c, i) =>
        E('a-cylinder', { position: `${-0.55 + i * 0.275} ${y + 0.13} -0.48`, radius: 0.07, height: 0.22, color: c, opacity: 0.85 }, station));
    });
    // Une rangée par ingrédient : nom gravé sur le plan de travail, puis les portions
    ROWS.forEach((row) => {
      const ing = L.INGREDIENTS[row.id];
      const rz = row.z - pz;
      E('a-text', { value: ing.short, align: 'center', color: '#fff3e0', width: 0.34, 'wrap-count': 8, rotation: '-90 0 0', position: `-0.56 1.006 ${rz}` }, station);
      L.PORTIONS.forEach((m) => E('a-entity', {
        weight: `mass:${m};spawner:true;ing:${row.id}`,
        position: `${(COL[m] - px) * 0.72} ${1 + CFG.SIZE[m][1] / 2} ${rz}`
      }, station));
    });
    // Repères au sol pour guider les déplacements : Gauche (ingrédients), Centre (balance), Avant-droit (bol)
    E('a-ring', { position: `${px} 0.015 ${pz + 0.62}`, rotation: '-90 0 0', 'radius-inner': 0.36, 'radius-outer': 0.46, color: '#ffd166', opacity: 0.75 }, pan);
    E('a-text', { value: 'INGRÉDIENTS', align: 'center', color: '#ffd166', width: 1.4, rotation: '-90 0 0', position: `${px} 0.02 ${pz + 0.62}` }, pan);
    E('a-ring', { position: `${BOWL.x} 0.015 ${BOWL.z + 0.62}`, rotation: '-90 0 0', 'radius-inner': 0.43, 'radius-outer': 0.54, color: '#06d6a0', opacity: 0.65 }, pan);
    E('a-text', { value: 'BOL RECETTE', align: 'center', color: '#06d6a0', width: 1.25, rotation: '-90 0 0', position: `${BOWL.x} 0.02 ${BOWL.z + 0.65}` }, pan);
  }

  function buildBowl() {
    // Petite table d'appoint plus haute et un peu plus large à droite pour supporter le bol
    const tableG = E('a-entity', { position: `${BOWL.x} 0 ${BOWL.z}`, rotation: '0 -24 0', 'data-mode': '2' });
    E('a-cylinder', { position: '0 0.61 0', radius: 0.45, height: 0.07, material: 'color:#6b3a22;roughness:0.55' }, tableG);
    E('a-torus', { position: '0 0.645 0', rotation: '90 0 0', radius: 0.45, 'radius-tubular': 0.018, material: 'color:#e6b84c;metalness:0.75;roughness:0.25' }, tableG);
    E('a-cylinder', { position: '0 0.31 0', radius: 0.068, height: 0.62, material: 'color:#4a2514;roughness:0.6' }, tableG);
    E('a-cylinder', { position: '0 0.025 0', radius: 0.27, height: 0.05, material: 'color:#c8932b;metalness:0.75;roughness:0.25' }, tableG);

    bowlG = E('a-entity', { position: `${BOWL.x} ${BOWL.y - 0.39} ${BOWL.z}`, scale: '1.14 1.14 1.14', 'data-mode': '2' });
    // Socle & pieds dorés pour ancrer le bol sur la table
    E('a-cylinder', { position: '0 0.02 0', radius: 0.145, height: 0.04, material: 'color:#c8932b;metalness:0.75;roughness:0.25' }, bowlG);
    E('a-cylinder', { position: '0 0.055 0', radius: 0.075, height: 0.05, material: 'color:#e6b84c;metalness:0.7;roughness:0.3' }, bowlG);
    // Coque du bol plus large et contrastée (extérieur crème/ivoire, liserés dorés)
    E('a-cylinder', { position: '0 0.125 0', radius: 0.255, height: 0.15, 'open-ended': false, material: 'color:#fff8ec;roughness:0.32;metalness:0.08' }, bowlG);
    E('a-torus', { position: '0 0.11 0', rotation: '90 0 0', radius: 0.245, 'radius-tubular': 0.014, material: 'color:#e6b84c;metalness:0.75;roughness:0.25' }, bowlG);
    // Deux anses latérales pour lire immédiatement le bol en 3D
    [-1, 1].forEach((side) => {
      E('a-torus', {
        position: `${side * 0.265} 0.145 0`,
        rotation: '0 90 0',
        arc: 180,
        radius: 0.055,
        'radius-tubular': 0.014,
        material: 'color:#ffd166;metalness:0.75;roughness:0.25'
      }, bowlG);
    });
    // Bord supérieur doré + intérieur chocolat profond
    E('a-torus', { position: '0 0.202 0', rotation: '90 0 0', radius: 0.255, 'radius-tubular': 0.022, material: 'color:#ffd166;metalness:0.8;roughness:0.2' }, bowlG);
    E('a-cylinder', { position: '0 0.194 0', radius: 0.235, height: 0.014, material: 'color:#2a1208;roughness:0.55' }, bowlG);
    // Étiquette flottante discrète au-dessus du bol
    bowlLbl = E('a-text', { value: 'BOL · 0 g', align: 'center', color: '#ffd166', width: 1.35, position: '0 0.36 0' }, bowlG);
    // Le tas de préparation : sa hauteur suit la masse dans le bol
    pile = E('a-cylinder', { position: '0 0.22 0', radius: 0.21, height: 0.075, scale: '1 0.05 1', material: 'color:#f3d9a8;roughness:0.85' }, bowlG);
    // Anneau doré au sol/bord du bol : il pulse pendant la pesée pour montrer où verser
    bowlRing = E('a-torus', { position: '0 0.19 0', rotation: '90 0 0', radius: 0.35, 'radius-tubular': 0.015, material: 'color:#ffd166;emissive:#ffd166;emissiveIntensity:0.75' }, bowlG);
  }

  function buildStars() {
    // 5 étoiles : une par étape, dorées quand l'étape est réussie
    stars = [0, 1, 2, 3, 4].map((i) => E('a-entity', {
      star: 'size:0.1;color:#6b5a4e', position: `${-0.8 + i * 0.4} -0.78 0.1`, 'data-mode': '2'
    }, W.board));
  }

  // ---------- État visuel ----------
  function setRing(on) {
    if (!bowlRing) return;
    bowlRing.removeAttribute('animation__guide');
    if (on) bowlRing.setAttribute('animation__guide', 'property:scale;from:1 1 1;to:1.15 1.15 1.15;dir:alternate;loop:true;dur:600;easing:easeInOutSine');
  }
  function refreshBowl() {
    const total = L.bowlTotal(S.bowl);
    if (bowlLbl) {
      bowlLbl.setAttribute('value', total > 0 ? `BOL · ${L.fmt(total)}` : 'BOL · 0 g');
    }
    if (!pile) return;
    const k = 0.05 + 0.95 * Math.min(1, total / L.recipeTotal());
    pile.setAttribute('scale', `1 ${k.toFixed(3)} 1`);
    pile.setAttribute('position', `0 ${(0.16 + 0.03 * k).toFixed(3)} 0`);
  }
  function refreshStars() {
    stars.forEach((s, i) => s.setAttribute('star', 'color', S.done[i] ? '#ffd166' : '#6b5a4e'));
  }
  function completeStage(n) {
    S.done[n - 1] = true;
    refreshStars();
    const s = stars[n - 1];
    if (s) { s.removeAttribute('animation__earn'); s.setAttribute('animation__earn', 'property:scale;from:1.6 1.6 1.6;to:1 1 1;dur:520;easing:easeOutBack'); }
  }
  function removeIngPieces() {
    sc.querySelectorAll('[weight]').forEach((w) => {
      const d = wd(w);
      if (d && !d.spawner && d.ing && w.parentNode) w.parentNode.removeChild(w);
    });
  }
  // Portion versée : elle s'enfonce dans le bol puis disparaît
  function consume(el) {
    el.classList.remove('grabbable');
    el.setAttribute('animation__sink', `property:position;to:${BOWL.x} ${BOWL.y - 0.25} ${BOWL.z};dur:380;easing:easeInQuad`);
    el.setAttribute('animation__shrink', 'property:scale;to:0.05 0.05 0.05;dur:380');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 420);
  }
  function sparkles() {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const s = E('a-sphere', {
        position: `${BOWL.x + Math.cos(a) * 0.28} ${BOWL.y + 0.2} ${BOWL.z + Math.sin(a) * 0.28}`,
        radius: 0.02, material: 'color:#ffd166;emissive:#ffd166;emissiveIntensity:1',
        animation: `property:position;to:${(BOWL.x + Math.cos(a) * 0.4).toFixed(3)} ${BOWL.y + 0.6} ${(BOWL.z + Math.sin(a) * 0.4).toFixed(3)};dur:1200;easing:easeOutQuad`
      }, sc);
      setTimeout(() => { if (s.parentNode) s.parentNode.removeChild(s); }, 1300);
    }
  }

  // ---------- Pesée : retour en direct sur la balance ----------
  function updateWeigh() {
    if (!S.on || S.stage !== 3 || S.busy) return;
    const id = L.RECIPE[S.ing].id;
    let on = 0, other = 0;
    sc.querySelectorAll('[weight]').forEach((w) => {
      if (!w.dataset.pan) return;                 // seulement les portions posées sur un plateau
      const d = wd(w);
      if (!d || d.spawner) return;
      if (d.ing === id) on += d.mass; else other += d.mass;
    });
    const f = L.weighFeedback(id, on, other);
    setFeed(f.msg, f.state);
  }

  // Stage 2 : une portion déposée sur la table de travail compte comme « apportée »
  function onDropped(e) {
    if (!S.on || S.stage !== 2) return;
    const el = e.detail && e.detail.el;
    if (!el || !el.parentNode || el.dataset.pan) return;
    const d = wd(el);
    if (!d || !d.ing || d.spawner) return;
    const p = el.object3D.position;
    const onTable = p.x > -5.65 && p.x < 2.55 && p.z < -0.45 && p.z > -2.45;
    if (!onTable || S.seen[d.ing]) return;
    S.seen[d.ing] = true;
    W.bGoal.setAttribute('value', statusText());
    W.layoutBoard();
    if (L.RECIPE.every((r) => S.seen[r.id])) {
      setBtns('Menu', null, 'Peser !');
      say('Bravo ! Tu as réuni tous les ingrédients à gauche. Avance vers la balance pour peser !', true, 'p2-gather-done');
    } else {
      say(`Bien ! Il reste à apporter : ${L.RECIPE.filter((r) => !S.seen[r.id]).map((r) => L.INGREDIENTS[r.id].label).join(', ')}.`, false, 'p2-gather-rem');
    }
  }

  // Stage 3 : une portion lâchée au-dessus du bol est acceptée (ou refusée si elle est de la mauvaise sorte)
  function onPour(el) {
    if (!S.on || S.stage !== 3 || S.busy) return false;
    const d = wd(el);
    if (!d || !d.ing) return false;
    const id = d.ing;
    const cur = L.RECIPE[S.ing].id;
    if (id !== cur) {
      W.Snd.fx('bad');
      say(`Pas encore ! Pèse d’abord le ${L.INGREDIENTS[cur].name}.`, false, 'p2-weigh-wrong');
      return false;                               // la portion retombe sur la table
    }
    S.bowl = L.pour(S.bowl, id, d.mass);
    consume(el);
    refreshBowl();
    const f = L.pourFeedback(id, S.bowl[id]);
    setFeed(f.msg, f.state);
    if (f.state === 'over') {
      S.mistakes++;
      W.Snd.fx('bad');
      sc.emit('answered', { ok: false, hint: null });
      say('Presque ! Vide le bol et recommence.', false, 'p2-weigh-reset');
    } else if (f.state === 'exact') {
      W.Snd.fx('ok');
      sc.emit('answered', { ok: true });
      nextIngredient();
    } else {
      say(`Continue ! Il manque encore du ${L.INGREDIENTS[id].name}.`, false, 'p2-weigh-more');
    }
    return true;
  }

  function startWeighing() {
    setRing(true);
    const r = L.RECIPE[S.ing], ing = L.INGREDIENTS[r.id];
    setText(`Étape 3/5 · Pèse le ${ing.name}`,
      `Objectif : ${L.fmt(r.g)} de ${ing.name}. Pose les portions sur la balance.`,
      'Quand la pesée est juste, touche la portion puis touche le bol pour la verser.', '');
    setBtns('Vider le bol', null, null);
    say(S.ing === 0 ? 'Commence par le cacao !' : `Maintenant, le ${ing.name} !`, false, 'p2-weigh-start');
    updateWeigh();
  }

  // « Vider le bol » : efface seulement l'ingrédient en cours, pour recommencer
  function emptyCurrent() {
    const id = L.RECIPE[S.ing].id;
    S.bowl = L.clearIngredient(S.bowl, id);
    refreshBowl();
    say('Pas de souci ! Recommence avec la bonne quantité.', false, 'p2-weigh-retry');
    updateWeigh();
  }

  function nextIngredient() {
    S.busy = true;
    if (S.ing < L.RECIPE.length - 1) {
      S.ing++;
      setTimeout(() => { S.busy = false; startWeighing(); }, 1200);
    } else {
      completeStage(3);
      say('Hourra ! Tout est bien pesé dans le bol ! À nous le grand mélange magique !', true, 'p2-weigh-done');
      setTimeout(() => { S.busy = false; goMix(); }, 1350);
    }
  }

  // ---------- Étapes ----------
  function goStage(n) {
    setRing(false);
    S.stage = n; S.quiz = null; S.busy = false;
    showBoard(true);
    const title = `Étape ${n}/5 · ${L.STAGE_TITLES[n - 1]}`;
    if (n === 1) {
      setText(title, `Charlie veut une grande tablette au chocolat. Recette : ${recipeText()}.`,
        'Prépare exactement cette recette avec la balance.', '');
      setBtns('Menu', null, 'C’est noté !');
      say('Charlie compte sur toi ! Lis bien la recette.', false, 'p2-recipe-start');
    } else if (n === 2) {
      setText(title, 'Touche une portion sur le garde-manger (à gauche) pour la prendre, puis touche la table pour la poser.',
        statusText(), '');
      setBtns('Menu', null, null);
      say('Les grandes et les petites portions sont sur les étagères !', false, 'p2-shelves');
    } else if (n === 3) {
      S.ing = 0;
      startWeighing();
    }
  }

  function goMix() {
    setRing(false);
    S.stage = 4; S.quiz = null; S.busy = false;
    setText('Étape 4/5 · Le mélange', `Le bol contient ${recipeText()}.`,
      'Appuie sur « Mélanger » pour bien mélanger !', '');
    setBtns(null, null, 'Mélanger !');
    say('Ton bol est prêt. Mélange !', false, 'p2-mix-ready');
  }

  // Animation de mélange : le bol tourne, des étincelles montent, puis le calcul commence
  function mix() {
    S.busy = true;
    setBtns(null, null, null);
    setText('Étape 4/5 · Le mélange', 'Mélange en cours… le chocolat tourne !', '', '');
    bowlG.setAttribute('animation__mix', 'property:rotation;from:0 0 0;to:0 360 0;dur:900;loop:3;easing:easeInOutQuad');
    sparkles();
    W.Snd.fx('ok');
    say('Tourne, tourne le bol !', false, 'p2-mix-spin');
    setTimeout(() => { bowlG.removeAttribute('animation__mix'); S.busy = false; askQuiz('total'); }, 3000);
  }

  function askQuiz(kind) {
    const q = L.QUIZ[kind];
    const arr = L.arrange(q.options, q.correct);
    S.quiz = { kind, wrong: 0, map: arr.map };
    if (kind === 'total') {
      const expr = L.RECIPE.map((r) => L.fmt(r.g)).join(' + ');
      setText('Étape 4/5 · Le poids total', `Calcule : ${expr} = ?`,
        'Choisis la bonne réponse.', '');
      say(`Devine malin ! Combien font ${expr} ? Choisis la réponse qui brille !`, true, 'p2-q-total');
    } else {
      const totalStr = L.fmt(L.recipeTotal());
      setText('Étape 4/5 · En kilogrammes', `Le mélange pèse ${totalStr}.`,
        'Combien de kilogrammes cela fait-il ?', '');
      say(`Trop fort ! Le bol pèse ${totalStr}. À ton avis, ça fait combien de kilogrammes ?`, true, 'p2-q-kg');
    }
    setQuizLayout(true);
    setBtns(arr.map.A, arr.map.B, arr.map.C);
  }

  function answerQuiz(key) {
    const q = S.quiz;
    if (!q || S.busy) return;
    const r = L.quizFeedback(q.kind, q.map[key], q.wrong);
    setFeed(r.msg, r.ok ? 'exact' : 'high');
    if (r.ok) {
      S.busy = true; S.quiz = null;
      W.Snd.fx('ok');
      sc.emit('answered', { ok: true });
      setBtns(null, null, null);
      setTimeout(() => {
        if (q.kind === 'total') {
          S.busy = false;
          askQuiz('kg');
        } else {
          completeStage(4);
          say('Bien joué pour le calcul en kilogrammes ! Vérifions maintenant la commande de Charlie.', true, 'p2-quiz-ok');
          setTimeout(() => {
            S.busy = false;
            goValidate();
          }, 4200);
        }
      }, 2200);
    } else {
      q.wrong++; S.mistakes++;
      W.Snd.fx('bad');
      sc.emit('answered', { ok: false, hint: r.msg });
    }
  }

  // Étape 5 : comparaison avec la commande
  function goValidate() {
    S.stage = 5; S.quiz = null; S.busy = false;
    const c = L.orderCheck(S.bowl);
    if (!c.ok) {
      // Un ingrédient ne correspond pas : on l'efface et on reprend sa pesée
      const bad = c.lines.find((l) => !l.ok);
      S.bowl = L.clearIngredient(S.bowl, bad.id);
      refreshBowl();
      S.ing = L.RECIPE.findIndex((r) => r.id === bad.id);
      S.done[3] = false; refreshStars();
      S.stage = 3;
      say(`Il faut corriger : ${bad.name} ${bad.msg}.`, false, 'p2-check-bad');
      startWeighing();
      return;
    }
    completeStage(5);
    const lines = c.lines.map((l) => `${l.name} : ${L.fmt(l.prepared)} sur ${L.fmt(l.ordered)}, OK`);
    setText('Étape 5/5 · La validation', lines.join('\n'),
      `Total : ${L.fmt(c.preparedTotal)} = ${L.kgText(c.preparedTotal)}. Bravo !`,
      'Commande prête pour Charlie !');
    setBtns(null, null, 'Voir mon badge');
    W.Snd.fx('ok');
    sc.emit('answered', { ok: true });
    say('Youpi ! Charlie va adorer ton chocolat ! Viens vite chercher ton badge !', true, 'p2-finish');
  }

  // Badge final (écran de bilan)
  function showBadge() {
    S.busy = false;
    const n = L.stars(S.mistakes);
    showBoard(false);
    setBtns(null, null, null);
    W.panel('BADGE CHOCOLATIER !',
      `Charlie est ravi : commande livrée !\nTu as préparé ${L.kgText(L.recipeTotal())} de chocolat : ${sumText()}.\nTon score : ${n} étoile${n > 1 ? 's' : ''} sur 3.`,
      'Rejouer', () => { W.hidePanel(); startPhase2(); },
      'Menu', () => W.menu());
  }

  // Dispatch des boutons quand la phase 2 a la main
  function onBtn(k) {
    if (!S.on || S.busy) return;
    switch (S.stage) {
      case 1:
        if (k === 'A') return W.menu();
        if (k === 'C') { completeStage(1); say('Étape 1 validée ! Tourne-toi vers le garde-manger à gauche pour chercher les ingrédients.', true, 'p2-s1-ok'); return goStage(2); }
        return;
      case 2:
        if (k === 'A') return W.menu();
        if (k === 'C') { completeStage(2); say('Étape 2 validée ! Reviens au centre pour peser chaque ingrédient sur la balance.', true, 'p2-s2-ok'); return goStage(3); }
        return;
      case 3:
        if (k === 'A') emptyCurrent();
        return;
      case 4:
        if (S.quiz) return answerQuiz(k);
        if (k === 'C') mix();
        return;
      case 5:
        if (k === 'C') showBadge();
        return;
      default:
        return;
    }
  }

  // Une portion lâchée hors de la table, du bol et de la balance retourne sur son étagère
  function onLost(el) {
    el.classList.remove('grabbable');
    el.setAttribute('animation__back', 'property:position;to:-4.65 1.15 -1.25;dur:450;easing:easeInOutQuad');
    el.setAttribute('animation__shrink', 'property:scale;to:0.05 0.05 0.05;dur:450');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 500);
    say('Pas de souci : la portion retourne sur l’étagère.', false, 'p2-return');
  }

  // ---------- Entrée et sortie de la phase 2 ----------
  function startPhase2() {
    removeIngPieces();
    sys().update();
    W.setMode(2);
    S.on = true; S.stage = 0; S.ing = 0; S.mistakes = 0; S.seen = {};
    S.done = [false, false, false, false, false];
    S.bowl = L.emptyBowl(); S.quiz = null; S.busy = false;
    zone.active = true;
    W.phase2.active = true;
    setTimeout(() => {
      if (sc.systems && sc.systems.lab && sc.systems.lab.refreshRaycasters) {
        sc.systems.lab.refreshRaycasters();
      }
    }, 100);
    W.setOverride(onBtn);
    sys().tapToPlace = true; sys().onLost = onLost;   // toucher pour prendre, toucher pour poser
    CFG.SNAP_RADIUS = 0.34;                           // plateaux plus faciles à atteindre
    zone.r = BOWL.r;
    [W.barBg, W.barG].forEach((x) => { x.setAttribute('visible', false); x.object3D.visible = false; });
    refreshBowl(); refreshStars();
    showBoard(false);
    setBtns(null, null, null);
    if (window.WonkaVOPlayer && typeof window.WonkaVOPlayer.play === 'function') {
      window.WonkaVOPlayer.play('p2-start');
    }
    W.panel('La commande de Charlie',
      'Charlie veut un grand gâteau au chocolat !\nTu vas chercher les ingrédients, les peser et les mélanger.\nAstuce : touche une portion pour la prendre, puis touche la balance ou le bol pour la poser.\nDurée : environ 5 à 7 minutes.',
      'C’est parti !', () => {
        if (window.WonkaVOPlayer && typeof window.WonkaVOPlayer.stop === 'function') {
          window.WonkaVOPlayer.stop();
        }
        W.hidePanel();
        goStage(1);
      });
  }

  function leavePhase2() {
    sys().tapToPlace = false; sys().onLost = null;
    CFG.SNAP_RADIUS = SNAP_DEFAULT; setRing(false);
    S.on = false; S.busy = false; S.quiz = null;
    zone.active = false;
    W.phase2.active = false;
    W.setOverride(null);
    removeIngPieces();
    S.bowl = L.emptyBowl(); refreshBowl();
    if (bowlG) bowlG.removeAttribute('animation__mix');
    sys().update();
  }

  const sys = () => sc.systems.lab;

  sc.addEventListener('loaded', () => {
    buildPantry(); buildBowl(); buildStars();
    zone = { x: BOWL.x, z: BOWL.z, r: BOWL.r, active: false, accept: onPour };
    sys().zones.push(zone);
    W.phase2.start = startPhase2;
    W.phase2.leave = leavePhase2;
    sc.addEventListener('weight-dropped', onDropped);
    sc.addEventListener('balance-changed', updateWeigh);
    refreshBowl(); refreshStars();
    W.setMode(1);   // au départ, seule la phase 1 est visible
  });
});