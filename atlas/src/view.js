export const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
export function source(code, line) {
  return code
    .split("\n")
    .map((raw, i) => {
      const text = escape(raw).replace(
        /("[^"]*"|'[^']*')|\b(def|class|elif|except|pass|with|in|True|False|None|import|export|const|let|function|async|await|return|from|for|of|if|new|throw|while)\b/g,
        (s, q) => (q ? "<i>" + s + "</i>" : "<b>" + s + "</b>"),
      );
      return (
        '<div class="' +
        (i + 1 === line ? "focus" : "") +
        '"><em>' +
        (i + 1) +
        "</em>" +
        text +
        "</div>"
      );
    })
    .join("");
}
