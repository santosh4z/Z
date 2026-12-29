import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';
import { createPlayer } from './player.js';
import { createCamera } from './camera.js';
import { createWorld } from './world.js';
import { input } from './joystick.js';

const $ = id => document.getElementById(id);
$('title').textContent = CONFIG.gameName;

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.sky);
scene.fog = new THREE.Fog(CONFIG.colors.sky, 20, 55);

scene.add(new THREE.HemisphereLight(0xcfe0ff, 0x45503a, 1.8));
const sun = new THREE.DirectionalLight(0xfff0d6, 2);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

const world = createWorld(scene);
const player = createPlayer(world);
scene.add(player.model);
const cam = createCamera(renderer.domElement, world.meshes);

addEventListener('resize', () => {
  cam.camera.aspect = innerWidth / innerHeight;
  cam.camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

try { $('sens').value = localStorage.getItem('sens') || 1; } catch {}
cam.view.sensitivity = +$('sens').value;
$('sens').addEventListener('input', e => {
  cam.view.sensitivity = +e.target.value;
  try { localStorage.setItem('sens', e.target.value); } catch {}
});
$('gear').addEventListener('click', () => {
  $('panel').style.display = $('panel').style.display === 'block' ? 'none' : 'block';
});

let nearby = null, timer = 0;
$('jump').addEventListener('pointerdown', () => player.jump());
$('use').addEventListener('pointerdown', () => {
  if (!nearby) return;
  world.open(nearby);
  $('msg').textContent = 'You found ammo!';
  clearTimeout(timer);
  timer = setTimeout(() => $('msg').textContent = '', 2000);
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, input, cam.view.yaw);
  world.update(dt);

  const p = player.model.position;
  cam.follow(p, player.speed, dt);
  sun.position.set(p.x + 8, 15, p.z + 5);
  sun.target.position.copy(p);

  nearby = world.near(p);
  $('use').style.display = nearby ? 'block' : 'none';
  renderer.render(scene, cam.camera);
});
