import { escape } from "./view.js";

// Keep positions stable across selections. Entry points, internal modules,
// and leaf dependencies occupy separate lanes.
export function draw(nodes, selected, zoom, local = false) {
  const all = [...nodes.values()],
    focus = nodes.get(selected);
  const groups = [[], [], []];
  all.forEach((n, i) => {
    if (
      local &&
      n !== focus &&
      !focus.out.has(n.path) &&
      !focus.incoming.has(n.path)
    )
      return;
    const lane = local
      ? n === focus
        ? 1
        : focus.out.has(n.path)
          ? 2
          : 0
      : !n.incoming.size && n.out.size
        ? 0
        : n.out.size
          ? 1
          : n.incoming.size > 1
            ? 2
            : n.incoming.size &&
                nodes.get([...n.incoming.keys()][0]).incoming.size
              ? 2
              : 1;
    groups[lane].push(i);
  });
  const h = Math.max(300, ...groups.map((g) => g.length * 88 + 48)),
    positions = new Map();
  groups.forEach((group, col) =>
    group.forEach((i, row) =>
      positions.set(all[i].path, {
        i,
        x: 24 + col * 254,
        y: h / 2 + (row - (group.length - 1) / 2) * 88,
      }),
    ),
  );
  let links = "",
    boxes = "";
  for (const [path, { i, x, y }] of positions) {
    const n = all[i],
      active = n === focus;
    const color = active
      ? "#7cebd1"
      : focus.out.has(path)
        ? "#92b5ff"
        : focus.incoming.has(path)
          ? "#d6a5ff"
          : "#8091a9";
    for (const target of n.out.keys()) {
      if (!positions.has(target) || (local && !active && target !== selected))
        continue;
      const { x: u, y: v } = positions.get(target);
      const tone = active
        ? "#92b5ff"
        : target === selected
          ? "#d6a5ff"
          : "#52627c";
      const a = x + 186,
        b = u,
        mid = (a + b) / 2;
      let d =
        "M" +
        a +
        " " +
        y +
        " C" +
        mid +
        " " +
        y +
        " " +
        mid +
        " " +
        v +
        " " +
        b +
        " " +
        v;
      if (u - x > 254 || u < x)
        d =
          "M" +
          a +
          " " +
          y +
          " Q" +
          (a + 28) +
          " " +
          y +
          " " +
          (a + 28) +
          " " +
          (y + 28) +
          " V" +
          (h - 15) +
          " H" +
          (b - 20) +
          " V" +
          (v + 18) +
          " Q" +
          (b - 20) +
          " " +
          v +
          " " +
          b +
          " " +
          v;
      if (u === x)
        d =
          "M" +
          a +
          " " +
          y +
          " C" +
          (a + 27) +
          " " +
          (y - 40) +
          " " +
          (a + 27) +
          " " +
          (v + 40) +
          " " +
          a +
          " " +
          (v + 6);
      links +=
        '<path d="' +
        d +
        '" fill="none" stroke="' +
        tone +
        '" stroke-width="1.8" marker-end="url(#tip)"/>';
    }
    const title = path.split("/").pop();
    boxes +=
      '<g data-index="' +
      i +
      '" transform="translate(' +
      x +
      " " +
      (y - 30) +
      ')"><title>' +
      escape(path) +
      '</title><rect width="186" height="60" rx="10" fill="' +
      (active ? "#123532" : "#18212e") +
      '" stroke="' +
      (active ? color : "#39485c") +
      '" stroke-width="1.5"/><rect x="12" y="13" width="34" height="34" rx="8" fill="' +
      color +
      '" opacity=".13"/><text x="29" text-anchor="middle" y="35" font-size="14" font-weight="600" fill="' +
      color +
      '">' +
      (/\.py$/i.test(path) ? "PY" : /tsx?$/.test(path) ? "TS" : "JS") +
      '</text><text x="56" y="25" fill="#f4f8ff" font-size="15" font-weight="600">' +
      escape(title.length > 15 ? title.slice(0, 13) + "…" : title) +
      '</text><text x="56" y="44" font-size="12" fill="#a4b3c6">' +
      n.code.split("\n").length +
      ' lines</text><circle cx="186" cy="30" r="3.7" fill="' +
      color +
      '"/><circle cy="30" r="3.7" fill="' +
      color +
      '"/></g>';
  }
  return (
    '<svg style="width:' +
    zoom +
    "%;height:" +
    zoom +
    '%" viewBox="0 0 746 ' +
    h +
    '"><defs><marker id="tip" refX="9" refY="4" markerWidth="10" markerHeight="8" orient="auto"><path d="M1 1L7 4L1 7" fill="none" stroke="context-stroke"/></marker></defs>' +
    links +
    boxes +
    "</svg>"
  );
}
