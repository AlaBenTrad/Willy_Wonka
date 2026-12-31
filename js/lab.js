// Poids, balance, saisie (souris / tactile / manettes VR).
// Zones de dépôt spéciales (bol de mélange de la phase 2) : sys.zones. Sans zone active, rien ne change.
const BL = window.BalanceLogic, C = window.CFG;

AFRAME.registerComponent('weight', {
  schema: {
    mass: { type: 'int' }, spawner: { default: false }, locked: { default: false },
    ing: { default: '' }   // ingrédient de la phase 2 (vide pour les poids de la phase 1)
  },
  init() {
    const m = this.data.mass, [r, h] = C.SIZE[m], el = this.el;
    const L2 = window.Phase2Logic;
    const ing = this.data.ing && L2 ? L2.INGREDIENTS[this.data.ing] : null;
    el.h = h;
    if (!this.data.locked) el.classList.add('grabbable');
    el.setAttribute('geometry', { primitive: 'cylinder', radius: r, height: h });
    el.setAttribute('material', { color: ing ? ing.color : C.COLORS[m], roughness: 0.35, metalness: 0.15 });
    // Anneau doré
    const rim = document.createElement('a-torus');
    rim.setAttribute('rotation', '90 0 0');
    rim.setAttribute('radius', r * 0.96);
    rim.setAttribute('radius-tubular', 0.005);
    rim.setAttribute('position', `0 ${h / 2} 0`);
    rim.setAttribute('color', '#ffd166');
    el.appendChild(rim);
    // Masse écrite sur le dessus ; sur le côté : le nom de l'ingrédient (phase 2) ou la masse (phase 1)
    const label = m >= 1000 ? '1 kg' : m + ' g';
    const top = document.createElement('a-text');
    top.setAttribute('value', label); top.setAttribute('align', 'center'); top.setAttribute('color', '#ffffff');
    top.setAttribute('width', r * 9); top.setAttribute('rotation', '-90 0 0'); top.setAttribute('position', `0 ${h / 2 + 0.003} 0`);
    el.appendChild(top);
    const front = document.createElement('a-text');
    front.setAttribute('value', ing ? ing.short : label); front.setAttribute('align', 'center'); front.setAttribute('color', '#ffffff');
    if (ing) { front.setAttribute('width', r * 2.6); front.setAttribute('wrap-count', 8); }
    else front.setAttribute('width', r * 9);
    front.setAttribute('position', `0 0 ${r + 0.004}`);
    el.appendChild(front);
    // Zone de saisie élargie et invisible (Phase 1 & Phase 2) : beaucoup plus facile à attraper en VR
    const padR = ing ? 0.14 : 0.11;
    const padH = ing ? 0.16 : 0.12;
    const hd = document.createElement('a-cylinder');
    hd.setAttribute('radius', r + padR);
    hd.setAttribute('height', h + padH);
    hd.setAttribute('material', 'opacity:0;transparent:true;depthWrite:false');
    hd.classList.add('vr-hitbox');
    el.appendChild(hd);
  }
});

