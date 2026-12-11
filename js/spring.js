/* =========================================================
   SPRING — the balloon floats away from the cursor

   The slow drift around the sky comes from CSS (css/spring.css).
   This adds an extra nudge on top: when the cursor gets close,
   the balloon is gently pushed away, then slowly drifts back
   to its normal path once the cursor leaves.
   ========================================================= */

const balloon = document.querySelector(".balloon");

// Settings to play with
const SHY = {
  distance: 0.9,   // how close the cursor can get before it reacts (× balloon width)
  push: 0.35,      // how strongly it floats away (bigger = faster escape)
  drag: 0.94,      // how floaty it is (closer to 1 = glides longer)
  comeBack: 0.0008 // how strongly it returns to its normal path (smaller = slower)
};

let mouse = { x: -9999, y: -9999 }; // start "far away" until the mouse moves
let offset = { x: 0, y: 0 };        // how far it has been pushed, in px
let speed = { x: 0, y: 0 };

window.addEventListener("pointermove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
// cursor leaves the window: pretend it's far away
document.addEventListener("pointerleave", () => {
  mouse.x = -9999;
  mouse.y = -9999;
});

function float() {
  const box = balloon.getBoundingClientRect();
  // middle of the round part of the balloon (a bit above its center)
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height * 0.4;

  // 1. Is the cursor close? Push away from it.
  const dx = cx - mouse.x;
  const dy = cy - mouse.y;
  const dist = Math.hypot(dx, dy);
  const reach = box.width * SHY.distance;
  if (dist < reach && dist > 0) {
    const strength = (1 - dist / reach) * SHY.push; // closer = stronger push
    speed.x += (dx / dist) * strength;
    speed.y += (dy / dist) * strength * 0.6;        // mostly sideways, like wind
  }

  // 2. Slowly pull back toward its normal drifting path
  speed.x -= offset.x * SHY.comeBack;
  speed.y -= offset.y * SHY.comeBack;

  // 3. Keep it in the sky: nudge back if it reaches an edge or the hills
  if (box.left < 0) speed.x += 0.3;
  if (box.right > window.innerWidth) speed.x -= 0.3;
  if (box.top < 0) speed.y += 0.3;
  if (box.bottom > window.innerHeight * 0.75) speed.y -= 0.3;

  // 4. Slow down a little each frame so the motion stays soft
  speed.x *= SHY.drag;
  speed.y *= SHY.drag;
  offset.x += speed.x;
  offset.y += speed.y;

  // "transform" adds on top of the CSS drift (which uses translate/top/rotate)
  balloon.style.transform = `translate(${offset.x}px, ${offset.y}px)`;

  requestAnimationFrame(float);
}
requestAnimationFrame(float);
