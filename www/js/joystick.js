export const input = { x: 0, z: 0 };

const joy = document.getElementById('joy');
const knob = document.getElementById('knob');
let joyId = null;

function move(e) {
  const r = joy.getBoundingClientRect();
  let dx = e.clientX - (r.left + r.width / 2);
  let dy = e.clientY - (r.top + r.height / 2);
  const len = Math.hypot(dx, dy), max = 50;
  if (len > max) { dx *= max / len; dy *= max / len; }
  knob.style.transform = `translate(${dx}px,${dy}px)`;
  input.x = dx / max;
  input.z = dy / max;
}
function stop(e) {
  if (e.pointerId !== joyId) return;
  joyId = null;
  input.x = input.z = 0;
  knob.style.transform = '';
}
joy.addEventListener('pointerdown', e => {
  joyId = e.pointerId;
  joy.setPointerCapture(joyId);
  move(e);
});
joy.addEventListener('pointermove', e => { if (e.pointerId === joyId) move(e); });
joy.addEventListener('pointerup', stop);
joy.addEventListener('pointercancel', stop);
