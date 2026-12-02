// SUMMER interactions

// Click the balloon: it rises, drifts away, and floats back
const balloon = document.querySelector(".balloon");
balloon.addEventListener("click", () => {
  if (balloon.classList.contains("fly")) return;
  balloon.classList.add("fly");
  balloon.addEventListener("animationend", () => balloon.classList.remove("fly"), { once: true });
});

// Drag the boat left and right across the water
const boat = document.querySelector(".boat");
let dragging = false;
let offsetX = 0;

boat.addEventListener("pointerdown", (e) => {
  dragging = true;
  boat.classList.add("dragging");
  boat.setPointerCapture(e.pointerId);
  offsetX = e.clientX - boat.getBoundingClientRect().left;
});

boat.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const stageBox = stage.getBoundingClientRect();
  let x = (e.clientX - offsetX - stageBox.left) / stageBox.width; // 0..1 across the stage
  x = Math.min(Math.max(x, 0), 0.9); // keep it on the stage
  boat.style.left = x * 100 + "%";
});

boat.addEventListener("pointerup", () => {
  dragging = false;
  boat.classList.remove("dragging");
});
