// Mascotte Choco (bras, joues, sourire), aides visuelles, confettis dorés, survol fiable
window.addEventListener('DOMContentLoaded', () => {
  const sc = document.querySelector('a-scene');
  const E = (tag, at, parent) => { const e = document.createElement(tag); for (const k in at) e.setAttribute(k, at[k]); (parent || sc).appendChild(e); return e; };
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const TIPS = [
    'Pose des poids à droite. Le plus lourd descend !',
    'Il y a déjà 500 g. Complète pour équilibrer !',
    'Regarde la balance : quel plateau descend ?',
    'Utilise seulement des poids de 500 g. Compte-les !'
  ];
  const ENCOURAGE = ['Pas encore ! Essaie encore, tu es tout près !', 'Bien essayé ! Regarde la balance et réessaie.'];
  const CHEER = ['Bravo ! Mission réussie !', 'Superbe pesée, digne de Willy Wonka !', 'Génial, continue comme ça !'];
  const isActuallyVisible = (obj) => {
    let cur = obj;
    while (cur) { if (cur.visible === false) return false; cur = cur.parent; }
    return true;
  };

  sc.addEventListener('loaded', () => {
    // Sol en damier chocolat / crème, avec joints (texture générée, aucun fichier)
    const cv = document.createElement('canvas'); cv.width = cv.height = 128;
    const g = cv.getContext('2d');
    g.fillStyle = '#5a2e18'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#f3d9a8'; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64);
    g.strokeStyle = 'rgba(90,46,24,0.6)'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, 125, 125);
    document.getElementById('floor').setAttribute('material', { src: cv.toDataURL(), repeat: '6 6', color: '#ffffff', roughness: 0.6 });

    // Mascotte « Choco » : apprenti de Willy Wonka, haut-de-forme violet et ruban doré
    const m = E('a-entity', { position: '-1.25 1.32 -1.2' });
    const body = E('a-entity', { animation: 'property:position;to:0 0.05 0;dir:alternate;dur:1200;loop:true;easing:easeInOutSine' }, m);
    E('a-sphere', { radius: 0.17, scale: '1 1.15 1', material: 'color:#8a4b24;roughness:0.5' }, body);
    E('a-sphere', { radius: 0.1, position: '0 -0.04 0.1', scale: '1 1.1 0.5', material: 'color:#f3d9a8;roughness:0.6' }, body);
    // Joues roses
    [-0.08, 0.08].forEach((x) => E('a-sphere', { radius: 0.022, position: `${x} -0.03 0.128`, scale: '1 0.6 0.4', material: 'color:#ff6fa5;emissive:#ff6fa5;emissiveIntensity:0.3' }, body));
    // Yeux
    [-0.06, 0.06].forEach((x) => {
      E('a-sphere', { radius: 0.035, position: `${x} 0.07 0.14`, material: 'color:#ffffff' }, body);
      E('a-sphere', { radius: 0.017, position: `${x} 0.07 0.172`, material: 'color:#222222' }, body);
    });
    // Sourire
    E('a-torus', { position: '0 0.02 0.16', rotation: '0 0 180', radius: 0.04, 'radius-tubular': 0.007, arc: 180, color: '#2d1608' }, body);
    // Bras qui se balancent doucement
    const arm = (x, sway) => {
      const a = E('a-entity', { position: `${x} -0.02 0`, animation: `property:rotation;from:0 0 ${sway};to:0 0 ${sway * 2.2};dir:alternate;loop:true;dur:900;easing:easeInOutSine` }, body);
      E('a-cylinder', { position: '0 -0.08 0', radius: 0.028, height: 0.16, material: 'color:#8a4b24' }, a);
      E('a-sphere', { position: '0 -0.18 0', radius: 0.042, material: 'color:#f3d9a8' }, a);
      return a;
    };
    arm(-0.17, -10); arm(0.17, 10);
    // Haut-de-forme Wonka
    E('a-cylinder', { position: '0 0.21 0', radius: 0.16, height: 0.02, material: 'color:#6a1b9a;metalness:0.3' }, body);
    E('a-cylinder', { position: '0 0.3 0', radius: 0.1, height: 0.17, material: 'color:#6a1b9a;metalness:0.3' }, body);
    E('a-cylinder', { position: '0 0.24 0', radius: 0.104, height: 0.03, material: 'color:#ffd166;metalness:0.6;roughness:0.3' }, body);

    // Petit saut de Choco : grand quand c'est réussi, petit après une erreur
    const hop = (big) => {
      m.removeAttribute('animation__hop');
      m.setAttribute('animation__hop', `property:position;from:-1.25 1.32 -1.2;to:-1.25 ${big ? 1.5 : 1.4} -1.2;dir:alternate;dur:240;loop:${big ? 4 : 2};easing:easeOutQuad`);
    };

    // Bulle de dialogue
    const bub = E('a-entity', { position: '-1.75 1.65 -1.2' });
    E('a-box', { width: 1.5, height: 0.78, depth: 0.03, color: '#ffd166' }, bub);
    E('a-box', { width: 1.46, height: 0.74, depth: 0.03, position: '0 0 0.01', color: '#fff3e0' }, bub);
    const txt = E('a-text', { value: '', align: 'center', color: '#2b0d3d', width: 1.35, 'wrap-count': 24, position: '0 0 0.03' }, bub);
    const say = (t) => {
      txt.setAttribute('value', t);
      bub.removeAttribute('animation__p');
      bub.setAttribute('animation__p', 'property:scale;from:1.12 1.12 1;to:1 1 1;dur:250;easing:easeOutBack');
    };
    say('Bienvenue chez Willy Wonka ! Prêt à peser ?');

    // Aide si l'enfant ne fait rien pendant 12 secondes
    let idle;
    const nudge = () => {
      clearTimeout(idle);
      idle = setTimeout(() => {
        say(sc.dataset.mode === '2' ? 'Prends un ingrédient sur le garde-manger !' : 'Prends un poids sur l’étagère !');
        sc.querySelectorAll('[weight]').forEach((w) => {
          if (w.components.weight && w.components.weight.data.spawner) {
            w.removeAttribute('animation__hint');
            w.setAttribute('animation__hint', 'property:scale;from:1 1 1;to:1.25 1.25 1.25;dir:alternate;dur:350;loop:6');
          }
        });
      }, 12000);
    };

    sc.addEventListener('challenge-start', (e) => { say(TIPS[e.detail.i] || TIPS[0]); nudge(); });
    sc.addEventListener('weight-grabbed', nudge);
    let lastSpoken = '';
    let lastSpokenAt = 0;
    let activeUtterance = null;
    let voEnabled = true;
    let voStatus = 'ready';
    let fallbackAudioCtx = null;

    const getAudioCtx = () => {
      try {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        if (!fallbackAudioCtx || fallbackAudioCtx.state === 'closed') {
          fallbackAudioCtx = new C();
        }
        if (fallbackAudioCtx.state === 'suspended' && fallbackAudioCtx.resume) {
          fallbackAudioCtx.resume().catch(() => {});
        }
        return fallbackAudioCtx;
      } catch (_) {
        return null;
      }
    };

    const playChime = (kind = 'say') => {
      const ctx = getAudioCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const notes = kind === 'ok' ? [523.25, 659.25, 783.99] : [440, 554.37];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + idx * 0.09);
          gain.gain.setValueAtTime(0.0001, now + idx * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.06, now + idx * 0.09 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.09 + 0.18);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.09);
          osc.stop(now + idx * 0.09 + 0.2);
        });
      } catch (_) {}
    };

    const pickFrVoice = (voices) => {
      if (!Array.isArray(voices) || !voices.length) return null;
      return (
        voices.find((v) => /^fr[-_](FR|CA|BE|CH)/i.test(v.lang) && /amelie|aurelie|julie|celine|google français|natural/i.test(v.name)) ||
        voices.find((v) => /^fr[-_](FR|CA|BE|CH)/i.test(v.lang) && /female|femme|woman|google|natural/i.test(v.name)) ||
        voices.find((v) => /^fr(-|_|$)/i.test(v.lang)) ||
        null
      );
    };

    const kidifyVO = (text) => {
      let s = String(text || '').replace(/\s+/g, ' ').trim();
      if (!s) return '';
      s = s.replace(/\bQuestion\s*:\s*/i, 'Oh, un petit défi rigolo ! ');
      s = s.replace(/\bÉtape\s+\d+\/\d+\s*·\s*/i, '');
      if (!/[!?…]$/.test(s)) s += ' !';
      return s;
    };

    const voQueue = [];
    let voDraining = false;
    let voSafetyTimer = null;

    const drainVoQueue = () => {
      if (voDraining) return;
      const item = voQueue.shift();
      if (!item) return;

      voDraining = true;
      const { kidText, frVoice } = item;
      let synthOk = false;

      const finishItem = () => {
        if (voSafetyTimer) { clearTimeout(voSafetyTimer); voSafetyTimer = null; }
        activeUtterance = null;
        voDraining = false;
        voStatus = 'ready';
        if (voQueue.length > 0) {
          setTimeout(drainVoQueue, 220);
        }
      };

      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const synth = window.speechSynthesis;
          if (synth.paused && synth.resume) synth.resume();
          const utt = new SpeechSynthesisUtterance(kidText);
          utt.lang = (frVoice && frVoice.lang) || 'fr-FR';
          if (frVoice) utt.voice = frVoice;
          utt.rate = 0.86;
          utt.pitch = 1.06;
          utt.volume = 1.0;
          activeUtterance = utt;

          let started = false;
          const estMs = Math.min(12000, Math.max(2200, kidText.length * 85));

          utt.onstart = () => {
            started = true;
            voStatus = 'speaking';
            if (voSafetyTimer) clearTimeout(voSafetyTimer);
            voSafetyTimer = setTimeout(finishItem, estMs);
          };
          utt.onend = finishItem;
          utt.onerror = (ev) => {
            voStatus = 'error:' + (ev && ev.error ? ev.error : 'tts');
            playChime('say');
            finishItem();
          };

          try {
            synth.speak(utt);
            synthOk = true;
            setTimeout(() => {
              if (!started && !synth.speaking && activeUtterance === utt) {
                voStatus = 'no-voice';
                playChime('say');
                finishItem();
              }
            }, 700);
          } catch (_) {
            voStatus = 'blocked';
            playChime('say');
            finishItem();
          }
          return;
        }
      } catch (_) {}

      if (!synthOk) {
        voStatus = 'unsupported';
        playChime('say');
        finishItem();
      }
    };

    const playFallbackTone = () => {
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        if (!fallbackAudioCtx) fallbackAudioCtx = new Ctx();
        if (fallbackAudioCtx.state === 'suspended' && fallbackAudioCtx.resume) {
          fallbackAudioCtx.resume().catch(() => {});
        }
        const now = fallbackAudioCtx.currentTime;
        [523.25, 659.25].forEach((freq, i) => {
          const osc = fallbackAudioCtx.createOscillator();
          const gain = fallbackAudioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.09);
          gain.gain.setValueAtTime(0.0001, now + i * 0.09);
          gain.gain.exponentialRampToValueAtTime(0.05, now + i * 0.09 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.16);
          osc.connect(gain);
          gain.connect(fallbackAudioCtx.destination);
          osc.start(now + i * 0.09);
          osc.stop(now + i * 0.09 + 0.18);
        });
      } catch (_) {}
    };

    const speakMascotVO = (text, force = false) => {
      if (!text || !voEnabled) return;
      const clean = String(text).replace(/\s+/g, ' ').trim();
      if (!clean) return;
      const now = Date.now();
      if (!force && clean === lastSpoken && now - lastSpokenAt < 1400) return;
      lastSpoken = clean;
      lastSpokenAt = now;

      try {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const synth = window.speechSynthesis;
          const voices = synth.getVoices ? synth.getVoices() : [];
          const frVoice = pickFrVoice(voices);
          const kidText = kidifyVO(clean);
          // Keep queue bounded so stale prompts don't pile up
          if (voQueue.length >= 3) voQueue.shift();
          voQueue.push({ kidText, frVoice });
          drainVoQueue();
          return;
        }
      } catch (_) {}

      voStatus = 'unsupported';
      playChime('say');
    };

    const unlockVO = () => {
      getAudioCtx();
      try {
        if (window.speechSynthesis && window.speechSynthesis.getVoices) {
          window.speechSynthesis.getVoices();
        }
      } catch (_) {}
    };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => {
      window.addEventListener(ev, unlockVO, { passive: true });
    });

    // Small VO toggle badge on the mascot bubble so user can test/toggle voice-over in VR or desktop
    const voBtn = E('a-box', {
      class: 'btn',
      width: 0.42,
      height: 0.14,
      depth: 0.04,
      position: '0 -0.49 0.02',
      color: '#6a1b9a'
    }, bub);
    const voLbl = E('a-text', {
      value: 'VO: ON',
      align: 'center',
      color: '#ffd166',
      width: 0.95,
      position: '0 -0.49 0.045'
    }, bub);
    const syncVoBtn = () => {
      voLbl.setAttribute('value', voEnabled ? 'VO: ON (TEST)' : 'VO: OFF');
      voBtn.setAttribute('color', voEnabled ? '#6a1b9a' : '#4a4a4a');
    };
    voBtn.addEventListener('click', () => {
      unlockVO();
      if (!voEnabled) {
        voEnabled = true;
        syncVoBtn();
        speakMascotVO(txt.getAttribute('value') || 'Voix activee.', true);
      } else {
        speakMascotVO(txt.getAttribute('value') || 'Test de voix.', true);
      }
    });

    window.WonkaVO = {
      speak: (t) => speakMascotVO(t, true),
      setEnabled: (on) => { voEnabled = Boolean(on); syncVoBtn(); },
      status: () => ({
        enabled: voEnabled,
        status: voStatus,
        hasSpeechSynthesis: typeof window !== 'undefined' && 'speechSynthesis' in window,
        voices: (typeof window !== 'undefined' && window.speechSynthesis && window.speechSynthesis.getVoices)
          ? window.speechSynthesis.getVoices().map((v) => `${v.name} (${v.lang})`)
          : []
      })
    };

    sc.addEventListener('choco-say', (e) => {
    if (e.detail && e.detail.voKey) return;
      const detail = (e && e.detail) || {};
      const t = detail.text;
      say(t);
      speakMascotVO(t, Boolean(detail.voiceOver));
      nudge();
    });
    // Speak initial greeting on first user gesture if needed
    let greeted = false;
    const greetOnce = () => {
      if (greeted) return;
      greeted = true;
      speakMascotVO('Coucou ! Bienvenue dans la fabrique magique de Willy Wonka ! Prêt à t’amuser ?', true);
    };
    window.addEventListener('pointerdown', greetOnce, { once: true, passive: true });
    sc.addEventListener('weight-dropped', (e) => {
      nudge();
      const w = e.detail.el;
      if (w.parentNode && w.dataset.pan) {
        w.removeAttribute('animation__pop');
        w.setAttribute('animation__pop', 'property:scale;from:1.3 1.3 1.3;to:1 1 1;dur:260;easing:easeOutBack');
      }
    });
    sc.addEventListener('finished', () => { clearTimeout(idle); say('Golden Ticket gagné ! Tu es un maître chocolatier Wonka !'); hop(true); });

    // Réponses : encouragements, indice après deux erreurs, confettis à la réussite
    sc.addEventListener('answered', (e) => {
      if (!e.detail.ok) { say(e.detail.hint || pick(ENCOURAGE)); hop(false); return; }
      say(pick(CHEER));
      hop(true);
      const cols = ['#ffd166', '#9b5de5', '#ff4d6d', '#06d6a0', '#4cc9f0'], cs = [];
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * 6.283, r = 0.6 + Math.random() * 0.9;
        cs.push(E('a-sphere', {
          position: '0 2.2 -1.6', radius: 0.04, color: cols[i % 5],
          animation: `property:position;to:${(Math.cos(a) * r).toFixed(2)} ${(2.2 + Math.random() * 0.95).toFixed(2)} ${(-1.6 + Math.sin(a) * r * 0.5).toFixed(2)};dur:1100;easing:easeOutQuad`,
          animation__s: 'property:scale;to:0.01 0.01 0.01;delay:700;dur:400'
        }));
      }
      setTimeout(() => cs.forEach((c) => c.parentNode && c.parentNode.removeChild(c)), 1300);
    });

    // Surbrillance uniquement sur les éléments visibles (souris et laser VR)
    const hl = (el, on) => {
      const t = el && el.closest && el.closest('.grabbable, .btn');
      if (t && t.getAttribute('material') && isActuallyVisible(t.object3D)) {
        t.setAttribute('material', { emissive: on ? '#ffffff' : '#000000', emissiveIntensity: on ? 0.35 : 0 });
      }
      return t;
    };
    sc.addEventListener('raycaster-intersected', (e) => hl(e.target, true));
    sc.addEventListener('raycaster-intersected-cleared', (e) => hl(e.target, false));
    const rc = new THREE.Raycaster(); let last = null;
    sc.canvas.addEventListener('pointermove', (e) => {
      if (sc.is('vr-mode') || sc.systems.lab.held) return;
      const b = sc.canvas.getBoundingClientRect();
      if (!sc.camera) return;
      rc.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), sc.camera);
      const visibleObjs = [...sc.querySelectorAll('.grabbable,.btn')].filter((x) => isActuallyVisible(x.object3D)).map((x) => x.object3D);
      const h = rc.intersectObjects(visibleObjs, true)[0];
      let t = null;
      if (h && isActuallyVisible(h.object)) {
        let o = h.object;
        while (o && !(o.el && o.el.matches && o.el.matches('.grabbable,.btn'))) o = o.parent;
        t = o && o.el;
      }
      if (t !== last) {
        if (last) hl(last, false);
        if (t) hl(t, true);
        last = t;
        sc.canvas.style.cursor = t ? (t.classList.contains('btn') ? 'pointer' : 'grab') : '';
      }
    });
  });
});