AFRAME.registerSystem('lab', {
  init() {
    this.angle = 0; this.target = 0; this.held = null;

    // Refresh raycaster targets after spawning weights or switching phases
    const refreshRaycasters = () => {
      this.el.querySelectorAll('[raycaster]').forEach((rcEl) => {
        const rc = rcEl.components && rcEl.components.raycaster;
        if (rc && typeof rc.refreshObjects === 'function') {
          try { rc.refreshObjects(); } catch (_) {}
        }
      });
    };
    this.refreshRaycasters = refreshRaycasters;
    this.releaseHeld = () => {
      if (this.held) {
        try { this.drop(this.held); } catch (_) {}
        this.held = null;
      }
      this.el.querySelectorAll('[vr-grab]').forEach((h) => {
        if (h.components && h.components['vr-grab']) h.components['vr-grab'].w = null;
      });
    };
    ['loaded', 'challenge-start', 'mode-change', 'phase2-start', 'finished'].forEach((ev) => {
      this.el.addEventListener(ev, () => {
        this.releaseHeld();
        setTimeout(refreshRaycasters, 80);
      });
    });

    this.zones = [];           // zones de dépôt spéciales : { x, z, r, active, accept(el) -> booléen }
    this.tapToPlace = false;   // phase 2 : une touche prend la portion, une autre la pose
    this.onLost = null;        // phase 2 : portion lâchée hors zone (retour sur son étagère)
    this.rc = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.3); // plan de glisser : y = 1,3 m
    this.el.addEventListener('loaded', () => this.setup());
  },
  setup() {
    const sc = this.el, canvas = sc.canvas;
    const ndc = (e) => { const b = canvas.getBoundingClientRect(); return new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); };
    this.ndc = ndc;
    const look = (on) => { const cam = sc.querySelector('#cam'); if (cam) cam.setAttribute('look-controls', 'enabled', on); };
    canvas.addEventListener('pointerdown', (e) => {
      if (sc.is('vr-mode')) return;
      if (this.tapToPlace && this.held) {
        // Phase 2 : une seconde touche pose la portion à l'endroit touché
        this.drag(e);
        const h = this.held; this.held = null;
        this.drop(h);
        look(true);
        e.stopImmediatePropagation();
        return;
      }
      this.rc.setFromCamera(ndc(e), sc.camera);
      const objs = [...sc.querySelectorAll('.grabbable')].map((x) => x.object3D);
      const hit = this.rc.intersectObjects(objs, true)[0];
      if (!hit) return;
      let o = hit.object; while (o && !(o.el && o.el.classList && o.el.classList.contains('grabbable'))) o = o.parent;
      if (!o || !o.el) return;
      this.held = this.pick(o.el);
      look(false); this.drag(e);
    });
    window.addEventListener('pointermove', (e) => this.held && this.drag(e));
    window.addEventListener('pointerup', () => {
      // En mode « toucher pour poser », relâcher le doigt ne pose rien
      if (this.held && !this.tapToPlace) { this.drop(this.held); this.held = null; look(true); }
    });
  },
  drag(e) {
    this.rc.setFromCamera(this.ndc(e), this.el.camera);
    const p = new THREE.Vector3();
    if (this.rc.ray.intersectPlane(this.plane, p)) {
      // Limite élargie (±3 m) pour atteindre le garde-manger de la phase 2
      p.x = Math.max(-3, Math.min(3, p.x)); p.z = Math.max(-2.6, Math.min(0, p.z));
      this.held.object3D.position.copy(p);
    }
  },
  // Prend un poids (une étagère en crée une copie ; la copie garde l'ingrédient)
  pick(el) {
    const wd = el.getAttribute('weight');
    if (wd.spawner) {
      const n = document.createElement('a-entity');
      n.setAttribute('weight', { mass: wd.mass, ing: wd.ing });
      n.setAttribute('position', el.object3D.position);
      n.dataset.pan = '';
      this.el.appendChild(n);
      return n;
    }
    const side = el.dataset.pan;
    el.dataset.pan = '';
    this.el.object3D.attach(el.object3D);
    el.object3D.rotation.set(0, 0, 0);
    if (side) { this.layout(side); this.update(); }
    return el;
  },
  grabVR(hand, el) {
    let target = el;
    while (target && !(target.classList && target.classList.contains('grabbable'))) {
      target = target.parentElement;
    }
    if (!target && el && el.closest) target = el.closest('.grabbable');
    if (!target) return null;
    const w = this.pick(target);
    if (!w) return null;
    this.held = w;
    if (hand && hand.object3D) {
      hand.object3D.attach(w.object3D);
      w.object3D.position.set(0, -0.04, -0.22);
    }
    return w;
  },
  drop(el) {
    this.el.object3D.attach(el.object3D);
    const p = el.object3D.position, wp = new THREE.Vector3();
    // 1. Plateaux de la balance (prioritaires : une portion posée près d'un plateau n'est pas versée)
    let side = '';
    ['left', 'right'].forEach((s) => {
      this.el.querySelector('#pan-' + s).object3D.getWorldPosition(wp);
      if (Math.hypot(wp.x - p.x, wp.z - p.z) < C.SNAP_RADIUS) side = s;
    });
    if (side) {
      el.dataset.pan = side;
      this.el.querySelector('#pan-' + side).object3D.attach(el.object3D);
      this.layout(side);
    } else {
      // 2. Zone spéciale (bol) : elle peut consommer la portion
      const zone = this.zones.find((z) => z.active !== false && Math.hypot(z.x - p.x, z.z - p.z) < z.r);
      if (zone && zone.accept(el)) { this.update(); return; }
      if (Math.abs(p.x) < 1.45 && p.z < -0.85 && p.z > -2.15) {
        // 3. Table de travail : le poids reste posé
        p.y = 1 + el.h / 2; el.object3D.rotation.set(0, 0, 0);
      } else if (this.onLost) {
        // 4. Lâché ailleurs (phase 2) : la portion retourne sur son étagère
        this.onLost(el);
      } else {
        // 4 bis. Phase 1 : la portion tombe et disparaît
        el.parentNode.removeChild(el);
      }
    }
    this.update();
  },
  panWeights(side) { return [...this.el.querySelectorAll('[weight]')].filter((w) => w && w.isConnected && w.dataset && w.dataset.pan === side); },
  layout(side) {
    this.panWeights(side).forEach((w, i) => {
      const s = BL.slot(i);
      w.object3D.rotation.set(0, 0, 0);
      w.object3D.position.set(s.x, 0.015 + w.h / 2 + s.layer, s.z);
    });
  },
  masses(side) { return this.panWeights(side).map((w) => ((w.components && w.components.weight && w.components.weight.data && typeof w.components.weight.data.mass === 'number') ? w.components.weight.data.mass : 0)); },
  update() {
    const L = BL.total(this.masses('left')), R = BL.total(this.masses('right'));
    this.target = BL.tilt(L, R, C.TILT_PER_KG, C.MAX_TILT);
    this.el.querySelector('#txt-left').setAttribute('value', BL.format(L));
    this.el.querySelector('#txt-right').setAttribute('value', BL.format(R));
    this.el.emit('balance-changed', { left: L, right: R });
  },
  tick(t, dt) {
    // Références DOM mises en cache (pas de recherche à chaque image)
    const R = this.refs || (this.refs = { beam: this.el.querySelector('#beam'), L: this.el.querySelector('#pan-left'), R: this.el.querySelector('#pan-right') });
    if (!R.beam) return;
    this.angle += (this.target - this.angle) * Math.min(1, dt * 0.005);
    const rz = -this.angle * Math.PI / 180;
    R.beam.object3D.rotation.z = rz;
    R.L.object3D.position.y = 1.525 - 0.49 * Math.sin(rz) - 0.35;
    R.R.object3D.position.y = 1.525 + 0.49 * Math.sin(rz) - 0.35;
  }
});

