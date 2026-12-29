import * as THREE from '../three.module.min.js';
import { GLTFLoader } from '../jsm/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';

export function createPlayer() {
  const player = new THREE.Group();
  const body = new THREE.Group();
  player.add(body);

  let mixer = null, current = null, vy = 0;
  const actions = {};

  new GLTFLoader().load('./models/character.glb', gltf => {
    const skin = new THREE.MeshStandardMaterial({
      color: 0xaaaaaa, roughness: 0.6, wireframe: CONFIG.wireframe });
    gltf.scene.traverse(o => {
      if (o.isMesh) { o.material = skin; o.frustumCulled = false; }
    });
    body.add(gltf.scene);
    mixer = new THREE.AnimationMixer(gltf.scene);
    gltf.animations.forEach(a => actions[a.name] = mixer.clipAction(a));
    play('idle');
  }, undefined, () => {
    document.getElementById('msg').textContent = 'Character failed to load';
  });

  function play(name) {
    const next = actions[name];
    if (!next || next === current) return;
    next.reset().fadeIn(0.2).play();
    if (current) current.fadeOut(0.2);
    current = next;
  }

  function jump() {
    if (player.position.y === 0) vy = CONFIG.jumpPower;
  }

  function update(dt, ix, iz, yaw) {
    const power = Math.hypot(ix, iz);
    const moving = power > 0.1;
    const running = power > 0.6;
    const speed = running ? CONFIG.playerSpeed : CONFIG.walkSpeed;

    if (moving) {
      const nx = ix / power, nz = iz / power;
      const step = speed * dt;
      const edge = CONFIG.mapSize / 2 - 1;
      const x = Math.cos(yaw) * nx + Math.sin(yaw) * nz;
      const z = -Math.sin(yaw) * nx + Math.cos(yaw) * nz;
      player.position.x = THREE.MathUtils.clamp(player.position.x + x * step, -edge, edge);
      player.position.z = THREE.MathUtils.clamp(player.position.z + z * step, -edge, edge);
    }

    player.rotation.y = yaw + Math.PI;
    const back = iz > 0.3;
    const turn = !moving ? 0 : back ? Math.atan2(ix, iz) : Math.atan2(-ix, -iz);
    body.rotation.y += (turn - body.rotation.y) * Math.min(1, dt * 12);

    vy -= CONFIG.gravity * dt;
    player.position.y += vy * dt;
    if (player.position.y <= 0) { player.position.y = 0; vy = 0; }
    const air = player.position.y > 0;

    play(air ? 'run' : moving ? (running ? 'run' : 'walk') : 'idle');
    if (current) current.timeScale = air ? 0.3 : (moving && back ? -1 : 1);
    if (mixer) mixer.update(dt);
  }

  return { model: player, update, jump };
}
