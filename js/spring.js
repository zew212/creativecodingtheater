// SPRING interactions

// Build each flower: stem + head with 6 petals + center.
// (When you draw your own flowers, you can replace this with <img> layers.)
document.querySelectorAll(".flower").forEach((flower) => {
  flower.innerHTML = '<div class="stem"></div><div class="head"></div>';
  const head = flower.querySelector(".head");
  for (let i = 0; i < 6; i++) {
    const petal = document.createElement("div");
    petal.className = "petal";
    petal.style.setProperty("--r", i * 60 + "deg");
    head.appendChild(petal);
  }
  head.insertAdjacentHTML("beforeend", '<div class="center"></div>');

  // Click: bloom (click again to close back into a bud)
  flower.addEventListener("click", () => flower.classList.toggle("bloom"));
});
