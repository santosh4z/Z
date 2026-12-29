export const input = { x: 0, z: 0 };

const zone = document.getElementById('zone');
const joy = document.getElementById('joy');
const knob = document.getElementById('knob');
const MAX = 60;
let id = null, cx = 0, cy = 0;

function place(x, y) {
  joy.style.left = x - 65 + 'px';
  joy.style.top = y - 65 + 'px';
}
function home() { place(110, innerHeight - 110); }

function move(e) {
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const len = Math.hypot(dx, dy);
  if (len > MAX) { dx *= MAX / len; dy *= MAX / len; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  input.x = dx / MAX;
  input.z = dy / MAX;
}
function reset() {
  id = null;
  input.x = input.z = 0;
  knob.style.transform = '';
  home();
}

zone.addEventListener('pointerdown', e => {
  if (id !== null) return;
  id = e.pointerId; cx = e.clientX; cy = e.clientY;
  zone.setPointerCapture(id);
  place(cx, cy);
});
zone.addEventListener('pointermove', e => { if (e.pointerId === id) move(e); });
const end = e => { if (e.pointerId === id) reset(); };
zone.addEventListener('pointerup', end);
zone.addEventListener('pointercancel', end);
addEventListener('blur', reset);
addEventListener('resize', home);
home();
