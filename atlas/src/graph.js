import { resolvePython } from "./python.js";
import { inspect } from "./parser.js";

function resolve(path, name, files) {
  if (!name.startsWith(".")) return;
  const parts = path.split("/").slice(0, -1);
  for (const part of name.split("/")) {
    if (part === "..") {
      if (!parts.length) return;
      parts.pop();
    } else if (part !== ".") parts.push(part);
  }
  const base = parts.join("/");
  for (const suffix of ["", ".js", ".jsx", ".ts", ".tsx", ".mjs"]) {
    for (const candidate of [base + suffix, base + "/index" + suffix]) {
      if (files.has(candidate)) return candidate;
    }
  }
}

export function build(files) {
  const nodes = new Map();
  for (const [path, code] of files) {
    nodes.set(path, {
      path,
      code,
      ...inspect(path, code),
      out: new Map(),
      incoming: new Map(),
    });
  }
  for (const node of nodes.values()) {
    for (const edge of node.imports) {
      const target = /\.py$/i.test(node.path)
        ? resolvePython(node.path, edge, files)
        : resolve(node.path, edge.name, files);
      if (!target) continue;
      node.out.set(target, edge.line);
      nodes.get(target).incoming.set(node.path, edge.line);
    }
  }
  return nodes;
}

// Reverse breadth-first search gives one shortest chain per affected file.
export function impact(nodes, start) {
  const parent = new Map([[start, null]]),
    queue = [start];
  for (const path of queue) {
    for (const next of nodes.get(path).incoming.keys()) {
      if (parent.has(next)) continue;
      parent.set(next, path);
      queue.push(next);
    }
  }
  return queue.slice(1).map((path) => {
    const chain = [path];
    while (parent.get(path)) chain.push((path = parent.get(path)));
    return chain;
  });
}
