/* =========================================================
   theater.js — shared by all four season pages
   - opens/closes the curtains
   - runs the day → sunset → night → sunrise loop
   - moves the sun and moon, makes stars, moon eyes follow you
   - idle hint: wiggles something if nobody has touched anything
   ========================================================= */

// How long one full day/night loop takes, in seconds.
// Tip: add ?speed=10 to the URL to watch the loop 10x faster while testing.
const CYCLE_SECONDS = 60;
const speed = Number(new URLSearchParams(location.search).get("speed")) || 1;

const body = document.body;
const stage = document.querySelector(".stage");
const sky = document.querySelector(".sky");
const sun = document.querySelector(".sun");
const moon = document.querySelector(".moon");

/* ---------- CURTAINS ---------- */
window.addEventListener("load", () => {
  setTimeout(() => body.classList.add("open"), 400);
});

document.getElementById("back").addEventListener("click", () => {
  body.classList.remove("open");                      // curtains close...
  setTimeout(() => (location.href = "index.html"), 1300); // ...then go to the lobby
});

/* ---------- STARS ---------- */
const starBox = document.querySelector(".stars");
for (let i = 0; i < 45; i++) {
  const s = document.createElement("div");
  s.className = "star";
  s.style.left = Math.random() * 100 + "%";
  s.style.top = Math.random() * 100 + "%";
  s.style.animationDelay = Math.random() * 3 + "s";
  starBox.appendChild(s);
}

/* ---------- DAY / NIGHT LOOP ---------- */
// t goes from 0 to 1 over one loop. These keyframes say which sky
// we're in at each moment; in between, colors blend smoothly.
const keyframes = [
  { t: 0.0,  phase: "day" },
  { t: 0.35, phase: "day" },
  { t: 0.45, phase: "sunset" },
  { t: 0.55, phase: "night" },
  { t: 0.85, phase: "night" },
  { t: 0.95, phase: "sunrise" },
  { t: 1.0,  phase: "day" },
];

// Read this season's sky colors from its CSS (--day-top etc.)
const css = getComputedStyle(body);
const skyColors = {};
for (const phase of ["day", "sunset", "night", "sunrise"]) {
  skyColors[phase] = {
    top: hexToRgb(css.getPropertyValue(`--${phase}-top`)),
    bottom: hexToRgb(css.getPropertyValue(`--${phase}-bottom`)),
  };
}

function update() {
  const seconds = (performance.now() / 1000) * speed;
  const t = (seconds / CYCLE_SECONDS) % 1;

  // find which two keyframes we're between, and how far (f = 0..1)
  let i = 0;
  while (t > keyframes[i + 1].t) i++;
  const a = keyframes[i], b = keyframes[i + 1];
  const f = (t - a.t) / (b.t - a.t || 1);

  // blend the sky colors
  const top = mix(skyColors[a.phase].top, skyColors[b.phase].top, f);
  const bottom = mix(skyColors[a.phase].bottom, skyColors[b.phase].bottom, f);
  sky.style.background = `linear-gradient(${top}, ${bottom})`;

  // how "night" is it? 0 = full day, 1 = full night (stars, glows use this)
  const nightness = (p) => (p === "night" ? 1 : p === "sunset" || p === "sunrise" ? 0.35 : 0);
  const night = nightness(a.phase) * (1 - f) + nightness(b.phase) * f;
  body.style.setProperty("--night", night.toFixed(3));

  // body gets data-phase="day" | "sunset" | "night" | "sunrise"
  // so season CSS can do:  body[data-phase="night"] .window { ... }
  body.dataset.phase = f < 0.5 ? a.phase : b.phase;

  // sun is up from t = -0.05 to 0.5, moon from 0.45 to 1.0
  placeOnArc(sun, (t + 0.05) / 0.55);
  placeOnArc(moon, (t - 0.45) / 0.55);

  requestAnimationFrame(update);
}
requestAnimationFrame(update);

// p = 0 (rising, left) → 1 (setting, right). Outside that it hides below the hills.
function placeOnArc(el, p) {
  if (p < 0 || p > 1) { el.style.top = "120%"; return; }
  el.style.left = 8 + 84 * p + "%";
  el.style.top = 75 - 58 * Math.sin(Math.PI * p) + "%";
}

/* ---------- MOON EYES FOLLOW THE CURSOR ---------- */
function lookAt(x, y) {
  document.querySelectorAll(".eye").forEach((eye) => {
    const box = eye.getBoundingClientRect();
    const dx = x - (box.left + box.width / 2);
    const dy = y - (box.top + box.height / 2);
    const angle = Math.atan2(dy, dx);
    const reach = box.width * 0.22; // how far the pupil can move
    const pupil = eye.querySelector(".pupil");
    pupil.style.transform = `translate(${Math.cos(angle) * reach}px, ${Math.sin(angle) * reach}px)`;
  });
}
window.addEventListener("pointermove", (e) => lookAt(e.clientX, e.clientY));
window.addEventListener("pointerdown", (e) => lookAt(e.clientX, e.clientY)); // phones: follow taps

/* ---------- IDLE HINT ---------- */
// If nobody moves or clicks for 8 seconds, wiggle a random interactive thing.
let idleTimer;
function resetIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    const things = document.querySelectorAll("[data-interactive]");
    if (!things.length) return;
    const pick = things[Math.floor(Math.random() * things.length)];
    pick.classList.add("hint");
    pick.addEventListener("animationend", () => pick.classList.remove("hint"), { once: true });
    resetIdle();
  }, 8000);
}
["pointermove", "pointerdown", "keydown"].forEach((ev) => window.addEventListener(ev, resetIdle));
resetIdle();

/* ---------- HELPERS ---------- */
function hexToRgb(hex) {
  hex = hex.trim().replace("#", "");
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}
function mix(c1, c2, f) {
  const c = c1.map((v, i) => Math.round(v + (c2[i] - v) * f));
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
}

// Used by season scripts: stage height in px (for things that fall to the floor)
function stageHeight() {
  return stage.getBoundingClientRect().height;
}
