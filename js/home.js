/* =========================================================
   HOME — the objects are lowered into the frame on their
   strings (like the winter stars), then wait. Click one and
   it's pulled back up and you go to its season.
   ========================================================= */

const scene = document.querySelector(".home-scene");
const svg = document.querySelector(".strings");

// Settings to play with
const FEEL = {
  introDelay: 400,      // ms before the first object starts coming down
  introGap: 350,        // ms between each object starting its drop
  introDuration: 3500,  // ms each object takes to lower into place (bigger = slower)
  introBounce: 0.6,     // how much it dips past its spot and settles (0 = none)
  leaveDuration: 900,   // ms for a clicked object to be pulled back up before the page changes
  stringTop: -30,       // where every string starts (px from the top; negative = above the window)
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- set up each object ---------- */
const objects = Array.from(document.querySelectorAll(".hanging")).map((el, i) => {
  const img = el.querySelector("img");
  img.draggable = false;
  const [px, py] = el.dataset.attach.split(" ").map(Number);
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.appendChild(path);
  return {
    el, img, path,
    anchorX: Number(el.dataset.anchor),   // where the string is tied (% of window width)
    attach: { x: px, y: py },             // where the string meets the object (fraction of image)
    rig: reduceMotion ? 0 : -window.innerHeight * 1.2,
    startHeight: window.innerHeight * 1.2,
    startAt: FEEL.introDelay + i * FEEL.introGap,
    leavingSince: null,                   // set when it's clicked
    canvas: null,
  };
});

/* ---------- "did I click the object, or the empty space around it?" ---------- */
objects.forEach((o) => {
  const copy = () => {
    const c = document.createElement("canvas");
    c.width = o.img.naturalWidth;
    c.height = o.img.naturalHeight;
    c.getContext("2d").drawImage(o.img, 0, 0);
    o.canvas = c;
  };
  if (o.img.complete) copy();
  else o.img.addEventListener("load", copy);
});

function isOnObject(o, x, y) {
  const left = o.el.offsetLeft;
  const top = o.el.offsetTop + o.rig;
  const w = o.el.offsetWidth, h = o.el.offsetHeight;
  if (x < left || y < top || x > left + w || y > top + h) return false;
  if (!o.canvas) return true;
  const px = Math.floor(((x - left) / w) * o.canvas.width);
  const py = Math.floor(((y - top) / h) * o.canvas.height);
  try {
    return o.canvas.getContext("2d").getImageData(px, py, 1, 1).data[3] > 30;
  } catch (err) {
    return true; // browser won't let us read pixels: use the whole box
  }
}

function objectAt(e) {
  const box = scene.getBoundingClientRect();
  const x = e.clientX - box.left, y = e.clientY - box.top;
  return objects.find((o) => isOnObject(o, x, y)) || null;
}

/* ---------- hover: pointer hand over an object ---------- */
scene.addEventListener("pointermove", (e) => {
  scene.style.cursor = objectAt(e) ? "pointer" : "";
});

/* ---------- click: pull it back up, then go to its season ---------- */
let leaving = false;
objects.forEach((o) => {
  // the <a> tags are real links (good for keyboards/screen readers),
  // but for mouse clicks we play the "pulled up" animation first
  o.el.addEventListener("click", (e) => e.preventDefault());
});
scene.addEventListener("click", (e) => {
  if (leaving) return;
  const o = objectAt(e);
  if (!o) return;
  leaving = true;
  o.leavingSince = performance.now();
  setTimeout(() => (location.href = o.el.getAttribute("href")), reduceMotion ? 0 : FEEL.leaveDuration);
});
// keyboard (Tab to an object, press Enter) still works
objects.forEach((o) => {
  o.el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") location.href = o.el.getAttribute("href");
  });
});

/* ---------- easing for the drop ---------- */
function easeOutBack(t, bounce) {
  const c = bounce + 1;
  return 1 + c * Math.pow(t - 1, 3) + bounce * Math.pow(t - 1, 2);
}

/* ---------- every frame: move objects, draw strings ---------- */
const startTime = performance.now();

function frame(now) {
  const W = scene.clientWidth;
  const H = scene.clientHeight;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const elapsed = now - startTime;

  objects.forEach((o) => {
    if (o.leavingSince !== null) {
      // clicked: pulled back up and out of sight
      const p = Math.min(1, (now - o.leavingSince) / FEEL.leaveDuration);
      o.rig = -o.startHeight * p * p; // starts slow, speeds up
    } else if (!reduceMotion) {
      // intro: slowly lowered into place
      const p = Math.min(1, Math.max(0, (elapsed - o.startAt) / FEEL.introDuration));
      o.rig = -o.startHeight * (1 - easeOutBack(p, FEEL.introBounce));
    }

    o.el.style.transform = `translateY(${o.rig}px)`;

    // string: from above the window down to where it meets the object
    const x = (o.anchorX / 100) * W;
    const bx = o.el.offsetLeft + o.attach.x * o.el.offsetWidth;
    const by = o.el.offsetTop + o.attach.y * o.el.offsetHeight + o.rig;
    o.path.setAttribute("d", `M ${x} ${FEEL.stringTop + o.rig} L ${bx} ${by}`);
  });

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
