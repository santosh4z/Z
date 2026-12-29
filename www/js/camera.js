import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';

const { damp, clamp } = THREE.MathUtils;

export function createCamera(surface, solids) {
  const camera = new THREE.PerspectiveCamera(CONFIG.fov, innerWidth / innerHeight, 0.1, 200);
  const view = { yaw: 0, pitch: -0.15, sensitivity: 1 };
  const goal = { yaw: 0, pitch: -0.15 };
  const ray = new THREE.Raycaster();
  const forward = new THREE.Vector3(), back = new THREE.Vector3();
  const pivot = new THREE.Vector3(), target = new THREE.Vector3();
  let id = null, lastX = 0, lastY = 0, dist = CONFIG.cameraDistance, height = 0;

  surface.addEventListener('pointerdown', e => {
    if (id !== null) return;
    id = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    surface.setPointerCapture(id);
  });
  surface.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    const s = CONFIG.lookSpeed * view.sensitivity;
    goal.yaw -= (e.clientX - lastX) * s;
    goal.pitch = clamp(goal.pitch - (e.clientY - lastY) * s, -1, 0.5);
    lastX = e.clientX; lastY = e.clientY;
  });
  const end = e => { if (e.pointerId === id) id = null; };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);

  function follow(p, speed, dt) {
    view.yaw = damp(view.yaw, goal.yaw, 30, dt);
    view.pitch = damp(view.pitch, goal.pitch, 30, dt);
    const { yaw, pitch } = view;

    forward.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    height = damp(height, p.y, 12, dt);
    pivot.set(
      p.x + Math.cos(yaw) * CONFIG.cameraShoulder,
      height + CONFIG.cameraHeight,
      p.z - Math.sin(yaw) * CONFIG.cameraShoulder);

    // stop the camera going through walls
    back.copy(forward).negate();
    ray.set(pivot, back);
    ray.far = CONFIG.cameraDistance;
    const hit = ray.intersectObjects(solids, false)[0];
    const want = hit ? Math.max(0.6, hit.distance - 0.25) : CONFIG.cameraDistance;
    dist = want < dist ? want : damp(dist, want, 6, dt);

    camera.position.copy(pivot).addScaledVector(back, dist);
    camera.position.y = Math.max(camera.position.y, 0.4);
    camera.lookAt(target.copy(camera.position).addScaledVector(forward, 10));

    const run = clamp((speed - CONFIG.walkSpeed) / (CONFIG.runSpeed - CONFIG.walkSpeed), 0, 1);
    camera.fov = damp(camera.fov, CONFIG.fov + run * 7, 6, dt);
    camera.updateProjectionMatrix();
  }

  return { camera, view, follow };
}
