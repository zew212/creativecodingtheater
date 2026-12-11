/* =========================================================
   FALL — the boat slowly sails toward the cursor

   The bobbing and rocking come from CSS (css/fall.css).
   This only moves the boat left and right: every frame it
   moves a small step toward the cursor, so it glides there
   slowly and eases to a stop, like a real boat.
   ========================================================= */

const boat = document.querySelector(".boat");

// Settings to play with
const SAIL = {
  speed: 0.012,  // how quickly it follows (smaller = slower, lazier boat)
  minX: 25,      // how far left it can go  (% of the window width)
  maxX: 78,      // how far right it can go (% of the window width)
  lean: 4,       // how much it leans into the direction it's sailing (degrees)
};

let boatX = 45.3;   // where the boat is now, in % of window width (its Figma spot)
let targetX = boatX; // where it wants to go

window.addEventListener("pointermove", (e) => {
  // turn the cursor position into % of the window, and keep it on the water
  const x = (e.clientX / window.innerWidth) * 100;
  targetX = Math.min(SAIL.maxX, Math.max(SAIL.minX, x));
});

function sail() {
  const step = (targetX - boatX) * SAIL.speed; // a small part of the way there
  boatX += step;
  boat.style.left = boatX + "%";

  // lean a little in the direction it's moving (adds on top of the CSS rocking)
  const leanAmount = Math.max(-SAIL.lean, Math.min(SAIL.lean, step * 25));
  boat.style.transform = `rotate(${leanAmount}deg)`;

  requestAnimationFrame(sail);
}
requestAnimationFrame(sail);


/* =========================================================
   FALL — click the scene to change the sky

   Each click fades to the next sky photo, cycling through the
   list. To add another sky, put the image in assets/fall/ and
   add its path to this list.
   ========================================================= */
const skies = [
  "assets/fall/fall-storm-sky.jpg",
  "assets/fall/fall-sky-2.jpg",
  "assets/fall/fall-sky-3.jpg",
];

// load every sky now, so there's no blank flash the first time it changes
skies.forEach((src) => { new Image().src = src; });

// two sky layers: the one you see, and one ready to fade in on top of it
let skyShown = document.querySelector(".sky");
let skyNext = skyShown.cloneNode();
skyShown.after(skyNext);
skyShown.style.zIndex = -2;   // negative = stays behind the waves and boat
skyNext.style.zIndex = -1;
skyNext.style.opacity = 0;

let skyNumber = 1;   // which sky shows first (0 = first in the list, 1 = second...)
                     // keep this matching the sky image in fall.html
let changing = false;

const FADE_TIME = 900; // ms for one sky to fade into the next

document.querySelector(".fall-scene").addEventListener("click", async () => {
  if (changing) return;          // wait for the current fade to finish
  changing = true;
  try {
    skyNumber = (skyNumber + 1) % skies.length; // next one, back to the first after the last

    // put the next sky on top, and wait until it's ready to show
    skyNext.src = skies[skyNumber];
    skyNext.style.zIndex = -1;
    skyShown.style.zIndex = -2;
    await skyNext.decode().catch(() => {});

    // fade it in from see-through to solid. The code runs this fade itself,
    // so it always finishes, however fast you click.
    skyNext.style.opacity = 1;
    await skyNext.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: FADE_TIME,
      easing: "ease",
    }).finished;

    skyShown.style.opacity = 0; // old sky hides underneath
    [skyShown, skyNext] = [skyNext, skyShown]; // swap roles for the next click
  } finally {
    changing = false; // ready for the next click, no matter what happened
  }
});
