// Split camelCase identifiers so "file" matches "readFile".
const tokens = (s) =>
  s
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .match(/[a-z0-9]+/g) || [];
export function rank(nodes, query) {
  const terms = [...new Set(tokens(query))];
  const docs = [...nodes.values()].map((node) => {
    const counts = new Map();
    for (const word of tokens(node.code))
      counts.set(word, (counts.get(word) || 0) + 1);
    return { node, counts, score: 0 };
  });
  for (const term of terms) {
    const df = docs.filter((d) => d.counts.has(term)).length;
    const weight = 1 + Math.log((1 + docs.length) / (1 + df));
    for (const d of docs) {
      d.score += weight * Math.log1p(d.counts.get(term) || 0);
      if (d.node.path.toLowerCase().includes(term)) d.score += 4;
    }
  }
  // An exact filename wins over repeated mentions in documentation.
  const exact = query.trim().toLowerCase();
  const priority = ({node}) => {
    const path = node.path.toLowerCase();
    return path === exact ? 2 : path.split("/").at(-1) === exact ? 1 : 0;
  };
  return docs
    .sort((a, b) => priority(b) - priority(a) || b.score - a.score)
    .filter((d) => !terms.length || d.score > 0)
    .map((d) => d.node);
}
