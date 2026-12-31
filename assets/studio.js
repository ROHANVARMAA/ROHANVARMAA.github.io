import { point, resetPointer } from "./pointer.js";
import { fingers, makeGate } from "./hands/recognition.mjs";
const $ = (s) => document.querySelector(s);
const all = (s) => Array.from(document.querySelectorAll(s));
const labels = [
  "",
  "Home",
  "Projects",
  "Experience",
  "Contact",
  "Next project",
];
const ids = ["", "home", "work", "experience", "contact"];
const cards = all(".entry");
let selected = -1;
function filter(button) {
  for (const b of all(".filters button"))
    b.setAttribute("aria-pressed", String(b === button));
  for (const item of cards)
    item.hidden =
      button.textContent !== "All" &&
      item.dataset.category !== button.textContent;
  selected = -1;
}
for (const b of all(".filters button")) b.onclick = () => filter(b);
function go(n) {
  if (n === 5) {
    const next = (selected + 1) % cards.length;
    filter($(".filters button"));
    selected = next;
    cards[next].scrollIntoView();
  } else {
    selected = -1;
    if (n === 2) filter($(".filters button"));
    $("#" + ids[n]).scrollIntoView();
  }
}
const palette = $("#palette"),
  search = $("#palette input");
function populate() {
  const area = $("#palette div");
  area.replaceChildren();
  for (const [label, id] of Object.entries({
    Home: "home",
    Projects: "work",
    "Music Intelligence Lab": "music",
    "Hands-free navigation": "vision",
    Intelligenc: "briefing",
    Atlas: "atlas",
    AirCue: "cue",
    "NBA Player Performance": "nba",
    "Book Ratings": "books",
    "Music Mood Dataset": "mood",
    Experience: "experience",
    About: "about",
    Skills: "skills",
    Contact: "contact",
  })) {
    const keywords = {
      vision: "camera fingers computer vision gestures",
      music: "spotify dashboard",
      books: "uiuc coursework",
      nba: "uiuc coursework basketball",
      mood: "uiuc coursework songs",
      briefing: "search prototype",
    };
    if (
      !(label + " " + (keywords[id] || ""))
        .toLowerCase()
        .includes(search.value.toLowerCase().trim())
    )
      continue;
    const b = document.createElement("button");
    b.textContent = label + " ↗";
    b.onclick = () => {
      palette.close();
      filter($(".filters button"));
      $("#" + id).scrollIntoView();
    };
    area.append(b);
  }
  if (!area.children.length) area.textContent = "No matches. Try “Music”.";
}
$("#quick").onclick = () => {
  if ($("dialog[open]")) return;
  search.value = "";
  populate();
  palette.showModal();
  search.focus();
};
search.oninput = populate;
search.onkeydown = (e) => {
  if (e.key === "Enter") $("#palette div button")?.click();
};
all("[data-close]").forEach(
  (b) => (b.onclick = () => b.closest("dialog").close()),
);
$("#copyEmail").onclick = async () => {
  try {
    await navigator.clipboard.writeText("grohavarma@gmail.com");
    $("#copyEmail").textContent = "Copied ✓";
  } catch {
    $("#copyEmail").textContent = "grohavarma@gmail.com";
  }
};
$("#pose").oninput = () => {
  const n = +$("#pose").value;
  $("#previewPose").textContent =
    n + " finger" + (n === 1 ? "" : "s") + " · " + labels[n];
  $(".handIcon").replaceChildren(
    ...Array.from({ length: 5 }, (_, i) => {
      const finger = document.createElement("i");
      finger.classList.toggle("raised", i < n);
      return finger;
    }),
  );
};
$("#pose").oninput();

// Type and drag controls share a single rotation angle. Draw on demand.
const canvas = $("#helix"),
  ctx = canvas.getContext("2d"),
  slider = $("#rotate");
let orbit = false,
  drag = null;
