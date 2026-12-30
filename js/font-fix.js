// Texte 3D lisible et accentué : rendu canvas avec la police Fredoka (Google Fonts),
// repli sur les polices du système. Remplace le composant « text » d'A-Frame (sans accents).
(function () {
  const STACK = '"Fredoka", "Trebuchet MS", "Segoe UI", Verdana, sans-serif';
  const PX = 64; // résolution nette pour le rendu 3D
  const instances = new Set();
  const redrawAll = () => instances.forEach((i) => i.draw());

  let fontAsked = false;
  const askFont = () => {
    if (fontAsked || !document.fonts) return;
    fontAsked = true;
    Promise.allSettled([
      document.fonts.load(`600 ${PX}px Fredoka`),
      document.fonts.load(`700 ${PX}px Fredoka`),
      document.fonts.ready
    ]).then(redrawAll);
  };
  window.addEventListener('load', askFont);
  if (document.fonts && document.fonts.addEventListener) {
    document.fonts.addEventListener('loadingdone', redrawAll);
  }

  delete AFRAME.components.text;
  AFRAME.registerComponent('text', {
    schema: {
      value: { default: '' },
      color: { default: '#ffffff' },
      align: { default: 'center' },
      width: { default: 1 },
      wrapCount: { default: 40 },
      opacity: { default: 1 },
      anchor: { default: 'center' },
      baseline: { default: 'center' }
    },
    init() {
      this.mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          transparent: true,
          depthWrite: false,
          toneMapped: false
        })
      );
      this.el.setObject3D('text', this.mesh);
      instances.add(this);
    },
    update() {
      this.draw();
    },
    draw() {
      const d = this.data;
      const px = PX;
      const padX = Math.ceil(px * 0.35);
      const padY = Math.ceil(px * 0.25);
      const boxW = Math.max(60, d.wrapCount * 0.58 * px);
      const font = `600 ${px}px ${STACK}`;
      const cv = document.createElement('canvas');
      const g = cv.getContext('2d');
      g.font = font;

      const lines = [];
      String(d.value).split('\n').forEach((para) => {
        if (!para.trim()) { lines.push(''); return; }
        let line = '';
        para.split(' ').forEach((w) => {
          const t = line ? line + ' ' + w : w;
          if (line && g.measureText(t).width > boxW) {
            lines.push(line);
            line = w;
          } else {
            line = t;
          }
        });
        lines.push(line);
      });

      const lh = Math.round(px * 1.32);
      const wmax = Math.max(1, ...lines.map((l) => g.measureText(l).width));
      cv.width = Math.ceil(wmax) + padX * 2;
      cv.height = Math.ceil(lines.length * lh) + padY * 2;

      g.clearRect(0, 0, cv.width, cv.height);
      g.font = font;
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.miterLimit = 2;

      const align = (d.align === 'left' || d.align === 'right') ? d.align : 'center';
      g.textAlign = align;
      const drawX = align === 'left' ? padX : (align === 'right' ? cv.width - padX : cv.width / 2);

      g.lineWidth = Math.max(2, px * 0.065);
      g.strokeStyle = 'rgba(20, 8, 30, 0.6)';
      g.fillStyle = d.color;

      lines.forEach((l, i) => {
        const y = padY + lh * (i + 0.5);
        if (l) {
          g.strokeText(l, drawX, y);
          g.fillText(l, drawX, y);
        }
      });

      const m = this.mesh.material;
      if (m.map) m.map.dispose();
      const tex = new THREE.CanvasTexture(cv);
      if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;

      m.map = tex;
      m.opacity = d.opacity;
      m.needsUpdate = true;

      const mpp = (d.width * 0.78) / boxW;
      this.mesh.scale.set(cv.width * mpp, cv.height * mpp, 1);
    },
    remove() {
      instances.delete(this);
      if (this.mesh) {
        if (this.mesh.material && this.mesh.material.map) this.mesh.material.map.dispose();
        if (this.mesh.material) this.mesh.material.dispose();
        if (this.mesh.geometry) this.mesh.geometry.dispose();
      }
      this.el.removeObject3D('text');
    }
  });
})();
