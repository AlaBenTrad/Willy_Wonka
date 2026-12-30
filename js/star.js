// Étoile 3D dorée (forme extrudée avec biseau) : progression des missions
AFRAME.registerComponent('star', {
  schema: { color: { default: '#6b5a4e' }, size: { default: 0.1 }, depth: { default: 0.03 } },
  init() {
    const s = this.data.size, shape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.46 : s, a = Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: this.data.depth, bevelEnabled: true,
      bevelThickness: s * 0.12, bevelSize: s * 0.12, bevelSegments: 2
    });
    geo.center();
    this.mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: this.data.color, metalness: 0.6, roughness: 0.3 }));
    this.el.setObject3D('star', this.mesh);
  },
  update() { if (this.mesh) this.mesh.material.color.set(this.data.color); },
  remove() { this.el.removeObject3D('star'); }
});