function paint() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight,
    scale = Math.min(w, h) / 500;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.scale(scale, scale);
  ctx.rotate(0.53);
  const angle = (+slider.value * Math.PI) / 180;
  const points = [];
  for (let i = 0; i < 200; i++) {
    const u = i / 199,
      t = u * Math.PI * 2;
    const a = orbit ? t : t * 1.36 + angle;
    const x = orbit ? 107 * Math.cos(t) : 0,
      y = orbit ? 107 * Math.sin(t) : (u - 0.5) * 455;
    const radius = orbit ? 112 : 128 * (0.87 + 0.13 * Math.sin(t * 2));
    const b = orbit ? t * 1.5 + angle : a;
    const cos = Math.cos(b),
      sin = Math.sin(b);
    for (let j = 0; j < 74; j++) {
      const v = (j / 74) * Math.PI * 2;
      const z = Math.sin(v) * radius;
      const dx = radius * Math.cos(v);
      const dy = 42 * Math.sin(v);
      points.push([
        x + (orbit ? dx * cos - dy * sin : dx * cos - z * sin * 0.35),
        y + (orbit ? dx * sin + dy * cos : dy * 0.54),
        orbit ? z : dx * sin + z * cos * 0.35,
      ]);
    }
  }
  points.sort((a, b) => a[2] - b[2]);
  for (const [x, y, z] of points) {
    const depth = Math.min(1, Math.max(0, (z + 128) / 256));
    ctx.fillStyle =
      x > 0
        ? depth > 0.76
          ? "#fff1dc"
          : depth > 0.43
            ? "#ff754b"
            : "#e85222"
        : depth > 0.76
          ? "#d6fbff"
          : depth > 0.43
            ? "#6fe3ff"
            : "#12779a";
    ctx.globalAlpha = 0.13 + depth * 0.83;
    ctx.beginPath();
    ctx.arc(x, y, 0.45 + depth * 0.88, 0, 2 * Math.PI);
    ctx.fill();
  }
  ctx.restore();
}
new ResizeObserver(() => {
  const ratio = Math.min(devicePixelRatio, 2);
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  paint();
}).observe(canvas);
canvas.onpointerdown = (e) => {
  drag = { x: e.clientX, angle: +slider.value };
  canvas.setPointerCapture(e.pointerId);
};
let frame;
canvas.onpointermove = (e) => {
  if (!drag) return;
  slider.value = (drag.angle + (e.clientX - drag.x) * 1.4 + 3600) % 360;
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(paint);
};
canvas.onlostpointercapture = () => (drag = null);
slider.oninput = paint;
$("#shape").onclick = () => {
  orbit = !orbit;
  $("#shape").textContent = orbit ? "02 / Orbit ⇄" : "01 / Helix ⇄";
  paint();
};

const panel = $("#tracker"),
  video = $("#tracker video"),
  status = $("#tracker b"),
  cam = $("#camera");
let session = 0,
  stream,
  raf,
  model;
const overlay = $("#preview canvas"),
  counter = $("#preview output");
function showHand(points, up) {
  const ctx = overlay.getContext("2d");
  if (
    video.videoWidth &&
    (overlay.width !== video.videoWidth || overlay.height !== video.videoHeight)
  ) {
    overlay.width = video.videoWidth;
    overlay.height = video.videoHeight;
  }
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  if (!points) return;
  const x = (i) => points[i].x * overlay.width,
    y = (i) => points[i].y * overlay.height;
  for (const [i, tip] of [4, 8, 12, 16, 20].entries()) {
    ctx.strokeStyle = up[i] ? "#71e9ff" : "#ffffff88";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x(tip - 3), y(tip - 3));
    for (let j = tip - 2; j <= tip; j++) ctx.lineTo(x(j), y(j));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x(tip), y(tip), up[i] ? 10 : 6, 0, Math.PI * 2);
    ctx.fillStyle = up[i] ? "#71e9ff" : "#2c3543";
    ctx.fill();
    ctx.stroke();
  }
}
let pointer = false;
const guide = $("#tracker p").innerHTML;
for (const id of ["countMode", "pointerMode"]) {
  $("#" + id).onclick = () => {
    pointer = id === "pointerMode";
    $("#counts").hidden = pointer;
    $("#pointGuide").hidden = !pointer;
    $("#countMode").setAttribute("aria-pressed", !pointer);
    $("#pointerMode").setAttribute("aria-pressed", pointer);
  };
}
function stop(error) {
  resetPointer();
  showHand(null);
  counter.textContent = "";
  session++;
  cancelAnimationFrame(raf);
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  video.srcObject = null;
  model?.close();
  model = null;
  panel.hidden = !error;
  video.hidden = !!error;
  $("#tracker progress").value = 0;
  $("#tracker p").hidden = !!error;
  $("#stopCam").textContent = error ? "Close ×" : "Stop ×";
  status.textContent = error || "";
  cam.querySelector("span").textContent = "Hands free";
}
$("#heroCam").onclick =
  $("#camera").onclick =
  $("#tryHands").onclick =
    () => {
      if (!panel.hidden) {
        stop();
        return;
      }
      $("#consent").showModal();
    };