// Manettes VR : la gâchette attrape / relâche, et presse les boutons 3D
AFRAME.registerComponent('vr-grab', {
  init() {
    const sys = this.el.sceneEl.systems.lab; this.w = null;
    const down = () => {
      // Phase 2 : une pression prend la portion, une autre la pose (pas besoin de maintenir la gâchette)
      if (sys.tapToPlace && this.w) { sys.drop(this.w); this.w = null; return; }
      const rcComp = this.el.components && this.el.components.raycaster;
      if (rcComp && typeof rcComp.refreshObjects === 'function') rcComp.refreshObjects();
      let hit = rcComp && rcComp.intersectedEls && rcComp.intersectedEls[0];
      if (!hit && sys && sys.refreshRaycasters) sys.refreshRaycasters();
      if (!hit) return;
      // Bouton 3D : la gâchette le presse (sans cela, rien ne répond en VR)
      const btn = hit.closest && hit.closest('.btn');
      if (btn) { sys.el.emit('vr-press', { el: btn }); return; }
      if (!this.w) this.w = sys.grabVR(this.el, hit);
    };
    const up = () => { if (!sys.tapToPlace && this.w) { sys.drop(this.w); this.w = null; } };
    ['triggerdown', 'gripdown'].forEach((n) => this.el.addEventListener(n, down));
    ['triggerup', 'gripup'].forEach((n) => this.el.addEventListener(n, up));
  }
});

// Étagère de la phase 1 : un poids « source » par masse (une copie est créée à chaque saisie)
AFRAME.registerComponent('shelf', {
  init() {
    C.WEIGHTS.forEach((m, i) => {
      const e = document.createElement('a-entity');
      e.setAttribute('weight', { mass: m, spawner: true });
      e.setAttribute('data-mode', '1');
      e.setAttribute('position', `${-0.9 + i * 0.6} ${1 + C.SIZE[m][1] / 2} -1.05`);
      this.el.appendChild(e);
    });
  }
});
