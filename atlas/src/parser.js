import { inspectPython } from "./python.js";
import { parse } from "@babel/parser";

// Top-level ES module declarations retain the line where each edge starts.
export function inspect(path, code) {
  if (/\.py$/i.test(path)) return inspectPython(code);
  const imports = [],
    symbols = [];
  try {
    const plugins = path.endsWith(".ts")
      ? ["typescript"]
      : ["typescript", "jsx"];
    const ast = parse(code, { sourceType: "unambiguous", plugins });
    for (const node of ast.program.body) {
      const line = node.loc.start.line;
      if (node.source?.value) imports.push({ name: node.source.value, line });
      const decl = node.declaration || node;
      const name = decl.id?.name || decl.declarations?.[0]?.id?.name;
      if (name) symbols.push({ name, line });
    }
    return { imports, symbols };
  } catch (error) {
    return { imports, symbols, error: error.message };
  }
}
