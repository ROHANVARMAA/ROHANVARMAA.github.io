import { encoder } from "./encoder.js";
import { retrieve } from "./retrieval.js";
let encode,
  index = [];
self.onmessage = async ({ data }) => {
  try {
    if (data.passages) {
      const ort = await import("./ort.wasm.min.mjs");
      ort.env.wasm.wasmPaths = new URL(".", self.location.href).href;
      const model = await fetch("./mini.onnx");
      if (!model.ok) throw Error("Model download failed");
      encode = await encoder(
        ort,
        new Uint8Array(await model.arrayBuffer()),
        await (await fetch("./vocab.txt")).text(),
      );
      for (let i = 0; i < data.passages.length; i += 4) {
        const batch = data.passages.slice(i, i + 4);
        const vectors = await encode(batch.map((p) => p.description));
        index.push(...batch.map((p, j) => ({ ...p, vector: vectors[j] })));
        self.postMessage({ progress: index.length });
      }
    }
    const hits = retrieve(index, (await encode([data.query]))[0]);
    self.postMessage({ hits: hits.map(({ vector, description, ...h }) => h) });
  } catch (e) {
    self.postMessage({ error: e.message });
  }
};
