// Décor Willy Wonka : Golden Tickets, Wonka Bars, rivière de chocolat, arbre à sucettes & champignons géants
window.addEventListener('DOMContentLoaded', () => {
  const scene = document.querySelector('a-scene');
  const E = (tag, attrs, parent = scene) => {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
    parent.appendChild(el);
    return el;
  };
  scene.addEventListener('loaded', () => {
    // Rivière de chocolat animée au sol
    E('a-box', { position: '2.2 0.015 -3.1', width: 7.5, height: 0.02, depth: 1.15, color: '#3b1708', rotation: '0 -8 0', material: 'roughness:0.12;metalness:0.25' });
    for (let i = 0; i < 12; i++) {
      const z = (-3.5 + (i % 3) * 0.34).toFixed(2);
      E('a-box', {
        position: '-1.3 0.028 ' + z,
        width: 0.58, height: 0.012, depth: 0.14, color: '#753918',
        animation: `property:position;to:5.6 0.028 ${z};dur:${5000 + i * 320};delay:${i * 420};loop:true;easing:linear`
      });
    }

    // Grande arche Wonka dorée & violette au fond
    const arch = E('a-entity', { position: '0 0 -4.72' });
    E('a-torus', { position: '0 2.25 0', radius: 2.35, 'radius-tubular': 0.13, arc: 180, color: '#ffd166', material: 'metalness:0.6;roughness:0.22' }, arch);
    [-2.35, 2.35].forEach(x => E('a-cylinder', { position: `${x} 1.15 0`, radius: 0.13, height: 2.3, color: '#7b2cbf' }, arch));
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (Math.PI * i / 18);
      const x = Math.cos(a) * 2.35, y = 2.25 + Math.sin(a) * 2.35;
      E('a-sphere', { position: `${x} ${y} 0.04`, radius: 0.105, color: ['#ffd166', '#ff4d6d', '#9b5de5', '#06d6a0', '#4cc9f0'][i % 5], material: 'roughness:0.3' }, arch);
    }

    // Golden Tickets exposés sur les côtés
    const makeTicket = (x, y, z, rotY) => {
      const t = E('a-entity', { position: `${x} ${y} ${z}`, rotation: `0 ${rotY} 0` });
      E('a-box', { width: 0.65, height: 0.34, depth: 0.02, color: '#ffd166', material: 'metalness:0.7;roughness:0.2' }, t);
      E('a-box', { width: 0.58, height: 0.27, depth: 0.024, color: '#f4b400', material: 'metalness:0.55;roughness:0.28' }, t);
      E('a-text', { value: 'GOLDEN TICKET', position: '0 0.03 0.018', align: 'center', width: 1.45, color: '#2b0d3d' }, t);
      E('a-text', { value: 'WILLY WONKA', position: '0 -0.06 0.018', align: 'center', width: 1.15, color: '#5a2e18' }, t);
      return t;
    };
    makeTicket(-3.8, 2.25, -3.5, 24);
    makeTicket(3.8, 2.25, -3.5, -24);

    // Sucettes géantes rayées Wonka
    [[-4.7, '#9b5de5', '#ffd166'], [4.7, '#ff4d6d', '#ffd166']].forEach(([x, c, stripe]) => {
      const l = E('a-entity', { position: `${x} 0.1 -3.2` });
      E('a-cylinder', { position: '0 1.1 0', radius: 0.055, height: 2.2, color: '#f4e4c1' }, l);
      E('a-cylinder', { position: '0 2.35 0', radius: 0.52, height: 0.16, rotation: '90 0 0', color: c }, l);
      E('a-torus', { position: '0 2.35 0.1', radius: 0.34, 'radius-tubular': 0.045, color: stripe }, l);
      E('a-sphere', { position: '0 2.35 0.12', radius: 0.12, color: stripe }, l);
    });

    // Champignons bonbons géants au bord de la rivière
    [[-2.9, -4.3, '#ff4d6d'], [3.3, -4.3, '#9b5de5']].forEach(([x, z, cap]) => {
      const sh = E('a-entity', { position: `${x} 0 ${z}` });
      E('a-cylinder', { position: '0 0.35 0', radius: 0.11, height: 0.7, color: '#fff3e0' }, sh);
      E('a-sphere', { position: '0 0.72 0', radius: 0.36, scale: '1 0.55 1', color: cap }, sh);
    });

    // Wonka Bars sur la table
    // Déplacée hors du bol de mélange (phase 2) : coin arrière gauche de la table
    const bar = E('a-entity', { position: '-0.95 1.03 -2.0', rotation: '0 -18 0' });
    E('a-box', { width: 0.30, height: 0.042, depth: 0.17, color: '#6a1b9a' }, bar);
    E('a-box', { width: 0.25, height: 0.046, depth: 0.13, color: '#ffd166' }, bar);
    E('a-text', { value: 'WONKA BAR', position: '0 0.026 0', rotation: '-90 0 0', align: 'center', width: 0.72, color: '#2b0d3d' }, bar);

    // Étagère de présentation sous les poids
    const shelf = E('a-entity', { position: '0 0.84 -1.04' });
    E('a-box', { position: '0 0 0', width: 2.55, height: 0.12, depth: 0.48, color: '#5a2e18', material: 'roughness:0.55' }, shelf);
    E('a-box', { position: '0 -0.16 0.13', width: 2.4, height: 0.12, depth: 0.16, color: '#ffd166' }, shelf);
    [-1.15, 1.15].forEach(x => E('a-box', { position: `${x} -0.12 0`, width: 0.08, height: 0.26, depth: 0.42, color: '#9b5de5' }, shelf));

    // Tuyaux dorés et vannes sur les murs latéraux
    [-1, 1].forEach(side => {
      const x = side * 5.55;
      E('a-cylinder', { position: `${x} 2.35 -3.2`, radius: 0.065, height: 2.4, color: '#ffd166' });
      E('a-torus', { position: `${x - side * 0.12} 1.35 -3.2`, rotation: '0 0 90', radius: 0.18, 'radius-tubular': 0.045, color: '#9b5de5' });
      E('a-sphere', { position: `${x - side * 0.12} 1.35 -3.2`, radius: 0.08, color: '#ffd166' });
    });

    // Guirlande de lumières Wonka au plafond
    for (let i = 0; i < 7; i++) {
      const x = -3 + i;
      E('a-cylinder', { position: `${x} 3.75 -3.2`, radius: 0.012, height: 0.35, color: '#ffd166' });
      E('a-sphere', { position: `${x} 3.55 -3.2`, radius: 0.105, color: ['#ffd166', '#9b5de5', '#ff4d6d'][i % 3], material: 'emissive:#ffd166;emissiveIntensity:0.25' });
    }

    // Panneau d'identité Wonka au-dessus de l'arche
    const sign = E('a-entity', { position: '0 3.35 -4.55' });
    E('a-box', { width: 4.1, height: 0.46, depth: 0.09, color: '#ffd166' }, sign);
    E('a-box', { position: '0 0 0.055', width: 3.94, height: 0.34, depth: 0.02, color: '#4a148c' }, sign);
    E('a-text', { value: 'WILLY WONKA BALANCE LAB', position: '0 -0.03 0.075', align: 'center', width: 5.9, color: '#ffd166', 'wrap-count': 32 }, sign);

    // Gobstoppers flottants
    const candy = ['#ffd166', '#9b5de5', '#ff4d6d', '#06d6a0', '#4cc9f0'];
    [[-3.4, 2.45, -2.8], [3.4, 2.65, -3.1], [-2.7, 3.1, -4.1], [2.7, 3.05, -4.1]].forEach(([x, y, z], i) => {
      E('a-sphere', { position: `${x} ${y} ${z}`, radius: 0.12, color: candy[i], animation: `property:position;dir:alternate;to:${x} ${y + 0.16} ${z};dur:${2300 + i * 250};loop:true;easing:easeInOutSine` });
    });
  });
});
