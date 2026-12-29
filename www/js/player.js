import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';

function box(w, h, d, color, x, y, z, parent) {
  const m = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshLambertMaterial({ color })
  );
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function createPlayer() {
  const c = CONFIG.colors;
  const player = new THREE.Group();
  box(0.8, 0.9, 0.45, c.shirt, 0, 1.35, 0, player);
  box(0.55, 0.55, 0.55, c.skin, 0, 2.08, 0, player);
  box(0.1, 0.1, 0.05, 0x000000, -0.12, 2.12, 0.29, player);
  box(0.1, 0.1, 0.05, 0x000000, 0.12, 2.12, 0.29, player);

  function limb(x, y, w, color) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, 0);
    box(w, 0.9, w, color, 0, -0.45, 0, pivot);
    player.add(pivot);
    return pivot;
  }
  const legL = limb(-0.2, 0.9, 0.32, c.pants);
  const legR = limb(0.2, 0.9, 0.32, c.pants);
  const armL = limb(-0.53, 1.8, 0.24, c.skin);
  const armR = limb(0.53, 1.8, 0.24, c.skin);
  player.rotation.y = Math.PI;

  let walk = 0;
  function update(dt, mx, mz) {
    const power = Math.hypot(mx, mz);
    if (power > 0.1) {
      const edge = CONFIG.mapSize / 2 - 1;
      const step = CONFIG.playerSpeed * dt;
      player.position.x = THREE.MathUtils.clamp(player.position.x + mx * step, -edge, edge);
      player.position.z = THREE.MathUtils.clamp(player.position.z + mz * step, -edge, edge);
      player.rotation.y = Math.atan2(mx, mz);
      walk += dt * 10 * power;
    } else {
      walk = 0;
    }
    const swing = Math.sin(walk) * 0.7;
    legL.rotation.x = swing;  legR.rotation.x = -swing;
    armL.rotation.x = -swing; armR.rotation.x = swing;
  }

  return { model: player, update };
}
