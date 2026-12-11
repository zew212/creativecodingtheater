

const scene = document.querySelector(".winter-scene");
const svg = document.querySelector(".strings");

const FEEL = {
  introDelay: 300,      // ms before the first piece starts coming down
  introGap: 300,        // ms between each piece starting its drop
  introDuration: 3500,  // ms each piece takes to lower into place (bigger = slower)
  introBounce: 0.6,     // how much it dips past its spot and settles (0 = none)
  stringTop: -30,       // where every string starts, in px from the top of the window
   //   (negative = above the window, so you never see the end)
  springiness: 0.02, // how strongly a star is pulled back to its spot
  wobble: 0.88,      // closer to 1 = more bouncing/swinging before it settles
  swing: 1.2,        // how much a star tilts while moving
  brush: 0.7,        // how hard the strings get pulled when your cursor brushes them
  maxBend: 60,       // the most a string can bend, in px
  stringSnap: 0.05,  // how quickly a bent string springs back
  stringWobble: 0.9, // closer to 1 = string vibrates longer before going still
  nudge: 0.15,       // how much brushing a string makes its star sway
  maxTilt: 18,       // most it can tilt, in degrees
};

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/*  set up each star  */
const stars = Array.from(document.querySelectorAll(".hanging")).map((el, i) => {
  el.draggable = false; // no browser "ghost image" when dragging
  const [ax, ay] = el.dataset.anchor.split(" ").map(Number);
  const [px, py] = el.dataset.attach.split(" ").map(Number);

  // the star swings around the point where the string meets it
  el.style.transformOrigin = `${px * 100}% ${py * 100}%`;

  // the string is a curve (path) so it can bend when brushed
  const line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  svg.appendChild(line);

  return {
    el, line,
    anchor: { x: ax, y: ay },   // where the string is tied (% of window)
    attach: { x: px, y: py },   // where the string meets the star (fraction of image)
    pull: { x: 0, y: 0 },       // how far you've pulled the star from its spot (px)
    speed: { x: 0, y: 0 },
    tilt: 0,
    bend: 0,          // how far the string is bent sideways right now (px)
    bendSpeed: 0,
    bendAt: 0.5,      // where along the string it was brushed (0 = top, 1 = star)
    ends: null,       // the string's two end points, saved each frame
    // the whole star + string starts above the window for the intro
    rig: reduceMotion ? 0 : -window.innerHeight * 1.2,
    startHeight: window.innerHeight * 1.2, // how far above its spot it starts
    startAt: FEEL.introDelay + i * FEEL.introGap,
    canvas: null,
  };
});

/*  "did I click the foil, or the empty space around it?"  */
stars.forEach((s) => {
  const copy = () => {
    const c = document.createElement("canvas");
    c.width = s.el.naturalWidth;
    c.height = s.el.naturalHeight;
    c.getContext("2d").drawImage(s.el, 0, 0);
    s.canvas = c;
  };
  if (s.el.complete) copy();
  else s.el.addEventListener("load", copy);
});

// where the string meets the star when it's resting (px inside the scene)
function restPoint(s) {
  return {
    x: s.el.offsetLeft + s.attach.x * s.el.offsetWidth,
    y: s.el.offsetTop + s.attach.y * s.el.offsetHeight,
  };
}

function isOnFoil(s, x, y) {
  // undo the star's movement + tilt to find which pixel of the image is under (x, y)
  const rest = restPoint(s);
  const pivotX = rest.x + s.pull.x;
  const pivotY = rest.y + s.pull.y + s.rig;
  const a = (-s.tilt * Math.PI) / 180;
  const dx = x - pivotX, dy = y - pivotY;
  const lx = dx * Math.cos(a) - dy * Math.sin(a) + s.attach.x * s.el.offsetWidth;
  const ly = dx * Math.sin(a) + dy * Math.cos(a) + s.attach.y * s.el.offsetHeight;
  if (lx < 0 || ly < 0 || lx > s.el.offsetWidth || ly > s.el.offsetHeight) return false;
  if (!s.canvas) return true;
  const px = Math.floor((lx / s.el.offsetWidth) * s.canvas.width);
  const py = Math.floor((ly / s.el.offsetHeight) * s.canvas.height);
  try {
    return s.canvas.getContext("2d").getImageData(px, py, 1, 1).data[3] > 30;
  } catch (err) {
    return true; // browser won't let us read pixels: use the whole box
  }
}

/*  dragging  */
let held = null;      // the star that's being held
let grab = { x: 0, y: 0 };
let topZ = 10;

function scenePoint(e) {
  const box = scene.getBoundingClientRect();
  return { x: e.clientX - box.left, y: e.clientY - box.top };
}

scene.addEventListener("pointerdown", (e) => { // pointer down means the user clicked
  const p = scenePoint(e);
  // check the front-most star first
  const order = [...stars].sort((a, b) => (Number(b.el.style.zIndex) || 0) - (Number(a.el.style.zIndex) || 0));
  const s = order.find((st) => isOnFoil(st, p.x, p.y)); // isOnFoil means "is the cursor over the star?"
  if (!s) return;
  held = s;
  grab = { x: p.x - s.pull.x, y: p.y - s.pull.y };
  s.el.style.zIndex = ++topZ;
  s.el.classList.add("dragging");
  scene.setPointerCapture(e.pointerId);
  e.preventDefault();
});

