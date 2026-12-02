// WINTER interactions

// Snow is always falling. Click the sky for a flurry.
function makeFlake() {
  const flake = document.createElement("div");
  flake.className = "flake";
  flake.style.left = Math.random() * 100 + "%";
  const size = 0.3 + Math.random() * 0.6;
  flake.style.width = size + "%";
  flake.style.setProperty("--drift", (Math.random() * 80 - 40) + "px");
  flake.style.setProperty("--fall", stageHeight() * 1.05 + "px");
  flake.style.animationDuration = 5 + Math.random() * 5 + "s";
  flake.addEventListener("animationend", () => flake.remove());
  stage.appendChild(flake);
}
setInterval(makeFlake, 250);

document.querySelector(".sky").addEventListener("click", () => {
  for (let i = 0; i < 40; i++) setTimeout(makeFlake, i * 30);
});

// Click the cabin: lights on/off
document.querySelector(".cabin").addEventListener("click", (e) => {
  e.currentTarget.classList.toggle("lights-off");
});

// Click the snowman: hat hops
const snowman = document.querySelector(".snowman");
snowman.addEventListener("click", () => {
  snowman.classList.remove("hop");
  void snowman.offsetWidth;
  snowman.classList.add("hop");
});
