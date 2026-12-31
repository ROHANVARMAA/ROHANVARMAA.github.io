import { assistant, resetAssistant } from "./assistant.js";
import {
  createIcons,
  GitBranch,
  BookOpen,
  Plus,
  Search,
  Download,
  Workflow,
  Maximize2,
  Copy,
  FileCode,
} from "lucide";
createIcons({
  icons: {
    GitBranch,
    BookOpen,
    Plus,
    Search,
    Download,
    Workflow,
    Maximize2,
    Copy,
    FileCode,
  },
});
let local = false;
import { build, impact } from "./graph.js";
import { rank } from "./search.js";
import { load, github } from "./importer.js";
import { draw } from "./map.js";
import { source, escape } from "./view.js";

const $ = (s) => document.querySelector(s);
const dialog = $("dialog");
let nodes,
  current,
  zoom = 100;
function button(parent, text, action) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = action;
  parent.append(b);
  return b;
}
function list() {
  if (!nodes) return;
  const files = $("#files");
  files.replaceChildren();
  for (const node of rank(nodes, $("#query").value)) {
    const path = node.path;
    const b = button(files, path, () => {
      const term = $("#query").value.toLowerCase().trim();
      const line =
        node.code.split("\n").findIndex((s) => s.toLowerCase().includes(term)) +
        1;
      select(path, term ? line : 0);
    });
    b.dataset.type = /\.py$/i.test(path)
      ? "PY"
      : /tsx?$/.test(path)
        ? "TS"
        : "JS";
    if (current === path) b.className = "active";
  }
  if (!files.children.length) files.textContent = "No matches";
}
function map() {
  if (!nodes) return;
  $("#map").innerHTML = draw(nodes, current, zoom, local);
  $("#map")
    .querySelectorAll("g")
    .forEach((g) => {
      const path = [...nodes.keys()][g.dataset.index];
      g.tabIndex = 0;
      g.setAttribute("role", "button");
      g.setAttribute("aria-label", path);
      g.onclick = () => select(path);
      g.onkeydown = (e) => {
        if (["Enter", " "].includes(e.key)) {
          e.preventDefault();
          select(path);
          $("#map g[data-index='" + g.dataset.index + "']").focus();
        }
      };
    });
}
function select(path, line = 0) {
  current = path;
  const n = nodes.get(path),
    panel = $("#details"),
    chains = impact(nodes, path);
  list();
  map();
  const canvas = $("#map");
  const active = canvas.querySelector(
    'g[data-index="' + [...nodes.keys()].indexOf(path) + '"]',
  );
  if (active) {
    const box = active.getBoundingClientRect(),
      frame = canvas.getBoundingClientRect();
    if (box.left < frame.left || box.right > frame.right)
      canvas.scrollLeft +=
        box.left - frame.left + (box.width - frame.width) / 2;
    if (box.top < frame.top || box.bottom > frame.bottom)
      canvas.scrollTop += box.top - frame.top + (box.height - frame.height) / 2;
  }
  $("#filename").textContent = path;
  $("#lines").textContent = n.code.split("\n").length + " lines";
  $("#code").innerHTML = source(n.code, line);
  const hit = $("#code .focus");
  $("#code").scrollTop = hit ? Math.max(0, hit.offsetTop - 40) : 0;
  $("#code").scrollLeft = 0;
  if (line) $("section").classList.remove("bigmap");
  if (hit) $("#code").scrollTop = Math.max(0, hit.offsetTop - 40);
  panel.scrollTop = 0;
  panel.innerHTML =
    "<label>INSPECTOR</label><h2>" +
    escape(path.split("/").pop()) +
    "</h2><p>" +
    escape(
      n.error ||
        "Imports " +
          n.out.size +
          " local files. " +
          n.incoming.size +
          " files import this module directly.",
    ) +
    "</p><hr><label>IMPORTS · JUMP TO LINE</label>";
  const add = (html) => panel.insertAdjacentHTML("beforeend", html);
  for (const edge of n.imports)
    button(
      panel,
      "L" +
        edge.line +
        "  " +
        edge.name +
        (edge.member ? " → " + edge.member : ""),
      () => select(path, edge.line),
    );
  if (!n.imports.length) add("<p>No static imports</p>");
  add(
    "<hr><label>CHANGE IMPACT · " +
      chains.length +
      "</label><p>Files to retest if this module changes</p>",
  );
  for (const chain of chains)
    button(panel, chain.join(" → "), () =>
      select(chain[0], nodes.get(chain[0]).out.get(chain[1])),
    ).className = "chain";
  if (!chains.length) add("<p>No local importers found.</p>");
  add("<hr><label>SYMBOLS</label>");
  for (const s of n.symbols)
    button(panel, s.name + "  ·  L" + s.line, () =>
      select(path, s.line),
    ).className = "symbol";
}
function openFiles(name, files) {
  resetAssistant();
  $("#lesson")?.remove();
  nodes = build(files);
  $("#project").textContent = name;
  $("#query").value = "";
  const all = [...nodes.values()];
  $("#total").textContent = nodes.size;
  $("#stats").replaceChildren();
  for (const [key, value] of Object.entries({
    "Source files": nodes.size,
    "Local links": all.reduce((v, n) => v + n.out.size, 0),
    "Parse errors": all.filter((n) => n.error).length,
  })) {
    const row = document.createElement("div"),
      b = document.createElement("b");
    b.textContent = value;
    row.append(key, b);
    $("#stats").append(row);
  }
  local = false;
  $("#scope").classList.remove("on");
  $("section").className = "";
  zoom = window.innerWidth < 750 ? 165 : 100;
  $("#scope").setAttribute("aria-pressed", "false");
  select(
    nodes.has("src/graph.js")
      ? "src/graph.js"
      : all.sort((a, b) => b.out.size - a.out.size)[0].path,
  );
  if (dialog.open) dialog.close();
}
async function sample() {
  openFiles(
    "atlas / src",
    new Map(Object.entries(await (await fetch("./sample.json")).json())),
  );
}
$("#query").oninput = list;
document.onkeydown = (e) => {
  if (e.key === "/" && !dialog.open && e.target !== $("#query")) {
    e.preventDefault();
    $("#query").focus();
  }
};
$("#plus").onclick = () => {
  zoom = Math.min(1200, zoom + 20);
  map();
};
$("#minus").onclick = () => {
  zoom = Math.max(40, zoom - 20);
  map();
};
$("#fit").onclick = () => {
  zoom = 100;
  map();
  $("#map").scrollTop = $("#map").scrollLeft = 0;
};
$("#open").onclick = () => {
  $("#content").innerHTML =
    '<h2>Import project</h2><p>Public GitHub repository · Python, JS and TS · up to 40 source files and 1 MB combined</p><input id="repo" placeholder="owner/repository"><button id="fetch">Load repository</button><hr><p>Or choose a folder. Local files stay in this tab.</p><input type="file" webkitdirectory multiple id="folder"><button id="demo">Restore Atlas example</button><p id="message" role="status"></p>';
  dialog.showModal();
  const message = $("#message");
  async function run(name, promise) {
    message.textContent = "Reading source…";
    try {
      const files = await promise;
      if (dialog.open && message.isConnected) openFiles(name, files);
    } catch (e) {
      message.textContent = e.message;
    }
  }
  $("#demo").onclick = sample;
  $("#repo").onkeydown = (e) => {
    if (e.key === "Enter") $("#fetch").click();
  };
  $("#fetch").onclick = () => run($("#repo").value, github($("#repo").value));
  $("#folder").onchange = (e) =>
    run(
      "Local folder",
      load(
        [...e.target.files].map((f) => ({
          path: f.webkitRelativePath.split("/").slice(1).join("/") || f.name,
          size: f.size,
          read: () => f.text(),
        })),
      ),
    );
};
$("#tour").onclick = () => {
  if (!nodes) return;
  const chain = [...nodes.keys()]
    .flatMap((path) => impact(nodes, path))
    .sort((a, b) => b.length - a.length)[0];
  const [first, second] = chain || [current];
  const steps = [
    [
      first,
      0,
      "Meet a file",
      second
        ? "The arrow from " +
          first +
          " to " +
          second +
          " means the first file uses code from the second."
        : "This project has no resolved local imports. Select a file to see its source.",
    ],
    [
      first,
      second ? nodes.get(first).out.get(second) : 0,
      "Read the source",
      second
        ? "The highlighted line is the evidence for that arrow. The number on the left is its line number."
        : "An import can refer to an external package. Atlas draws links only for relative file imports it can resolve.",
    ],
    [
      chain?.at(-1) || first,
      0,
      "Plan a change",
      chain
        ? "If you edit " +
          chain.at(-1) +
          ", check these files in the inspector. Follow the chain " +
          chain.join(" → ") +
          "."
        : "Use Import project and Restore Atlas example to try a project with local links.",
    ],
  ];
  $("#lesson")?.remove();
  const box = document.createElement("div");
  box.id = "lesson";
  box.setAttribute("aria-live", "polite");
  $("#files").before(box);
  function show(i) {
    $("section").className = "";
    $("#query").value = "";
    const [path, line, title, copy] = steps[i];
    select(path, line);
    box.innerHTML =
      "<b>" + (i + 1) + " / 3 · " + title + "</b><p>" + escape(copy) + "</p>";
    button(box, i === 2 ? "Finish" : "Next →", () =>
      i === 2 ? box.remove() : show(i + 1),
    );
    if (i < 2) button(box, "End tour", () => box.remove()).id = "exitLesson";
  }
  show(0);
};
$("#learn").onclick = () => {
  $("#content").innerHTML =
    "<h2>Trace a change</h2><p>Open the Atlas example. Select parser.js on the map, then look at Change impact. Why does main.js appear even though it never imports parser.js directly?</p><details><summary>Reveal answer</summary><p>main.js imports graph.js, which imports parser.js. Reverse breadth-first search follows incoming edges one level at a time. The parent map records a shortest route and prevents cycles.</p></details><h3>Prove it in code</h3><p>Click the main.js impact chain to highlight its import. Select graph.js and click impact under Symbols. Find the line that stops repeated visits.</p><p>Try searching for “frequency” or “tokens”. Search ranks matching words using term frequency and rarity, plus a filename bonus.</p>";
  $("#content").insertAdjacentHTML(
    "beforeend",
    '<p>Symbols are named pieces of code such as functions. Imports bring in code from another file. Direct links hides unrelated files.</p><a href="notices.html" target="_blank" rel="noopener">Licenses and credits ↗</a>',
  );
  dialog.showModal();
};
sample().then(() => {
  const repo = new URLSearchParams(window.location.search).get("repo");
  if (repo) {
    $("#open").click();
    $("#repo").value = repo;
    $("#fetch").click();
  }
});
$("#scope").onclick = () => {
  local = !local;
  $("#scope").classList.toggle("on", local);
  $("#scope").setAttribute("aria-pressed", String(local));
  $("#fit").click();
};
for (const [id, mode] of [
  ["expand", "bigmap"],
  ["wide", "bigcode"],
]) {
  $("#" + id).onclick = () => {
    const section = $("section");
    section.className = section.className === mode ? "" : mode;
    $("#" + id).title = section.className ? "Restore split view" : "Expand";
  };
}
$("#copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(nodes.get(current).code);
    $("#lines").textContent = "Copied";
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("#code"));
    window.getSelection().removeAllRanges();
    window.getSelection().addRange(range);
    $("#lines").textContent = "Press Ctrl/Cmd+C";
  }
};
$("#download").onclick = () => {
  const data = [...nodes.values()].map((n) => ({
    path: n.path,
    imports: [...n.out].map(([path, line]) => ({ path, line })),
    error: n.error,
  }));
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = "atlas-graph.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
const canvas = $("#map");
canvas.onpointerdown = (e) => {
  if (e.target.closest("g") || e.pointerType === "touch") return;
  canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove = (m) => {
    canvas.scrollLeft -= m.movementX;
    canvas.scrollTop -= m.movementY;
  };
};
canvas.onlostpointercapture = () => (canvas.onpointermove = null);
document.addEventListener("keydown", (e) => {
  if (dialog.open) return;
  if (e.key === "Escape") $("section").className = "";
  if (e.target === $("#query") && e.key === "Enter")
    $("#files button")?.click();
});
$("#ask").onclick = () =>
  assistant(
    nodes,
    select,
    $("#project").textContent === "atlas / src",
    current,
  );
