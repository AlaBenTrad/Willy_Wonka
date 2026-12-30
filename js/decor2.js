// Décor supplémentaire : fontaine, tapis roulant de Wonka Bars, lampes, étincelles, anneau d'équilibre
window.addEventListener('DOMContentLoaded', () => {
  const sc = document.querySelector('a-scene');
  const E = (tag, at, parent) => { const e = document.createElement(tag); for (const k in at) e.setAttribute(k, at[k]); (parent || sc).appendChild(e); return e; };
  sc.addEventListener('loaded', () => {
    // soubassement rayé violet Wonka / or sur le mur du fond
    for (let i = -5.5; i <= 5.5; i++) E('a-box', { position: `${i} 0.6 -4.97`, width: 1, height: 1.2, depth: 0.03, color: (i + 5.5) % 2 ? '#f3d9a8' : '#7b2cbf' });
    E('a-box', { position: '0 1.22 -4.95', width: 12, height: 0.08, depth: 0.06, color: '#ffd166' });

    // lampes suspendues dorées
    [-1.1, 0, 1.1].forEach((x) => {
      E('a-cylinder', { position: `${x} 3.6 -1.5`, radius: 0.01, height: 0.8, color: '#333' });
      E('a-cone', { position: `${x} 3.1 -1.5`, 'radius-bottom': 0.3, 'radius-top': 0.07, height: 0.25, color: '#ffd166' });
      E('a-sphere', { position: `${x} 3.0 -1.5`, radius: 0.09, material: 'color:#ffe9a8;emissive:#ffd36b;emissiveIntensity:1' });
    });

    // fontaine de chocolat géante
    const F = E('a-entity', { position: '2.4 0 -2.8' });
    E('a-cylinder', { position: '0 0.15 0', radius: 0.6, height: 0.3, color: '#6a1b9a' }, F);
    E('a-cylinder', { position: '0 0.8 0', radius: 0.07, height: 1.6, color: '#ffd166' }, F);
    [[0.5, 0.7, '#4a210f'], [0.36, 1.1, '#5a2e18'], [0.22, 1.5, '#4a210f']].forEach(([r, y, c]) => {
      E('a-cylinder', { position: `0 ${y} 0`, radius: r, height: 0.12, color: c }, F);
      E('a-cylinder', { position: `0 ${y - 0.12} 0`, radius: r + 0.01, height: 0.2, 'open-ended': true, color: '#3b1d0e' }, F);
    });
    E('a-sphere', { position: '0 1.68 0', radius: 0.12, color: '#ffd166' }, F);
    for (let i = 0; i < 6; i++) { const a = i * 1.047, x = (Math.cos(a) * 0.4).toFixed(2), z = (Math.sin(a) * 0.4).toFixed(2);
      E('a-sphere', { position: `${x} 1.0 ${z}`, radius: 0.03, color: '#3b1d0e', animation: `property:position;to:${x} 0.4 ${z};dur:1400;delay:${i * 230};loop:true;easing:easeInQuad` }, F); }

    // tapis roulant de tablettes Wonka Bars
    E('a-box', { position: '0 0.85 -4.2', width: 7.4, height: 0.1, depth: 0.5, color: '#3a1b54' });
    for (let i = 0; i < 8; i++) {
      const bar = E('a-box', { position: '-3.6 0.95 -4.2', width: 0.42, height: 0.08, depth: 0.28, color: '#6a1b9a', animation: `property:position;to:3.6 0.95 -4.2;dur:14000;delay:${i * 1750};loop:true;easing:linear` });
      E('a-box', { position: '0 0.045 0', width: 0.36, height: 0.012, depth: 0.14, color: '#ffd166' }, bar);
    }

    // étincelles dorées
    for (let i = 0; i < 16; i++) {
      const x = (Math.random() * 6 - 3).toFixed(2), y = 1.8 + Math.random() * 1.2, z = (-4 + Math.random() * 3.5).toFixed(2);
      E('a-sphere', { position: `${x} ${y.toFixed(2)} ${z}`, radius: 0.022, material: 'color:#ffd166;emissive:#ffd166;emissiveIntensity:1',
        animation: `property:position;to:${x} ${(y + 0.3).toFixed(2)} ${z};dir:alternate;dur:${3000 + ((Math.random() * 2000) | 0)};loop:true;easing:easeInOutSine` });
    }

    // tapis crème sous l'étagère, sac de cacao, anneau d'équilibre
    E('a-box', { position: '0 1.003 -1.05', width: 2.8, height: 0.006, depth: 0.45, color: '#fff3e0' });
    const bag = E('a-box', { position: '0 1.12 -2.07', width: 0.3, height: 0.24, depth: 0.16, color: '#f3d9a8' });
    E('a-text', { value: 'CACAO', align: 'center', color: '#5a2e18', width: 1, position: '0 0.02 0.085' }, bag);
    const chip = (x, y, rot, w) => { const g = E('a-entity', { position: `${x} ${y} -1.65`, rotation: rot });
      E('a-box', { width: w + 0.06, height: 0.3, depth: 0.02, color: '#ffd166' }, g);
      E('a-box', { width: w, height: 0.24, depth: 0.02, position: '0 0 0.012', color: '#2b0d3d' }, g); return g; };
    chip(-0.49, 1.78, '7 0 0', 0.95); chip(0.49, 1.78, '7 0 0', 0.95);
    const ring = E('a-torus', { position: '0 1.052 -1.6', rotation: '90 0 0', radius: 0.28, 'radius-tubular': 0.02, color: '#6a1b9a' });
    sc.addEventListener('balance-changed', (e) => { const same = e.detail.left === e.detail.right && e.detail.left > 0; ring.setAttribute('color', same ? '#3ddc84' : '#6a1b9a'); });
  });
});
