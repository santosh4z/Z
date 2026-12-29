import * as THREE from '../three.module.min.js';
import { CONFIG } from './config.js';

export function createCamera(surface) {
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.1, 200);
  const view = { yaw: 0, pitch: -0.15 };
  let id = null, lastX = 0, lastY = 0;

  surface.addEventListener('pointerdown', e => {
    if (id !== null) return;
    id = e.pointerId; lastX = e.clientX; lastY = e.clientY;
    surface.setPointerCapture(id);
  });
  surface.addEventListener('pointermove', e => {
    if (e.pointerId !== id) return;
    view.yaw -= (e.clientX - lastX) * CONFIG.lookSpeed;
    view.pitch = THREE.MathUtils.clamp(
      view.pitch - (e.clientY - lastY) * CONFIG.lookSpeed, -1, 0.4);
    lastX = e.clientX; lastY = e.clientY;
  });
  const end = e => { if (e.pointerId === id) id = null; };
  surface.addEventListener('pointerup', end);
  surface.addEventListener('pointercancel', end);

  function follow(p) {
    const { yaw, pitch } = view;
    const forward = new THREE.Vector3(
      -Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      -Math.cos(yaw) * Math.cos(pitch));
    const pivot = new THREE.Vector3(
      p.x + Math.cos(yaw) * CONFIG.cameraShoulder,
      p.y + 1.8,
      p.z - Math.sin(yaw) * CONFIG.cameraShoulder);
    camera.position.copy(pivot).addScaledVector(forward, -CONFIG.cameraDistance);
    camera.position.y = Math.max(camera.position.y, 0.3);
    camera.lookAt(pivot.addScaledVector(forward, 10));
  }

  return { camera, view, follow };
}
