// Mirror camera coordinates, then map the middle of the frame to the viewport.
const cursor = document.querySelector("#cursor");
let x, y, target, since, clicked;
export function resetPointer() {
  target?.classList.remove("aim");
  target = null;
  clicked = false;
  x = y = undefined;
  cursor.hidden = true;
}
export function point(hand, now) {
  if (!hand) {
    resetPointer();
    return "Raise your index finger";
  }
  const clamp = (n) => Math.min(0.995, Math.max(0.005, (n - 0.18) / 0.64));
  const tx = clamp(1 - hand.x) * innerWidth,
    ty = clamp(hand.y) * innerHeight;
  x = x === undefined ? tx : x + 0.34 * (tx - x);
  y = y === undefined ? ty : y + 0.34 * (ty - y);
  const modal = document.querySelector("dialog[open]");
  const root = modal || document.body;
  if (cursor.parentNode !== root) root.append(cursor);
  cursor.hidden = false;
  cursor.style.left = x + "px";
  cursor.style.top = y + "px";
  const hit = document
    .elementFromPoint(x, y)
    ?.closest("button:not(:disabled),a,summary,input[type=range]");
  if (hit !== target) {
    target?.classList.remove("aim");
    target = hit;
    since = now;
    clicked = false;
    target?.classList.add("aim");
  }
  const progress = target ? Math.min(1, (now - since) / 1000) : 0;
  cursor.style.setProperty("--arc", progress * 360 + "deg");
  if (target?.type === "range") {
    const rect = target.getBoundingClientRect();
    target.value =
      +target.min + ((x - rect.left) / rect.width) * (target.max - target.min);
    target.dispatchEvent(new Event("input"));
    return "Slide to adjust";
  }
  if (progress === 1 && !clicked) {
    clicked = true;
    target.click();
  }
  if (!target && (y < 32 || y > innerHeight - 32)) {
    (modal || window).scrollBy({ top: y < 32 ? -14 : 14, behavior: "instant" });
    return "Scrolling";
  }
  return clicked
    ? "Move to another control"
    : target
      ? "Hold to select"
      : "Point to a control";
}
