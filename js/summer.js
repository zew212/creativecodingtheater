/* =========================================================
   BUTTERFLIES — they flap their wings and slowly follow the cursor

   Needs, in your HTML:
     <div class="butterfly-layer"></div>   (the area they fly around in)
     <script src="js/butterflies.js"></script>   (at the end of <body>)
   ========================================================= */

// 1. Your drawings: one [open, closed] pair per butterfly.
//    Export both versions at the SAME size, with the body in the same spot,
//    so the butterfly doesn't jump when the image swaps.
const butterflyImages = [
  ["assets/summer/butterfly1-open.png", "assets/summer/butterfly1-closed.png"],
  ["assets/summer/butterfly2-open.png", "assets/summer/butterfly2-closed.png"],
  ["assets/summer/butterfly3-open.png", "assets/summer/butterfly3-closed.png"],
  ["assets/summer/butterfly4-open.png", "assets/summer/butterfly4-closed.png"],
  ["assets/summer/butterfly5-open.png", "assets/summer/butterfly5-closed.png"],
  ["assets/summer/butterfly6-open.png", "assets/summer/butterfly6-closed.png"],
];

// 2. Settings to play with.
//    Each butterfly picks its OWN value somewhere between [min, max] when the
//    page loads, so they all move a little differently.
const SETTINGS = {
  pull:       [0.00015, 0.0006], // how strongly it's drawn to the cursor (smaller = lazier)
  maxSpeed:   [0.8, 2.2],        // top speed in px per frame (smaller = slower)
  drag:       [0.95, 0.985],     // how floaty it is (closer to 1 = glides longer)
  circleSize: [70, 260],         // how far from the cursor it likes to hover, in px
  circleSpeed:[0.15, 0.6],       // how fast it circles around the cursor
  wander:     [20, 90],          // how far it drifts off course on its own, in px
  flap:       [140, 300],        // wing flap speed in ms (smaller = faster flapping)
  notice:     [140, 260],        // how close the cursor must get before it starts following, in px
  giveUp:     1.8,               // it stops following once the cursor is this many times
                                 //   farther than its notice distance, then flies home
  personalSpace: 180,            // butterflies closer than this (px) gently push apart

  // How a butterfly changes once it notices you and starts following
  // (makes the following easy to see). 1 = no change.
  follow: {
    pull: 4,       // pulled this many times harder toward the cursor
    speed: 2.2,    // can fly this many times faster
    circle: 0.5,   // circles this much closer (0.5 = half as far away)
    flap: 0.55,    // flaps faster (0.55 = wingbeats take 55% as long)
    grow: 1.12,    // gets a little bigger (1.12 = 12% bigger)
    hop: 30,       // how high (px) it hops when it first notices you
  },
};

// pick a random number between min and max
const pick = ([min, max]) => min + Math.random() * (max - min);

const layer = document.querySelector(".butterfly-layer");
const butterflies = [];

// The "cursor" starts far away, so nobody follows until the mouse actually moves
let mouse = { x: -9999, y: -9999 };

// Pick a random starting spot (a little in from the edges), trying again
// if it lands too close to a butterfly that's already been placed
function randomStart() {
  const w = layer.clientWidth || window.innerWidth;
  const h = layer.clientHeight || window.innerHeight;
  const minGap = Math.min(w, h) * 0.2; // how far apart they start
  let spot;
  for (let tries = 0; tries < 40; tries++) {
    spot = { x: (0.12 + Math.random() * 0.76) * w, y: (0.12 + Math.random() * 0.76) * h };
    if (butterflies.every((b) => Math.hypot(b.x - spot.x, b.y - spot.y) > minGap)) break;
  }
  return spot;
}

// 3. Make one <div> per butterfly, with the open and closed images stacked inside
butterflyImages.forEach(([openSrc, closedSrc], i) => {
  const el = document.createElement("div");
  el.className = "butterfly";
  el.innerHTML = `
    <img class="wing-open" src="${openSrc}" alt="">
    <img class="wing-closed" src="${closedSrc}" alt="">
  `;
  layer.appendChild(el);

  const start = randomStart();
  butterflies.push({
    el,
    // random starting spot anywhere in the window, not too close to the others.
    // That spot is also its HOME: where it hovers when it isn't following you.
    x: start.x,
    y: start.y,
    home: { x: start.x, y: start.y },
    following: false,
    notice: pick(SETTINGS.notice),
    vx: 0,
    vy: 0,
    // this butterfly's own personality
    pull: pick(SETTINGS.pull),
    maxSpeed: pick(SETTINGS.maxSpeed),
    drag: pick(SETTINGS.drag),
    circleSize: pick(SETTINGS.circleSize),
    circleSpeed: pick(SETTINGS.circleSpeed) * (Math.random() < 0.5 ? -1 : 1), // some go the other way
    wander: pick(SETTINGS.wander),
    wanderSpeed: pick([0.1, 0.35]),
    bob: pick([0.06, 0.18]),
    bobSpeed: pick([3, 6]),
    phase: Math.random() * Math.PI * 2,
    flapSpeed: pick(SETTINGS.flap),
  });
});

