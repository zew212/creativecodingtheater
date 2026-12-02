// FALL interactions

// Click the tree: it shakes and leaves flutter down
const tree = document.querySelector(".tree");
tree.addEventListener("click", () => {
  tree.classList.remove("shake");
  void tree.offsetWidth; // restart the animation if clicked again
  tree.classList.add("shake");

  const box = tree.getBoundingClientRect();
  const stageBox = stage.getBoundingClientRect();
  for (let i = 0; i < 12; i++) {
    const leaf = document.createElement("div");
    leaf.className = "leaf";
    // start somewhere inside the canopy
    const x = box.left - stageBox.left + Math.random() * box.width;
    const y = box.top - stageBox.top + Math.random() * box.height * 0.5;
    leaf.style.left = (x / stageBox.width) * 100 + "%";
    leaf.style.top = (y / stageBox.height) * 100 + "%";
    leaf.style.setProperty("--drift", (Math.random() * 160 - 40) + "px");
    leaf.style.setProperty("--fall", stageHeight() * 0.7 + "px");
    leaf.style.animationDelay = Math.random() * 0.6 + "s";
    leaf.addEventListener("animationend", () => leaf.remove());
    stage.appendChild(leaf);
  }
});

// Click the pumpkin: the candle flickers
const pumpkin = document.querySelector(".pumpkin");
pumpkin.addEventListener("click", () => {
  pumpkin.classList.remove("flicker");
  void pumpkin.offsetWidth;
  pumpkin.classList.add("flicker");
});
