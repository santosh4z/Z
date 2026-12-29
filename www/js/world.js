import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';

const { clamp, damp } = THREE.MathUtils;

export function createWorld(scene) {
  const solids = [], meshes = [], crates = [];
  const half = CONFIG.mapSize / 2;

  function solid(w, h, d, color, x, z) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, h / 2, z);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
    meshes.push(m);
    solids.push({ x1: x - w / 2, x2: x + w / 2, z1: z - d / 2, z2: z + d / 2, top: h });
    return m;
  }

  // ground with a soft noise texture
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1500; i++) {
    g.fillStyle = `rgba(0,0,0,${Math.random() * 0.18})`;
    g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(15, 15);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(CONFIG.mapSize, CONFIG.mapSize),
    new THREE.MeshLambertMaterial({ color: CONFIG.colors.ground, map: tex }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // boundary and cover walls
  solid(CONFIG.mapSize, 2.5, 0.5, 0x555b66, 0, -half);
  solid(CONFIG.mapSize, 2.5, 0.5, 0x555b66, 0, half);
  solid(0.5, 2.5, CONFIG.mapSize, 0x555b66, -half, 0);
  solid(0.5, 2.5, CONFIG.mapSize, 0x555b66, half, 0);
  solid(6, 2.2, 0.5, 0x8c5a4a, -7, -9);
  solid(0.5, 2.2, 5, 0x8c5a4a, 11, -3);
  solid(4, 1, 0.6, 0x777777, 4, 8);

  // rocks you can jump on
  [[-4, -3, 1.6], [6, 3, 1.2], [14, 12, 2], [-16, -14, 1.8]]
    .forEach(([x, z, s]) => solid(s, s * 0.6, s, 0x6f7378, x, z));

  // trees
  const leaves = new THREE.ConeGeometry(1.4, 3, 7);
  const green = new THREE.MeshLambertMaterial({ color: 0x2f5d34 });
  [[-12, 4], [-20, -5], [18, -16], [9, 17], [-8, 18], [22, 5], [-22, 16], [3, -20]]
    .forEach(([x, z]) => {
      solid(0.45, 2.4, 0.45, 0x5b3d26, x, z);
      const top = new THREE.Mesh(leaves, green);
      top.position.set(x, 3.6, z);
      top.castShadow = true;
      scene.add(top);
    });

  // crates
  [[0, -6], [8, -12], [-10, 5]].forEach(([x, z]) => {
    solid(1.2, 0.8, 0.8, 0x8a5a2b, x, z);
    const hinge = new THREE.Group();
    hinge.position.set(x, 0.8, z - 0.4);
    const lid = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.14, 0.85),
      new THREE.MeshLambertMaterial({ color: 0xc9902f }));
    lid.position.set(0, 0.07, 0.4);
    lid.castShadow = true;
    hinge.add(lid);
    scene.add(hinge);
    crates.push({ x, z, hinge, open: false });
  });

  function collide(p, r) {
    for (const s of solids) {
      if (p.y >= s.top - 0.35) continue;
      const dx = p.x - clamp(p.x, s.x1, s.x2);
      const dz = p.z - clamp(p.z, s.z1, s.z2);
      const d = Math.hypot(dx, dz);
      if (d >= r) continue;
      if (d > 0) {
        p.x += dx / d * (r - d);
        p.z += dz / d * (r - d);
      } else {
        const out = [p.x - s.x1 + r, s.x2 - p.x + r, p.z - s.z1 + r, s.z2 - p.z + r];
        const i = out.indexOf(Math.min(...out));
        if (i === 0) p.x = s.x1 - r;
        else if (i === 1) p.x = s.x2 + r;
        else if (i === 2) p.z = s.z1 - r;
        else p.z = s.z2 + r;
      }
    }
  }

  function ground(p) {
    let h = 0;
    for (const s of solids) {
      if (p.x > s.x1 - 0.2 && p.x < s.x2 + 0.2 && p.z > s.z1 - 0.2 && p.z < s.z2 + 0.2
          && s.top <= p.y + 0.35) h = Math.max(h, s.top);
    }
    return h;
  }

  const near = p => crates.find(k => !k.open && Math.hypot(k.x - p.x, k.z - p.z) < 2);
  const open = k => { k.open = true; };
  function update(dt) {
    for (const k of crates)
      if (k.open) k.hinge.rotation.x = damp(k.hinge.rotation.x, -1.9, 8, dt);
  }

  return { meshes, collide, ground, near, open, update };
}
