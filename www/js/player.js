import * as THREE from '../three.module.min.js';
import { GLTFLoader } from '../jsm/loaders/GLTFLoader.js';
import { CONFIG } from './config.js';

const { damp, clamp, lerp } = THREE.MathUtils;

export function createPlayer(world) {
  const player = new THREE.Group();
  const body = new THREE.Group();
  player.add(body);

  let mixer = null, idle, walk, run;
  let vy = 0, speed = 0, phase = 0, air = 0, squash = 0;
  let coyote = 0, buffered = 0;
  const vel = new THREE.Vector2();

  new GLTFLoader().load('./models/character.glb', gltf => {
    gltf.scene.traverse(o => {
      if (o.isMesh) { o.frustumCulled = false; o.castShadow = true; }
    });
    gltf.scene.rotation.y = Math.PI;
    gltf.scene.scale.setScalar(CONFIG.characterScale);
    body.add(gltf.scene);

    mixer = new THREE.AnimationMixer(gltf.scene);
    const get = name => mixer.clipAction(
      gltf.animations.find(a => a.name.toLowerCase() === name)).play();
    idle = get('idle'); walk = get('walk'); run = get('run');
    walk.timeScale = run.timeScale = 0;
    document.getElementById('load').style.display = 'none';
  }, undefined, () => {
    document.getElementById('load').textContent = 'Character failed to load';
  });

  function jump() { buffered = 0.15; }

  function animate(dt, backwards, grounded) {
    const { walkSpeed: W, runSpeed: R } = CONFIG;
    const t = clamp((speed - W) / (R - W), 0, 1);
    const move = clamp(speed / W, 0, 1);
    air = damp(air, grounded ? 0 : 1, 12, dt);

    idle.setEffectiveWeight((1 - move) * (1 - air));
    walk.setEffectiveWeight(move * (1 - t) * (1 - air));
    run.setEffectiveWeight(move * t * (1 - air) + air);

    // walk and run share one step cycle, so they never go out of sync
    const walkDur = walk.getClip().duration, runDur = run.getClip().duration;
    const ref = lerp(CONFIG.walkAnimSpeed, CONFIG.runAnimSpeed, t) * CONFIG.characterScale;
    const rate = speed > 0.1 ? clamp(speed / ref, 0.6, 1.5) : 0;
    const step = grounded ? rate / lerp(walkDur, runDur, t) * (backwards ? -1 : 1) : 0.15;
    phase = THREE.MathUtils.euclideanModulo(phase + step * dt, 1);
    walk.time = phase * walkDur;
    run.time = phase * runDur;
    mixer.update(dt);
  }

  function update(dt, input, yaw) {
    const power = Math.min(1, Math.hypot(input.x, input.z));
    const moving = power > 0.12;
    const target = !moving ? 0 : power < 0.7 ? CONFIG.walkSpeed : CONFIG.runSpeed;

    let tx = 0, tz = 0;
    if (moving) {
      const nx = input.x / Math.hypot(input.x, input.z);
      const nz = input.z / Math.hypot(input.x, input.z);
      tx = (Math.cos(yaw) * nx + Math.sin(yaw) * nz) * target;
      tz = (-Math.sin(yaw) * nx + Math.cos(yaw) * nz) * target;
    }
    vel.x = damp(vel.x, tx, CONFIG.acceleration, dt);
    vel.y = damp(vel.y, tz, CONFIG.acceleration, dt);

    const p = player.position;
    const oldX = p.x, oldZ = p.z;
    p.x += vel.x * dt;
    p.z += vel.y * dt;
    world.collide(p, 0.35);
    speed = damp(speed, Math.hypot(p.x - oldX, p.z - oldZ) / Math.max(dt, 0.001), 15, dt);

    const floor = world.ground(p);
    coyote = p.y - floor < 0.05 ? 0.1 : coyote - dt;
    buffered -= dt;
    if (buffered > 0 && coyote > 0) { vy = CONFIG.jumpPower; buffered = coyote = 0; }
    vy -= CONFIG.gravity * dt;
    p.y += vy * dt;
    if (p.y <= floor) {
      if (vy < -4) squash = 0.12;
      p.y = floor; vy = 0;
    }
    const grounded = p.y - floor < 0.05;
    squash = damp(squash, 0, 10, dt);
    body.scale.y = 1 - squash;

    player.rotation.y = yaw + Math.PI;
    const backwards = moving && input.z > 0.35;
    const turn = !moving ? 0 : backwards
      ? Math.atan2(input.x, input.z) : Math.atan2(-input.x, -input.z);
    body.rotation.y = damp(body.rotation.y, turn, CONFIG.turnSpeed, dt);

    if (mixer) animate(dt, backwards, grounded);
  }

  return { model: player, update, jump, get speed() { return speed; } };
}
