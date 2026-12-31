"use strict";
document.documentElement.classList.add("js");
const toggle = document.querySelector(".menu-toggle");
const nav = document.querySelector("#nav-links");
toggle.hidden = false;
function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.querySelector("span").textContent = open ? "×" : "＋";
  nav.classList.toggle("open", open);
}
toggle.addEventListener("click", () =>
  setMenu(toggle.getAttribute("aria-expanded") !== "true"),
);
nav
  .querySelectorAll("a")
  .forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});
const sections = [...document.querySelectorAll("main section[id]")];
const links = [...nav.querySelectorAll('a[href^="#"]')];
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver(
    (entries) => {
      const shown = entries.find((entry) => entry.isIntersecting);
      if (shown)
        links.forEach((a) => {
          if (a.hash === "#" + shown.target.id)
            a.setAttribute("aria-current", "location");
          else a.removeAttribute("aria-current");
        });
    },
    { rootMargin: "-22% 0px -65% 0px" },
  );
  sections.forEach((s) => io.observe(s));
}
// Fibonacci sphere with labels drawn from the accessible skills list.
const canvas = document.querySelector("#signal-canvas");
const ctx = canvas.getContext("2d");
const media = matchMedia("(prefers-reduced-motion: reduce)");
const rows = [...document.querySelectorAll(".skill-row")];
let active = -1,
  angle = 0,
  frame,
  visible = false,
  hover = false;
rows.forEach((row, index) => {
  const h = row.querySelector("h4"),
    button = document.createElement("button");
  button.textContent = h.textContent;
  button.setAttribute("aria-pressed", "false");
  h.replaceChildren(button);
  button.onclick = () => {
    active = active === index ? -1 : index;
    rows.forEach((r, i) =>
      r
        .querySelector("button")
        .setAttribute("aria-pressed", String(active === i)),
    );
    draw();
  };
});
const skills = rows.flatMap((row, index) =>
  [...row.querySelectorAll(".tags span")]
    .slice(0, 3)
    .map((el) => ({ text: el.textContent, index })),
);
function draw() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    r = Math.min(w, h) * 0.37;
  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const y = 1 - (2 * (i + 0.5)) / 520,
      a = i * 2.399963 + angle,
      v = Math.sqrt(1 - y * y),
      z = v * Math.sin(a);
    const x = w / 2 + r * v * Math.cos(a),
      top = h / 2 + r * y;
    ctx.fillStyle = "rgba(255,255,255," + (0.32 + z * 0.23) + ")";
    ctx.fillRect(x, top, 1.6, 1.6);
  }
  skills
    .map((s, i) => {
      const a = i * 2.399963 + angle,
        y = 1 - (2 * (i + 0.5)) / skills.length,
        v = Math.sqrt(1 - y * y);
      return {
        ...s,
        x: w / 2 + r * v * Math.cos(a),
        y: h / 2 + r * y,
        z: v * Math.sin(a),
      };
    })
    .sort((a, b) => a.z - b.z)
    .forEach((s) => {
      ctx.font = "bold " + (14 + s.z * 3) + "px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle =
        s.index === active
          ? "#6fe3ff"
          : active !== -1
            ? "#666"
            : "rgba(255,255,255," + (0.72 + s.z * 0.27) + ")";
      ctx.fillText(s.text, s.x, s.y, 90);
    });
}
function sync() {
  cancelAnimationFrame(frame);
  draw();
  if (visible && !hover && !media.matches && !document.hidden) {
    frame = requestAnimationFrame(() => {
      angle += 0.002;
      sync();
    });
  }
}
new ResizeObserver(() => {
  canvas.width = canvas.clientWidth * 2;
  canvas.height = canvas.clientHeight * 2;
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  draw();
}).observe(canvas);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  sync();
}).observe(canvas);
canvas.parentElement.onmouseenter = () => {
  hover = true;
  sync();
};
canvas.parentElement.onmouseleave = () => {
  hover = false;
  sync();
};
media.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
