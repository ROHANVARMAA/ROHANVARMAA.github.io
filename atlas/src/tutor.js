import { impact } from "./graph.js";

// Verified answers for common concepts, with an example for short follow-ups.
const terms = [
  [
    /\b(dependenc(?:y|ies)|imports?|arrows?)\b/,
    "A dependency is code another file needs. An arrow A → B means A imports B. Start at A to see where B is used.",
    "If checkout.js imports a price calculator from tax.js, checkout.js depends on tax.js. A tax change may affect checkout.",
  ],
  [
    /\b(functions?|methods?)\b/,
    "A function is a named set of instructions you can reuse. Inputs go in through parameters. A return statement can send a result back.",
    "Calling double(4) runs the same instructions as double(7), but with a different input. If double returns its input times two, the results are 8 and 14.",
  ],
  [
    /\b(class|classes)\b/,
    "A class describes how to create objects that hold related data and behavior.",
    "A Playlist class could store tracks and provide an addTrack method. Two playlists can have different songs.",
  ],
  [
    /\b(api|apis)\b/,
    "An API is a set of rules one program uses to request something from another.",
    "Atlas asks GitHub for a repository’s list of files. GitHub returns structured data that Atlas can read.",
  ],
  [
    /\b(ast|syntax tree|parser|parsing)\b/,
    "A parser reads code and identifies its parts. A syntax tree organizes those parts so tools can find functions and imports without running the project.",
    "The words import math inside a comment look like an import to a text search. A parser recognizes the comment and skips it.",
  ],
  [
    /\b(bfs|breadth.first search)\b/,
    "Breadth-first search visits the nearest files first, then their neighbors. Remembering visited files prevents endless loops.",
    "If A imports B and B imports C, changing C leads Atlas to B first, then A. That is how it finds an impact chain.",
  ],
  [
    /\b(embedding[s]?|vector[s]?|semantic search|minilm)\b/,
    "Semantic search represents a question and code passages as lists of numbers called embeddings. Atlas compares their directions to find similar meanings.",
    "A search for “read a dataset” can find load_csv even when the exact words differ. Always check the cited lines.",
  ],
  [
    /\b(mrr|reciprocal rank)\b/,
    "MRR measures how early the expected file appears. A first-place match scores 1, second scores ½ and missing scores 0. Average these scores across questions.",
    "If two answers rank first and second, MRR is (1 + 0.5) / 2 = 0.75.",
  ],
  [
    /\b(variables?|constants?)\b/,
    "A variable gives a value a name so other code can refer to it.",
    "In total = price * quantity, total stores the multiplication result.",
  ],
  [
    /\b(loop|loops)\b/,
    "A loop repeats instructions for each item or until a condition changes.",
    "To count songs, start at zero and add one for each track in the playlist.",
  ],
  [
    /\b(graphs?|nodes?|edges?)\b/,
    "A graph is a set of items and connections. Atlas represents files as nodes and imports as arrows, also called edges.",
    "If A and B both use C, you see three nodes and two arrows pointing toward C.",
  ],
  [
    /\b(machine learning|ml)\b/,
    "Machine learning uses examples to learn patterns and make predictions on new data.",
    "A model could learn from songs with known genres, then predict the genre of a new song.",
  ],
  [
    /\b(overfitting)\b/,
    "Overfitting means a model learns details peculiar to its training examples and does poorly on new examples.",
    "If a model memorizes artists, it may predict familiar artists well but fail on artists it has never seen.",
  ],
  [
    /\b(algorithm[s]?)\b/,
    "An algorithm is a sequence of steps for solving a problem.",
    "To find the longest song, remember the longest one seen so far and update it whenever a longer one appears.",
  ],
];
const examples = {
  "src/graph.js":
    "Builds the file map and traces which files might be affected by a change.",
  "src/parser.js":
    "Reads JavaScript and TypeScript and sends Python files to the Python parser.",
  "src/python.js":
    "Finds Python imports, classes and functions, then matches imports to local files.",
  "src/main.js":
    "Connects clicks and keyboard shortcuts to the file list, graph and code viewer.",
  "src/importer.js":
    "Reads local files or downloads source files from a public GitHub repository.",
  "src/map.js": "Draws the boxes and arrows on the dependency map.",
  "src/search.js":
    "Ranks files by matching keywords and giving extra weight to uncommon words.",
  "src/encoder.js":
    "Turns text into numerical vectors so the search can compare meanings.",
  "src/retrieval.js":
    "Splits files into passages, ranks matches and measures retrieval quality.",
  "src/worker.js":
    "Runs the search model in the background so the interface stays responsive.",
  "src/assistant.js":
    "Connects questions to answers, citations and the benchmark display.",
  "src/view.js":
    "Escapes code for safe display and adds line numbers and syntax colors.",
  "src/tutor.js":
    "Uses the parsed project and common programming concepts to answer questions.",
};
function cite(n, line = 1, length = 6) {
  const lines = n.code.split("\n"),
    end = Math.min(lines.length, line + length - 1);
  return {
    path: n.path,
    line,
    end,
    text: lines.slice(line - 1, end).join("\n"),
  };
}
function summary(n, sample) {
  if (sample && examples[n.path]) return examples[n.path];
  const title = n.code.match(
    /(?:st\.(?:title|header)|page_title\s*=)\s*\(?\s*["']([^"'\n]{3,100})["']/,
  )?.[1];
  const names = n.symbols
    .map((s) => s.name)
    .filter((name) => !name.startsWith("_"))
    .slice(0, 5);
  const doc = n.code.match(/^\s*(?:"""|''')([^\n]{4,180})/)?.[1];
  return (
    [
      title ? "The interface is titled “" + title + "”." : "",
      doc || "",
      names.length ? "Look for " + names.join(", ") + "." : "",
      n.out.size
        ? "It uses " + [...n.out.keys()].slice(0, 4).join(", ") + "."
        : "",
    ]
      .filter(Boolean)
      .join(" ") ||
    "I can show the source, but its purpose is unclear from the available declarations."
  );
}
export function direct(nodes, question, selected, last, sample) {
  const q = question.toLowerCase().trim(),
    all = [...nodes.values()];
  const prior = last?.path || selected;
  const file = q.match(/[\w./-]+\.(?:tsx?|jsx?|mjs|py)\b/)?.[0];
  const found = all.filter(
    (n) =>
      n.path.toLowerCase() === file ||
      n.path.toLowerCase().endsWith("/" + file),
  );
  if (file && found.length !== 1)
    return {
      answer: found.length
        ? "Several files have that name. Include the folder in your question."
        : "I couldn’t find " +
          file +
          " in this project. Check the file list or import the folder containing it.",
      hits: [],
    };
  const n =
    found[0] ||
    nodes.get(/\b(this|selected|current) file/.test(q) ? selected : prior) ||
    all[0];
  const reply = (answer, hits = [cite(n)]) => ({ answer, hits, path: n.path });
  if (/^(hi|hello|hey|help|how do i use atlas)[ !?.]*$/.test(q))
    return reply(
      "I can explain a file, trace imports or define a programming term. Try “What does this project do?” or “What is an API?”",
      [],
    );
  if (/^(what is atlas|what does atlas do)\??$/.test(q))
    return reply(
      "Atlas helps you read a project. Select a file to see the code it uses, then follow an arrow to check how they connect.",
      [],
    );
  if (
    !file &&
    (/^(?:what (?:is|does)|explain|summari[sz]e|how does|tell me about) (?:this |the |my )?(?:project|repo(?:sitory)?|codebase|app|application)(?: do| work| about| in simple words)?[?. ]*$/.test(
      q,
    ) ||
      /where (should|do|can) i (start|begin)|project overview|what languages? (is|are)/.test(
        q,
      ))
  ) {
    const entry =
      all.find((x) =>
        /(^|\/)(app|main|index)\.(js|ts|py|jsx|tsx)$/.test(x.path),
      ) || all.slice().sort((a, b) => b.out.size - a.out.size)[0];
    const languages = [
      ...new Set(
        all.map((x) =>
          x.path.endsWith(".py")
            ? "Python"
            : /tsx?$/.test(x.path)
              ? "TypeScript"
              : "JavaScript",
        ),
      ),
    ];
    const text = sample
      ? "Atlas turns source files into a map so you can see how a project works and which files to retest after a change."
      : summary(entry, false);
    return {
      answer:
        text +
        " I found " +
        nodes.size +
        " source file(s) in " +
        languages.join(" and ") +
        ". Start with " +
        entry.path +
        " and follow its imports.",
      path: entry.path,
      hits: [
        cite(entry),
        ...[...entry.out.keys()].slice(0, 2).map((p) => cite(nodes.get(p))),
      ],
    };
  }
  if (
    last?.example &&
    /example|simpler|simplify|again|mean|understand|why/.test(q) &&
    !file &&
    !terms.some((t) => t[0].test(q))
  )
    return { ...last, answer: last.example };
  if (
    !file &&
    /^(what (is|are)|define|explain|tell me about|how does|meaning of)/.test(
      q,
    ) &&
    !q.includes("function ") &&
    !/(this|that|it|my|here|these|the code)\b/.test(q)
  ) {
    const term = terms.find((t) => t[0].test(q));
    if (term) return { answer: term[1], example: term[2], hits: [] };
  }
  if (
    /^(what does (this|the selected|this selected) file do|explain this file)[.?! ]*$/.test(
      q,
    )
  )
    return reply(n.path + " — " + summary(n, sample));
  if (/how (do|can|should) i (run|start|install)|how to run/.test(q)) {
    const app = all.find(
      (x) =>
        x.imports.some((i) => i.name === "streamlit") &&
        /(^|\/)app\.py$/.test(x.path),
    );
    if (app)
      return {
        path: app.path,
        answer:
          "This looks like a Streamlit app. After reviewing the code and installing its project dependencies in a virtual environment, run python -m streamlit run " +
          app.path +
          " from the project root. I cannot verify required data files here.",
        hits: [
          cite(app, app.imports.find((i) => i.name === "streamlit").line, 1),
        ],
      };
    return reply(
      sample
        ? "With Node.js 24 and Python 3 installed, run npm ci, then npm run build, then python -m http.server 8000 --directory dist --bind 127.0.0.1. Open http://localhost:8000."
        : "I can’t verify a startup command from these source files. Check the repository README for setup steps and required environment variables.",
      [],
    );
  }
  if (
    /\b(modulenotfounderror|nameerror|typeerror|syntaxerror|keyerror|referenceerror)\b/.test(
      q,
    )
  ) {
    const kind = q.match(
      /\b(modulenotfounderror|nameerror|typeerror|syntaxerror|keyerror|referenceerror)\b/,
    )[1];
    const fixes = {
      modulenotfounderror:
        "Python cannot locate a module. Check its spelling, the active virtual environment and whether the dependency is installed there.",
      nameerror:
        "A name was used before it was defined. Check spelling and where it was created.",
      referenceerror:
        "The identifier is unavailable in this scope. Check its spelling, declaration and import.",
      syntaxerror:
        "The interpreter could not read the code. Check the marked line and the line above for missing quotes or brackets.",
      typeerror:
        "An operation received an unexpected kind of value. Check the types of the arguments at the failing call.",
      keyerror:
        "A requested key is missing. Inspect the available keys and check capitalization.",
    };
    return reply(
      fixes[kind] +
        " Use the last file and line in the traceback to locate the failing statement.",
      [],
    );
  }
  const sym = q.match(
    /(?:explain|what (?:is|does)|where is|how does) (?:the )?(?:function |method )?([a-z_$][\w$]*)/,
  );
  if (
    sym &&
    ![
      "this",
      "that",
      "it",
      "a",
      "an",
      "my",
      "the",
      "this",
      "impactful",
    ].includes(sym[1]) &&
    !q.includes("line ") &&
    !q.includes(" import")
  ) {
    const defs = (file ? [n] : all).flatMap((node) =>
      node.symbols
        .filter((s) => s.name.toLowerCase() === sym[1])
        .map((s) => ({ node, s })),
    );
    if (defs.length === 1) {
      const { node, s } = defs[0],
        hit = cite(node, s.line, 12);
      const signature = hit.text.split("\n")[0];
      const args = signature.match(/(?:def |function )\w+\(([^)]*)\)/)?.[1];
      const ret = hit.text.match(/^\s*return\s+(.{1,95})$/m)?.[1];
      const doc = hit.text.match(/\n\s*"""([^"\n]+)/)?.[1];
      const hint = sample
        ? {
            impact:
              "It walks backwards through imports to find which files may need retesting. It remembers each visit so a loop cannot trap it.",
            rank: "It scores files using word frequency, how rare each word is and whether it appears in the filename.",
            build:
              "It reads each file and records both what it imports and who imports it.",
            tokenize:
              "It splits identifiers into smaller words and converts them into numbers for the model.",
            retrieve:
              "It compares the question vector with each passage vector and keeps the best passage per file.",
          }[s.name]
        : null;
      return {
        path: node.path,
        hits: [hit],
        answer:
          s.name +
          " is defined in " +
          node.path +
          " on line " +
          s.line +
          ". " +
          (hint || doc || "") +
          (args ? " Its inputs are " + args + "." : "") +
          (!hint && ret
            ? " A return statement here gives back " + ret + "."
            : ""),
      };
    }
    if (defs.length > 1)
      return reply(
        "That name appears in several declarations. Include the filename to narrow it down.",
        defs.slice(0, 3).map(({ node, s }) => cite(node, s.line)),
      );
  }
  if (
    /who (uses|imports)|what (uses|imports)|depends on|affected|change impact|break|change (it|this)|retest/.test(
      q,
    )
  ) {
    const chains = impact(nodes, n.path);
    return reply(
      chains.length
        ? "If you edit " +
            n.path +
            ", retest " +
            chains
              .slice(0, 5)
              .map((c) => c[0])
              .join(", ") +
            ". The closest files come first. These are possible effects, not confirmed bugs."
        : "I found no local files importing " +
            n.path +
            ". External callers or dynamic imports may still exist.",
      chains
        .slice(0, 3)
        .map((c) => cite(nodes.get(c[0]), nodes.get(c[0]).out.get(c[1]), 1)),
    );
  }
  if (
    /\b(imports?|depend on|dependencies|libraries|packages)\b/.test(q) &&
    !/(where|how do i)/.test(q)
  ) {
    const names = [...new Set(n.imports.map((e) => e.name))];
    return reply(
      names.length
        ? n.path +
            " imports " +
            names.slice(0, 10).join(", ") +
            ". " +
            n.out.size +
            " local files were resolved."
        : "There are no static imports I can identify in " + n.path + ".",
      n.imports.slice(0, 3).map((e) => cite(n, e.line, 1)),
    );
  }
  const at = q.match(/\bline\s*#?(\d+)/);
  if (at) {
    const line = Number(at[1]),
      text = n.code.split("\n")[line - 1]?.trim();
    if (!text)
      return reply(
        "That line is empty or outside " +
          n.path +
          ". Try another line number.",
        [],
      );
    const meaning = /^(from |import )/.test(text)
      ? "brings code from another module into this file"
      : /^return\b/.test(text)
        ? "ends the function and sends a result back to its caller"
        : /^(export )?(async )?(def|function) /.test(text)
          ? "defines a reusable function"
          : /^if\b/.test(text)
            ? "checks a condition before running the next block"
            : /^for\b/.test(text)
              ? "starts a loop"
              : null;
    if (meaning)
      return reply("Line " + line + " in " + n.path + " " + meaning + ".", [
        cite(n, line, 1),
      ]);
    return reply(
      "Here is the surrounding code for line " +
        line +
        ". I can’t infer the exact behavior from that line alone.",
      [cite(n, Math.max(1, line - 2), 5)],
    );
  }
  if (
    (file && /what does|explain|overview|purpose/.test(q)) ||
    /^(what does (it|this|that) do|explain (it|this|that|the selected file)|simplify|say it simpler|explain simply)[.?! ]*$/.test(
      q,
    ) ||
    /\b(this|selected|current) file\b/.test(q)
  ) {
    return reply(n.path + " — " + summary(n, sample));
  }
  if (file && q.replace(file, "").trim() === "")
    return reply(n.path + " — " + summary(n, sample));
  return null;
}
