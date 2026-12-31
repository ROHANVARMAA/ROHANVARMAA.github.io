const usable = (p) =>
  /\.(js|jsx|mjs|ts|tsx|py)$/i.test(p) &&
  !/(^|\/)(node_modules|venv|\.venv|site-packages|__pycache__|build|coverage|dist|vendor|\.git)\/|\.min\.js$|\.d\.ts$/.test(
    p,
  );
export async function load(entries) {
  const files = new Map();
  let size = 0;
  const list = entries.filter((e) => usable(e.path));
  if (!list.length)
    throw Error(
      "No Python, JavaScript or TypeScript files found. Choose a folder with .py, .js or .ts source files.",
    );
  if (list.length > 40)
    throw Error(
      "Found " +
        list.length +
        " source files. Choose a local subfolder with 40 or fewer.",
    );
  for (const item of list) {
    size += item.size;
    if (size > 1000000)
      throw Error("Choose a smaller project (1 MB of source maximum).");
    files.set(item.path, await item.read());
  }
  return files;
}
async function request(url) {
  const res = await fetch(url, { credentials: "omit" });
  if (!res.ok)
    throw Error(
      "GitHub returned " + res.status + ". Check access or use a folder.",
    );
  return res;
}
export async function github(input) {
  const repo = input
    .trim()
    .split(/[?#]/)[0]
    .replace(/\.git$/i, "")
    .replace(/^https:\/\/github.com\//, "")
    .replace(/\/$/, "");
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw Error("Enter owner/repository.");
  const root = "https://api.github.com/repos/" + repo;
  const head = await (await request(root + "/commits/HEAD")).json();
  const tree = await (
    await request(root + "/git/trees/" + head.commit.tree.sha + "?recursive=1")
  ).json();
  if (tree.truncated) throw Error("Tree truncated. Choose a smaller folder.");
  return load(
    tree.tree
      .filter((f) => f.type === "blob" && f.mode !== "120000")
      .map((f) => ({
        ...f,
        read: async () =>
          (
            await request(
              "https://raw.githubusercontent.com/" +
                repo +
                "/" +
                head.sha +
                "/" +
                f.path.split("/").map(encodeURIComponent).join("/"),
            )
          ).text(),
      })),
  );
}