$("#stopCam").onclick = () => stop();
$("#startCam").onclick = async () => {
  $("#consent").close();
  $("#tracker p").innerHTML = pointer
    ? "Point and hold to select · Fist to pause"
    : guide;
  const version = ++session;
  const gate = makeGate();
  cam.querySelector("span").textContent = "Stop camera";
  panel.hidden = video.hidden = $("#tracker p").hidden = false;
  $("#stopCam").textContent = "Stop ×";
  status.textContent = "Allow camera access…";
  let last = -1,
    previous = 0;
  try {
    const s = await navigator.mediaDevices.getUserMedia({
      video: { width: 640, height: 480, facingMode: "user" },
      audio: false,
    });
    if (version !== session) {
      s.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = s;
    stream.getVideoTracks()[0].onended = () => {
      if (version === session) stop();
    };
    video.srcObject = s;
    await video.play();
    if (version !== session) return;
    status.textContent = "Loading hand tracker…";
    const { FilesetResolver, HandLandmarker } = await import(
      "./hands/vision_bundle.mjs"
    );
    const files = await FilesetResolver.forVisionTasks("./assets/hands/wasm");
    if (version !== session) return;
    const detector = await HandLandmarker.createFromOptions(files, {
      baseOptions: { modelAssetPath: "./assets/hands/hand.task" },
      numHands: 1,
      runningMode: "VIDEO",
    });
    if (version !== session) {
      detector.close();
      return;
    }
    model = detector;
    function tick(now) {
      if (version !== session) return;
      try {
        if (
          video.readyState >= 2 &&
          video.currentTime !== last &&
          now - previous > 50
        ) {
          previous = now;
          last = video.currentTime;
          const result = model.detectForVideo(video, now);
          const p = result.worldLandmarks[0];
          const up = p ? fingers(p) : [];
          showHand(p ? result.landmarks[0] : null, up);
          if (pointer) {
            status.textContent = point(
              up[1] ? result.landmarks[0][8] : null,
              now,
            );
          } else {
            const n = up.filter(Boolean).length;
            const state = gate(n, now);
            counter.textContent = p ? String(state.count || n) : "–";
            status.textContent = state.locked
              ? "Lower your hand"
              : !p
                ? "Show one hand"
                : !n
                  ? "Ready · Raise your fingers"
                  : state.count !== n
                    ? "Hold steady…"
                    : "Hold · " + labels[state.count];
            $("#tracker progress").value = state.progress;
            if (state.fire && !$("dialog[open]")) go(state.count);
          }
        }
        raf = requestAnimationFrame(tick);
      } catch {
        stop("Tracking paused. Close and restart the camera.");
      }
    }
    raf = requestAnimationFrame(tick);
  } catch {
    if (version === session)
      stop(
        stream
          ? "The hand model failed to load. Check your connection and retry."
          : "Camera unavailable. Check browser permissions or use the menu.",
      );
  }
};
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    $("#quick").click();
  }
  if (e.key === "Escape") stop();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
window.addEventListener("pagehide", () => stop());