/*  brushing the strings 
   Each time the cursor moves, check if the little line it just traveled
   crosses any string. If it does, push that string sideways */
let lastPointer = null;

function crossing(p1, p2, a, b) {
  // do segment p1->p2 (cursor path) and a->b (string) cross?
  // returns how far along the string (0..1) they cross, or null
  const d = (p2.x - p1.x) * (b.y - a.y) - (p2.y - p1.y) * (b.x - a.x);
  if (d === 0) return null;
  const t = ((a.x - p1.x) * (b.y - a.y) - (a.y - p1.y) * (b.x - a.x)) / d; // along cursor path
  const u = ((a.x - p1.x) * (p2.y - p1.y) - (a.y - p1.y) * (p2.x - p1.x)) / d; // along string
  return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? u : null;
}

function brushStrings(p1, p2) { //p1 is where the cursor was a moment ago and p2 is where it is now
  stars.forEach((s) => {
    if (!s.ends || s === held) return;
    const [a, b] = s.ends;
    const u = crossing(p1, p2, a, b);
    if (u === null) return;
    // which way is "sideways" for this string, and how fast was the cursor going that way?
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len; 
    const push = (p2.x - p1.x) * nx + (p2.y - p1.y) * ny; 
    s.bendAt = Math.min(0.9, Math.max(0.1, u));
    s.bendSpeed += push * FEEL.brush;
    s.speed.x += (p2.x - p1.x) * FEEL.nudge * u; // the star sways a little too
  });
}

scene.addEventListener("pointermove", (e) => {
  const p = scenePoint(e);
  if (lastPointer) brushStrings(lastPointer, p);
  lastPointer = p;
  if (!held) {
    scene.style.cursor = stars.some((s) => isOnFoil(s, p.x, p.y)) ? "grab" : "";
    return;
  }
  const newX = p.x - grab.x;
  const newY = p.y - grab.y;
  held.speed.x = newX - held.pull.x; // remember how fast it's moving (for the swing)
  held.speed.y = newY - held.pull.y;
  held.pull.x = newX;
  held.pull.y = newY;
  scene.style.cursor = "grabbing";
});

function letGo() {
  if (!held) return;
  held.el.classList.remove("dragging");
  held = null;
  scene.style.cursor = "";
}
scene.addEventListener("pointerup", letGo);
scene.addEventListener("pointercancel", letGo);

/*  easing for the intro drop 
   0 -> 1, overshooting slightly before landing on 1 (bounce = how much) */
function easeOutBack(t, bounce) {
  const c = bounce + 1;
  return 1 + c * Math.pow(t - 1, 3) + bounce * Math.pow(t - 1, 2);
}

/* ---------- every frame: move stars, draw strings ---------- */
const startTime = performance.now();

function frame(now) {
  const W = scene.clientWidth;
  const H = scene.clientHeight;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  const elapsed = now - startTime;

  stars.forEach((s) => {
    // 1. intro: slowly lower the piece + string into place.
    //    "progress" goes 0 -> 1 over introDuration; the easing starts fast-ish,
    //    slows down, dips a tiny bit past its spot, then settles.
    if (!reduceMotion) {
      const progress = Math.min(1, Math.max(0, (elapsed - s.startAt) / FEEL.introDuration));
      s.rig = -s.startHeight * (1 - easeOutBack(progress, FEEL.introBounce));
    }

    // 2. not being held: spring back to its resting spot
    if (s !== held) {
      s.speed.x += -s.pull.x * FEEL.springiness;
      s.speed.y += -s.pull.y * FEEL.springiness;
      s.speed.x *= FEEL.wobble;
      s.speed.y *= FEEL.wobble;
      s.pull.x += s.speed.x;
      s.pull.y += s.speed.y;
    }

    // 3. tilt with sideways movement, like swinging on its string
    const targetTilt = Math.max(-FEEL.maxTilt, Math.min(FEEL.maxTilt, -s.speed.x * FEEL.swing));
    s.tilt += (targetTilt - s.tilt) * 0.15;

    // move the star
    s.el.style.transform =
      `translate(${s.pull.x}px, ${s.pull.y + s.rig}px) rotate(${s.tilt}deg)`;

    // 4. the string's bend springs back to straight (vibrating a little)
    s.bendSpeed += -s.bend * FEEL.stringSnap;
    s.bendSpeed *= FEEL.stringWobble;
    s.bend = Math.max(-FEEL.maxBend, Math.min(FEEL.maxBend, s.bend + s.bendSpeed));

    // 5. draw its string: from the tie point (always above the top of the window,
    //    and coming down with the star during the intro) to where it meets the star,
    //    bent sideways at the spot where it was brushed
    const rest = restPoint(s);
    const a = { x: (s.anchor.x / 100) * W, y: FEEL.stringTop + s.rig };
    const b = { x: rest.x + s.pull.x, y: rest.y + s.pull.y + s.rig };
    s.ends = [a, b];
    const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / len, ny = (b.x - a.x) / len;
    // a curve's control point has to go ~2x as far as the bend you see
    const cx = a.x + (b.x - a.x) * s.bendAt + nx * s.bend * 2;
    const cy = a.y + (b.y - a.y) * s.bendAt + ny * s.bend * 2;
    s.line.setAttribute("d", `M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`);
  });

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
