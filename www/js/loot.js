import * as THREE from '../three.module.min.js';

export function createCrates(scene) {
  const spots = [[0, -6], [8, -12], [-10, 5]];
  const crates = spots.map(([x, z]) => {
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.8, 0.8),
      new THREE.MeshLambertMaterial({ color: 0x8a5a2b }));
    base.position.set(x, 0.4, z);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.15, 0.85),
      new THREE.MeshLambertMaterial({ color: 0xc9902f }));
    lid.position.set(x, 0.88, z);
    scene.add(base, lid);
    return { base, lid, open: false };
  });

  function near(p) {
    return crates.find(c => !c.open &&
      Math.hypot(c.base.position.x - p.x, c.base.position.z - p.z) < 2.5);
  }

  function open(crate) {
    crate.open = true;
    crate.lid.position.z -= 0.6;
    crate.lid.rotation.x = -1.2;
  }

  return { near, open };
}
