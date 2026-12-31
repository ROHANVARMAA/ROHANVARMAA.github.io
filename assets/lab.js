const $ = (s) => document.querySelector(s);
const interests = [
  [
    "AI & Machine Learning",
    "I like testing whether a model actually beats a simple baseline. My first stop is usually the examples it got wrong.",
  ],
  [
    "Data Engineering",
    "I enjoy the detective work behind a broken dataset, especially when two sources use different names for the same thing.",
  ],
  [
    "Data Analysis",
    "I watch a lot of basketball. Looking at scoring and assists together taught me how much a single stat can leave out.",
  ],
  [
    "UI/UX Design",
    "I like trying different ways to control a screen. That’s why you can explore this page with a keyboard, a mouse or a hand gesture.",
  ],
];
let interest = 0;
function choose(i) {
  interest = i;
  $("#role span").textContent = interests[i][0];
  $(".interests p").textContent = interests[i][1];
  Array.from($(".interests div").children).forEach((b, j) =>
    b.setAttribute("aria-pressed", i === j),
  );
}
interests.forEach(([name], i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => choose(i);
  $(".interests div").append(b);
});
choose(0);
$("#role").onclick = () => choose((interest + 1) % interests.length);

const dialog = $("#lab"),
  play = $("#play");
let data, clock;
dialog.onclose = () => {
  clearInterval(clock);
  play.replaceChildren();
};
const demo = {
  atlas() {
    const imports = {
      "app.js": ["search.js", "chart.js"],
      "search.js": ["data.js"],
      "chart.js": ["data.js", "color.js"],
      "data.js": [],
      "color.js": [],
    };
    play.innerHTML =
      '<p>Sample repository · Pick a file to change. Follow the arrows to see which files depend on it.</p><div class="options"></div><output></output>';
    options(
      Object.keys(imports).reverse(),
      (file) => {
        const paths = [[file]],
          seen = new Set([file]);
        for (const path of paths) {
          for (const [name, deps] of Object.entries(imports)) {
            if (!seen.has(name) && deps.includes(path.at(-1))) {
              seen.add(name);
              paths.push([...path, name]);
            }
          }
        }
        $("#play output").textContent =
          paths.length -
          1 +
          " dependent files\n\n" +
          paths
            .slice(1)
            .map((p) => p.join(" → "))
            .join("\n");
      },
      1,
    );
  },
  music() {
    play.innerHTML =
      '<p>Compare held-out results from the Music Intelligence Lab. The full dashboard is linked on the project page.</p><div class="options"></div><output></output>';
    options(["Prediction error", "Genre match"], (choice) => {
      const error = choice === "Prediction error";
      bars(
        error
          ? [
              ["Median baseline", 0.732],
              ["Ridge", 0.584],
            ]
          : [
              ["Nearest neighbors", 24.7],
              ["Random", 12.2],
            ],
        error
          ? "Mean absolute log error · lower is better"
          : "Same genre in top 10 (%) · higher is better",
      );
    });
  },
  cue() {
    const slides = [
      "What question are you trying to answer?",
      "Walk through one example.",
      "What would you try next?",
    ];
    play.innerHTML =
      '<p>Rehearsal timer · Use the sample slides. Time accumulates when you revisit a slide.</p><output></output><div class="options"><button>← Back</button><button>Start</button><button>Next →</button></div><p id="times"></p>';
    const [back, toggle, next] = play.querySelectorAll("button"),
      times = [0, 0, 0];
    let i = 0,
      last = null;
    function draw() {
      const now = performance.now();
      if (last !== null) {
        times[i] += now - last;
        last = now;
      }
      $("#play output").textContent =
        "Slide " + (i + 1) + " / 3\n\n" + slides[i];
      $("#times").textContent = times
        .map((t, j) => "S" + (j + 1) + " · " + (t / 1000).toFixed(1) + "s")
        .join("   /   ");
      back.disabled = i === 0;
      next.disabled = i === 2;
    }
    back.onclick = () => {
      draw();
      i--;
      draw();
    };
    next.onclick = () => {
      draw();
      i++;
      draw();
    };
    toggle.onclick = () => {
      draw();
      last = last === null ? performance.now() : null;
      toggle.textContent = last === null ? "Resume" : "Pause";
    };
    draw();
    clock = setInterval(draw, 150);
  },
  briefing() {
    play.innerHTML =
      '<p>Local extractive demo · Paste timestamped text, one passage per line. This version keeps the first sentence of each passage and does not call Gemini.</p><textarea aria-label="Transcript" rows="5">00:00 We built a music search tool. It uses audio features.\n01:15 We tested on unseen artists. This avoids overlap.\n03:20 The model beat the baseline.</textarea><button class="demo">Make notes ↓</button><output></output>';
    $("#play button").onclick = () =>
      ($("#play output").textContent =
        $("#play textarea")
          .value.trim()
          .split(/\n+/)
          .map((x) => x.trim().split(/(?<=[.!?])\s/)[0])
          .join("\n") || "Enter a transcript first.");
  },
  nba() {
    play.innerHTML =
      '<label>Minimum games <input type="range" min="1" max="82" value="40"></label><div class="options"></div><output></output>';
    const range = $("#play input");
    options(["Points", "Assists", "Rebounds"], (name, i) => {
      range.oninput = () => {
        const rows = data.nba.filter((r) => +r[1] >= +range.value);
        bars(
          rank(rows, i + 2),
          range.value +
            "+ games · " +
            rows.length +
            " players · " +
            name +
            " per game",
        );
      };
      range.oninput();
    });
  },
  books() {
    play.innerHTML =
      '<p>Top 500 Novels · Goodreads data from the notebook</p><div class="options"></div><output></output>';
    options(["Average rating", "Rating count"], (name, i) =>
      bars(rank(data.books, i + 2), name + " · top 5"),
    );
  },
  mood() {
    play.innerHTML =
      '<p>Filter the collection by energy and browse my mood labels.</p><div class="options"></div><output></output>';
    let offset = 0;
    options(
      ["Low", "Medium", "High"],
      (energy) => {
        let rows = data.mood.filter((r) => r[3] === energy);
        function show() {
          $("#play output").textContent =
            rows.length +
            " tracks · " +
            energy +
            " energy\n\n" +
            rows
              .slice(offset, offset + 4)
              .map((r) => r[0] + " — " + r[1] + " / " + r[2])
              .join("\n");
        }
        offset = 0;
        show();
        $("#more").onclick = () => {
          offset = offset + 4 >= rows.length ? 0 : offset + 4;
          show();
        };
      },
      0,
      true,
    );
  },
};
function rank(rows, i) {
  return [...rows]
    .sort((a, b) => b[i] - a[i])
    .slice(0, 5)
    .map((r) => [r[0], Number(r[i])]);
}
function bars(rows, title) {
  const area = $("#play output");
  area.textContent = title + "\n";
  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.textContent = label + " · " + value.toLocaleString("en-US");
    row.style.setProperty("--w", (100 * value) / rows[0][1] + "%");
    area.append(row);
  }
}
function options(names, change, initial = 0, more = false) {
  const area = $("#play .options");
  if (more)
    play.insertAdjacentHTML(
      "beforeend",
      '<button class="demo" id="more">More tracks →</button>',
    );
  names.forEach((name, i) => {
    const b = document.createElement("button");
    b.textContent = name;
    b.onclick = () => {
      for (const item of area.children)
        item.setAttribute("aria-pressed", item === b);
      change(name, i);
    };
    area.append(b);
  });
  area.children[initial].click();
}
document.querySelectorAll(".entry").forEach((entry, i) => {
  const build = entry.querySelector(".build"),
    id = entry.id;
  build.onclick = () => {
    const how = entry.querySelector(".how");
    how.hidden = !how.hidden;
    build.setAttribute("aria-expanded", !how.hidden);
    build.textContent = how.hidden ? "How I built it ＋" : "Hide details −";
  };
  if (id !== "vision")
    entry.querySelector(".demo").onclick = async () => {
      $("#lab h3").textContent = entry.querySelector("h3").textContent;
      dialog.showModal();
      play.textContent = "Loading…";
      if (["nba", "books", "mood"].includes(id) && !data) {
        try {
          data = await (await fetch("assets/records.json")).json();
        } catch {
          play.textContent = "Could not load the data. Close and retry.";
          return;
        }
      }
      if (
        dialog.open &&
        $("#lab h3").textContent === entry.querySelector("h3").textContent
      )
        demo[id]();
    };
  entry.querySelector(".art").onclick = () => entry.querySelector(".launch, .demo").click();
  const canvas = entry.querySelector("canvas"),
    c = canvas.getContext("2d");
  canvas.width = 660;
  canvas.height = 400;
  c.translate(330, 200);
  const color = i % 2 ? "#ff7648" : "#78e4fa";
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 2;
  for (let j = 0; j < 65; j++) {
    c.beginPath();
    const a = j / 65,
      t = a * Math.PI * 2;
    c.globalAlpha = 0.28 + 0.72 * a;
    if (i === 5) {
      // A basketball traced with meridians.
      c.beginPath();
      c.ellipse(0, 0, Math.max(1, 145 * a), 145, -0.49, 0, 7);
      c.globalAlpha = j % 16 === 0 ? 1 : 0.12;
      c.stroke();
      if (j === 64) {
        c.rotate(-0.49);
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-145, 0);
        c.lineTo(145, 0);
        for (const sign of [-1, 1]) {
          c.moveTo(-110, sign * 94);
          c.quadraticCurveTo(0, sign * 22, 110, sign * 94);
        }
        c.stroke();
      }
    } else if (i === 6) {
      c.moveTo(0, 120 - 95 * a);
      c.quadraticCurveTo(-65, 40 - 95 * a, -194, 68 - 200 * a);
      c.moveTo(0, 120 - 95 * a);
      c.quadraticCurveTo(65, 40 - 95 * a, 194, 68 - 200 * a);
      c.stroke();
    } else if (i === 7) {
      c.beginPath();
      c.arc(0, 0, 28 + j * 1.95, 0, 7);
      c.globalAlpha = 0.48 + 0.45 * Math.sin(t * 4);
      c.stroke();
      if (j === 64) {
        c.globalAlpha = 1;
        c.beginPath();
        c.arc(0, 0, 16, 0, 7);
        c.fill();
      }
    } else if (i === 0) {
      const x = 145 * Math.cos(t),
        y = 145 * Math.sin(t);
      c.moveTo(x, y);
      c.lineTo(145 * Math.cos(t * 3), 145 * Math.sin(t * 3));
      c.stroke();
      c.beginPath();
      c.arc(x, y, 3, 0, 7);
      c.fill();
    } else if (i === 1) {
      const h = 18 + Math.sin(t * 8 + i) ** 2 * 140 * Math.sin(t / 2);
      c.fillRect(j * 8 - 260, -h, 4, h * 2);
    } else if (i === 4) {
      c.roundRect(-165 + a * 182, -90 + 52 * Math.sin(t), 154, 180, 10);
      c.stroke();
    } else {
      c.ellipse(
        65 * Math.cos(t),
        25 * Math.sin(t),
        145,
        35 + 60 * a,
        (t * (i + 1)) / 4,
        0,
        7,
      );
      c.stroke();
    }
  }
});
