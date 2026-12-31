# Atlas

[Open the live demo](https://rohanvarmaa.github.io/atlas/). The example loads Atlas’s own source. Select a file or use the guided tour, then try asking “Where do we download repository contents from GitHub?” The first semantic search downloads the model and runtime.

## Read the code

- [Parsing](src/parser.js) and [Python support](src/python.js) identify symbols and imports.
- [Graph traversal](src/graph.js) computes which files depend on the selected module.
- [Assistant](src/assistant.js) routes questions to [direct answers](src/tutor.js) or [retrieval](src/retrieval.js) with a [browser worker](src/worker.js).
- [Import](src/importer.js) accepts local folders and public GitHub repositories subject to file size, language and API limits.

This folder contains the static release plus the readable modules included in sample.json. Serve the portfolio root with `python -m http.server 8000` and visit /atlas/. The browser runs atlas.js and worker.js, the compiled bundles. Changes to source modules require rebuilding the bundles and sample from the original Atlas project.

[License](license.txt) · [Third-party notices](notices.html)
