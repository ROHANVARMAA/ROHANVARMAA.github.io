import { parser } from "@lezer/python";

// Use syntax nodes so comments and strings never become graph edges.
export function inspectPython(code) {
  const imports = [],
    symbols = [];
  const text = (n) => code.slice(n.from, n.to);
  let line = 1,
    offset = 0,
    error;
  parser.parse(code).iterate({
    enter(node) {
      while (offset < node.from) if (code[offset++] === "\n") line++;
      if (node.type.isError) error ??= "Check Python syntax near line " + line;
      if (["FunctionDefinition", "ClassDefinition"].includes(node.name)) {
        const id = node.node.getChild("VariableName");
        if (id) symbols.push({ name: text(id), line });
      }
      if (node.name !== "ImportStatement") return;
      let prefix = "",
        member = "",
        readingPrefix = false,
        alias = false;
      function flush() {
        if (member)
          imports.push({
            name: prefix || member,
            member: prefix ? member : null,
            line,
          });
        member = "";
        alias = false;
      }
      for (let part = node.node.firstChild; part; part = part.nextSibling) {
        switch (part.name) {
          case "from":
            readingPrefix = true;
            break;
          case "import":
            readingPrefix = false;
            break;
          case "as":
            alias = true;
            break;
          case ",":
            flush();
            break;
          case ".":
          case "VariableName":
          case "*":
            if (readingPrefix) prefix += text(part);
            else if (!alias) member += text(part);
        }
      }
      flush();
    },
  });
  return { imports, symbols, error };
}

export function resolvePython(path, { name, member }, files) {
  const depth = name.match(/^\.+/)?.[0].length || 0;
  const folder = path.split("/").slice(0, -1);
  if (depth > folder.length + 1) return;
  const roots = depth
    ? [folder.slice(0, folder.length - depth + 1).join("/")]
    : ["", "src"];
  for (const root of roots) {
    const base = [root, name.slice(depth).replaceAll(".", "/")]
      .filter(Boolean)
      .join("/");
    const candidates =
      member && member !== "*"
        ? [[base, member].filter(Boolean).join("/"), base]
        : [base];
    for (const stem of candidates) {
      for (const suffix of [".py", "/__init__.py"])
        if (files.has(stem + suffix)) return stem + suffix;
    }
  }
}
