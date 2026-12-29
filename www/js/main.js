import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';
import { createPlayer } from './player.js';
import { input } from './joystick.js';

document.getElementById('title').textContent = CONFIG.gameName;

const scene = new THREE.Scene();
scene.background = new THREE.Color(CONFIG.colors.sky);
scene.fog = new THREE.Fog(CONFIG.colors.sky, 15, 45);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

scene.add(new THREE.HemisphereLight(0xbfd4ff, 0x334422, 2));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(5, 10, 5);
scene.add(sun);

const size = CONFIG.mapSize;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(size, size),
  new THREE.MeshLambertMaterial({ color: CONFIG.colors.ground })
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground, new THREE.GridHelper(size, size / 2, 0x222222, 0x2f472d));

const player = createPlayer();
scene.add(player.model);

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  player.update(dt, input.x, input.z);

  const p = player.model.position;
  camera.position.set(p.x, CONFIG.cameraHeight, p.z + CONFIG.cameraDistance);
  camera.lookAt(p.x, 1, p.z);
  renderer.render(scene, camera);
});