// 4. Track the cursor (and taps on phones), relative to the butterfly layer
window.addEventListener("pointermove", (e) => {
  const box = layer.getBoundingClientRect();
  mouse.x = e.clientX - box.left;
  mouse.y = e.clientY - box.top;
});

// 5. Every frame: move each butterfly a little and flap its wings
function animate(time) {
  const t = time / 1000; // seconds

  butterflies.forEach((b) => {
    // Is the cursor close enough to notice? Far enough away to give up?
    const cursorDist = Math.hypot(mouse.x - b.x, mouse.y - b.y);
    if (!b.following && cursorDist < b.notice) {
      b.following = true;
      b.hopStart = time;  // a little hop: "oh! hello"
    }
    if (b.following && cursorDist > b.notice * SETTINGS.giveUp) b.following = false;

    // "excitement" eases from 0 (lazy, at home) to 1 (following), so changes look smooth
    b.excited = (b.excited || 0) + ((b.following ? 1 : 0) - (b.excited || 0)) * 0.05;
    const boost = (amount) => 1 + (amount - 1) * b.excited; // 1 at home -> amount when following

    // a slow wander of its own, so it never flies in a perfectly neat path
    const wanderX = Math.sin(t * b.wanderSpeed + b.phase * 2) * b.wander;
    const wanderY = Math.cos(t * b.wanderSpeed * 1.3 + b.phase) * b.wander * 0.7;

    let targetX, targetY;
    if (b.following) {
      // following: circle around the cursor (its own size and speed of circle)
      const angle = t * b.circleSpeed + b.phase;
      const circle = b.circleSize * SETTINGS.follow.circle; // closer when following
      targetX = mouse.x + Math.cos(angle) * circle + wanderX * 0.6;
      targetY = mouse.y + Math.sin(angle) * circle * 0.6 + wanderY * 0.6;
    } else {
      // not following: drift lazily around its home spot
      targetX = b.home.x + wanderX;
      targetY = b.home.y + wanderY;
    }

    // Steer gently toward the target...
    const pull = b.pull * boost(SETTINGS.follow.pull); // keener when following
    b.vx += (targetX - b.x) * pull;
    b.vy += (targetY - b.y) * pull;

    // ...gently move away from any butterfly that's too close (no stacking)...
    butterflies.forEach((other) => {
      if (other === b) return;
      const dx = b.x - other.x;
      const dy = b.y - other.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < SETTINGS.personalSpace) {
        const push = (1 - d / SETTINGS.personalSpace) * 0.15;
        b.vx += (dx / d) * push;
        b.vy += (dy / d) * push;
      }
    });

    // ...add a little up-and-down bob, like real butterflies...
    b.vy += Math.sin(t * b.bobSpeed + b.phase) * b.bob;

    // ...slow down a bit so it feels floaty, not zippy...
    b.vx *= b.drag;
    b.vy *= b.drag;

    // ...and never go faster than this butterfly's top speed
    const topSpeed = b.maxSpeed * boost(SETTINGS.follow.speed); // faster when following
    const speed = Math.hypot(b.vx, b.vy);
    if (speed > topSpeed) {
      b.vx *= topSpeed / speed;
      b.vy *= topSpeed / speed;
    }

    b.x += b.vx;
    b.y += b.vy;

    // Face the way it's flying (flip the image when going left) and tilt slightly
    const facing = b.vx < 0 ? -1 : 1;
    const tilt = Math.max(-20, Math.min(20, b.vx * 6));
    const size = boost(SETTINGS.follow.grow); // a little bigger when following

    // the hop: a quick up-and-back-down bounce over 450ms
    let hopUp = 0;
    if (b.hopStart !== undefined) {
      const h = (time - b.hopStart) / 450;
      if (h < 1) hopUp = Math.sin(Math.PI * h) * SETTINGS.follow.hop;
    }

    b.el.style.transform =
      `translate(${b.x}px, ${b.y - hopUp}px) translate(-50%, -50%) scale(${size}) scaleX(${facing}) rotate(${tilt}deg)`;

    // Flap: switch between open and closed. Faster flapping when following.
    // (counts its own wingbeats so the speed can change smoothly)
    const flapTime = b.flapSpeed * boost(SETTINGS.follow.flap);
    b.flapClock = (b.flapClock || 0) + (time - (b.lastTime || time)) / flapTime;
    b.lastTime = time;
    b.el.classList.toggle("closed", Math.floor(b.flapClock) % 2 === 1);
  });

  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);