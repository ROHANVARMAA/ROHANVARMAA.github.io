import { rank } from "./search.js";
export function chunks(nodes) {
  const passages = [];
  for (const node of nodes.values()) {
    const lines = node.code.split("\n");
    const stride = Math.max(12, Math.ceil(lines.length / 8));
    for (let i = 0; i < lines.length; i += stride) {
      const text = lines.slice(i, i + stride).join("\n");
      const symbols = node.symbols
        .filter((s) => s.line > i && s.line <= i + stride)
        .map((s) => s.name);
      const notes = text.match(/^\s*(?:#|\/\/).*$/gm) || [];
      // Avoid embedding large UI strings as if they were implementation logic.
      // Preserve the original text for display and citation.
      const logic = text.replace(/"[^"\n]{48,}"|'[^'\n]{48,}'/g, " ");
      passages.push({
        path: node.path,
        line: i + 1,
        end: Math.min(i + stride, lines.length),
        text,
        description: [node.path, symbols.join(" "), notes.join(" "), logic]
          .join(" ")
          .slice(0, 2400),
      });
    }
  }
  return passages;
}
export function retrieve(index, vector) {
  const hits = index.map((p) => ({
    ...p,
    score: p.vector.reduce((sum, x, j) => sum + x * vector[j], 0),
  }));
  hits.sort((a, b) => b.score - a.score);
  return [...new Set(hits.map((h) => h.path))].map((path) =>
    hits.find((h) => h.path === path),
  );
}
export function metrics(rows) {
  const mean = (fn) => rows.reduce((sum, r) => sum + fn(r), 0) / rows.length;
  return {
    top1: mean((r) => Number(r.position === 1)),
    top3: mean((r) => Number(r.position > 0 && r.position <= 3)),
    mrr: mean((r) => (r.position ? 1 / r.position : 0)),
    ms: mean((r) => r.ms),
  };
}
export async function compare(nodes, cases, search) {
  const results = [];
  for (const [question, expected] of cases) {
    const start = performance.now();
    const base = rank(nodes, question);
    const mid = performance.now();
    const hits = await search(question);
    const end = performance.now();
    const record = (list, ms) => ({
      position: list.findIndex((h) => h.path === expected) + 1,
      ms,
      first: list[0]?.path,
    });
    results.push({
      question,
      expected,
      keyword: record(base, mid - start),
      semantic: record(hits, end - mid),
    });
  }
  return results;
}
