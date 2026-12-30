// Côté droit de l'usine : ascenseur de verre, machine à Gobstoppers, bateau sur la rivière,
// jardin de sucreries, cascade de chocolat, bulles pétillantes + amélioration des matières et textures.
window.addEventListener('DOMContentLoaded', () => {
  const sc = document.querySelector('a-scene');
  const E = (tag, at, parent) => { const e = document.createElement(tag); for (const k in at) e.setAttribute(k, at[k]); (parent || sc).appendChild(e); return e; };
  const GOLD = 'metalness:0.7;roughness:0.25';
  const GLASS = 'color:#bfefff;opacity:0.26;transparent:true;roughness:0.05;metalness:0.1';
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c.toDataURL(); };

  sc.addEventListener('loaded', () => {
    // ---------- Grand ascenseur de verre ----------
    const lift = E('a-entity', { position: '4.9 0 -1.0', animation: 'property:position;to:4.9 0.5 -1.0;dir:alternate;dur:6000;loop:true;easing:easeInOutSine' });
    E('a-box', { position: '0 0.05 0', width: 1, height: 0.1, depth: 1, material: 'color:#ffd166;' + GOLD }, lift);
    E('a-box', { position: '0 1.85 0', width: 1.04, height: 0.1, depth: 1.04, material: 'color:#ffd166;' + GOLD }, lift);
    [[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].forEach(([x, z]) => E('a-cylinder', { position: `${x} 0.95 ${z}`, radius: 0.035, height: 1.8, material: 'color:#ffd166;' + GOLD }, lift));
    E('a-box', { position: '0 0.95 -0.48', width: 0.96, height: 1.7, depth: 0.02, material: GLASS }, lift);
    E('a-box', { position: '-0.48 0.95 0', width: 0.02, height: 1.7, depth: 0.96, material: GLASS }, lift);
    E('a-box', { position: '0.48 0.95 0', width: 0.02, height: 1.7, depth: 0.96, material: GLASS }, lift);
    E('a-sphere', { position: '0 1.95 0', radius: 0.22, material: 'color:#ff6fa5;emissive:#ff6fa5;emissiveIntensity:0.5' }, lift);
    E('a-box', { position: '0.44 0.95 0.3', width: 0.06, height: 0.3, depth: 0.2, color: '#4a148c' }, lift);
    ['#ff4d6d', '#ffd166', '#06d6a0'].forEach((c, i) => E('a-sphere', { position: `0.41 ${1.04 - i * 0.09} 0.3`, radius: 0.025, material: `color:${c};emissive:${c};emissiveIntensity:0.6` }, lift));
    E('a-text', { value: 'GREAT GLASS ELEVATOR', position: '0 2.2 0.53', rotation: '0 0 0', width: 1.9, color: '#ffd166' }, lift);

    // ---------- Machine à Gobstoppers éternels ----------
    const M = E('a-entity', { position: '3.5 0 -1.9' });
    E('a-cylinder', { position: '0 0.35 0', radius: 0.28, height: 0.7, color: '#6a1b9a', material: 'roughness:0.35' }, M);
    E('a-torus', { position: '0 0.72 0', rotation: '90 0 0', radius: 0.3, 'radius-tubular': 0.03, material: 'color:#ffd166;' + GOLD }, M);
    E('a-sphere', { position: '0 1.2 0', radius: 0.42, material: 'color:#d9f4ff;opacity:0.3;transparent:true;roughness:0.05' }, M);
    [['#ff4d6d', 0.3, 5000], ['#ffd166', 0.2, 3500], ['#4cc9f0', 0.11, 2500]].forEach(([c, r, d], i) =>
      E('a-sphere', { position: '0 1.2 0', radius: r, material: `color:${c};emissive:${c};emissiveIntensity:0.35;roughness:0.2`, animation: `property:rotation;to:0 ${i % 2 ? -360 : 360} 0;dur:${d};loop:true;easing:linear` }, M));
    E('a-text', { value: 'GOBSTOPPER ÉTERNEL', position: '0 0.4 0.29', width: 0.9, color: '#ffd166' }, M);

    // ---------- Bateau rose sur la rivière de chocolat ----------
    const boat = E('a-entity', { position: '3.1 0.1 -3.1', rotation: '0 -8 0', animation: 'property:position;to:4.1 0.1 -3.25;dir:alternate;dur:9000;loop:true;easing:easeInOutSine' });
    E('a-entity', { animation: 'property:position;from:0 0 0;to:0 0.04 0;dir:alternate;dur:1500;loop:true;easing:easeInOutSine' }, boat);
    const hull = boat.lastChild;
    E('a-sphere', { position: '0 0.12 0', radius: 0.4, scale: '1.5 0.45 0.7', material: 'color:#ff6fa5;roughness:0.3' }, hull);
    E('a-cone', { position: '0.62 0.18 0', rotation: '0 0 -90', 'radius-bottom': 0.2, 'radius-top': 0.02, height: 0.45, color: '#ff6fa5' }, hull);
    E('a-box', { position: '0 0.27 0', width: 0.85, height: 0.04, depth: 0.34, color: '#fff3e0' }, hull);
    E('a-torus', { position: '0 0.2 0', rotation: '90 0 0', radius: 0.36, 'radius-tubular': 0.015, arc: 360, scale: '1.6 0.8 1', material: 'color:#ffd166;' + GOLD }, hull);
    E('a-cylinder', { position: '-0.05 0.72 0', radius: 0.02, height: 0.9, material: 'color:#ffd166;' + GOLD }, hull);
    E('a-box', { position: '0.1 0.98 0', width: 0.32, height: 0.2, depth: 0.01, color: '#7b2cbf' }, hull);

    // ---------- Jardin de sucreries (cannes à sucre + bonbons gélifiés) ----------
    const cane = (x, z, h) => {
      const g = E('a-entity', { position: `${x} 0 ${z}` });
      E('a-cylinder', { position: `0 ${h / 2} 0`, radius: 0.045, height: h, color: '#ffffff', material: 'roughness:0.25' }, g);
      for (let y = 0.2; y < h - 0.1; y += 0.3) E('a-cylinder', { position: `0 ${y} 0`, radius: 0.05, height: 0.12, color: '#e63946' }, g);
      E('a-torus', { position: `-0.16 ${h} 0`, radius: 0.16, 'radius-tubular': 0.045, arc: 180, color: '#e63946' }, g);
    };
    cane(3.9, -4.0, 1.6); cane(4.25, -4.15, 1.2); cane(5.0, -4.05, 1.9); cane(5.2, -2.5, 1.4);
    const gum = ['#ff4d6d', '#ffd166', '#06d6a0', '#4cc9f0', '#c77dff'];
    [[3.7, -2.7, 0.2], [4.1, -2.4, 0.16], [4.5, -2.7, 0.24], [4.9, -2.2, 0.18], [4.3, -1.6, 0.15], [3.9, -1.2, 0.2]].forEach(([x, z, r], i) =>
      E('a-sphere', { position: `${x} ${r * 0.6} ${z}`, radius: r, scale: '1 0.8 1', material: `color:${gum[i % 5]};roughness:0.2;metalness:0.1` }));

    // ---------- Cascade de chocolat ----------
    E('a-cylinder', { position: '4.6 3.5 -4.4', rotation: '0 0 90', radius: 0.14, height: 0.9, material: 'color:#ffd166;' + GOLD });
    E('a-box', { position: '4.6 1.75 -4.4', width: 0.5, height: 3.5, depth: 0.04, material: 'color:#4a210f;opacity:0.9;transparent:true;roughness:0.2' });
    for (let i = 0; i < 5; i++) E('a-box', { position: `${4.4 + i * 0.1} 3.3 -4.37`, width: 0.05, height: 0.5, depth: 0.02, color: '#8a4b24', animation: `property:position;to:${4.4 + i * 0.1} 0.2 -4.37;dur:1500;delay:${i * 300};loop:true;easing:linear` });
    E('a-cylinder', { position: '4.6 0.03 -4.4', radius: 0.55, height: 0.05, material: 'color:#3b1708;roughness:0.1;metalness:0.2' });

    // ---------- Bulles pétillantes (boisson qui fait voler) ----------
    for (let i = 0; i < 9; i++) {
      const x = (3.9 + Math.random() * 1.6).toFixed(2), z = (-2.3 + Math.random() * 1.6).toFixed(2), r = (0.05 + Math.random() * 0.07).toFixed(3);
      E('a-sphere', { position: `${x} 0.5 ${z}`, radius: r, material: 'color:#ffd9ec;opacity:0.4;transparent:true;roughness:0.05',
        animation: `property:position;to:${(+x + 0.12).toFixed(2)} 3.4 ${z};dur:${6500 + ((Math.random() * 3000) | 0)};delay:${i * 700};loop:true;easing:linear` });
    }

    // ---------- Lumières d'ambiance ----------
    E('a-entity', { light: 'type:hemisphere;color:#fff0cf;groundColor:#6a1b9a;intensity:0.45' });
    E('a-entity', { light: 'type:point;color:#ffd9ec;intensity:0.6;distance:7', position: '4.3 2.4 -2.2' });

    // ---------- Textures générées (aucune image) ----------
    const wall = tex(128, 128, (g, w, h) => { g.fillStyle = '#5b1a8c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,209,102,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 8, h / 2); g.lineTo(w / 2, h - 8); g.lineTo(8, h / 2); g.closePath(); g.stroke();
      g.fillStyle = '#ffd166'; g.beginPath(); g.arc(w / 2, h / 2, 5, 0, 6.3); g.fill(); });
    const stripes = tex(64, 64, (g, w, h) => { g.fillStyle = '#f6c177'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbe3b6'; g.fillRect(0, 0, w / 2, h); });
    const wood = tex(256, 128, (g, w, h) => { g.fillStyle = '#5a2e18'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? 'rgba(0,0,0,0.12)' : 'rgba(255,209,102,0.07)'; g.fillRect(0, i * 14, w, 13); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, i * 14 + 13, w, 1.5); } });
    const set = (sel, m) => { const e = sc.querySelector(sel); if (e) e.setAttribute('material', m); };
    set('a-plane[position="0 2 -5"]', { src: wall, repeat: '8 2', color: '#ffffff' });
    set('a-plane[position="-6 2 -2"]', { src: stripes, repeat: '12 1', color: '#ffffff' });
    set('a-plane[position="6 2 -2"]', { src: stripes, repeat: '12 1', color: '#ffffff' });
    set('a-box[position="0 0.95 -1.5"]', { src: wood, repeat: '2 1', color: '#ffffff', roughness: 0.5 });

    // ---------- Matières plus riches : or métallique, bonbons brillants ----------
    setTimeout(() => {
      sc.querySelectorAll('a-box,a-cylinder,a-sphere,a-torus,a-cone,a-octahedron').forEach((e) => {
        const c = (e.getAttribute('color') || '').toLowerCase(), m = e.getAttribute('material') || {};
        if (m.src || m.emissive && m.emissive !== '#000' && m.emissive !== '#000000') return;
        if (c === '#ffd166' || c === '#d9a441') e.setAttribute('material', { metalness: 0.65, roughness: 0.28 });
        else if (['#9b5de5', '#ff4d6d', '#4cc9f0', '#06d6a0', '#c77dff'].includes(c)) e.setAttribute('material', { roughness: 0.25, metalness: 0.1 });
      });
    }, 1200);
  });
});
