// src/encoder.js
function tokenize(text, vocab) {
  const ids = [101];
  const words = text.replace(/([a-z])([A-Z])/g, "$1 $2").replaceAll("_", " ").toLowerCase().match(/[a-z0-9]+/g) || [];
  for (const word of words) {
    let parts = [];
    for (let i = 0; i < word.length; ) {
      let j = Math.min(i + 24, word.length);
      while (j > i && !vocab.has((i ? "##" : "") + word.slice(i, j))) j--;
      if (j === i) {
        parts = [100];
        break;
      }
      parts.push(vocab.get((i ? "##" : "") + word.slice(i, j)));
      i = j;
      if (parts.length >= 94) break;
    }
    ids.push(...parts);
    if (ids.length >= 95) break;
  }
  return [...ids.slice(0, 95), 102];
}
async function encoder(ort, bytes, words) {
  ort.env.wasm.numThreads = 1;
  const model = await ort.InferenceSession.create(bytes, {
    executionProviders: ["wasm"]
  });
  const vocab = new Map(words.split(/\r?\n/).map((w, i) => [w, i]));
  return async (texts) => {
    const batch = texts.map((t) => tokenize(t, vocab));
    const n = Math.max(...batch.map((t) => t.length));
    const inputs = {};
    for (const key of model.inputNames) {
      const data = new BigInt64Array(n * batch.length);
      batch.forEach(
        (ids, row) => ids.forEach((id, col) => {
          data[row * n + col] = BigInt(
            key === "input_ids" ? id : key === "attention_mask" ? 1 : 0
          );
        })
      );
      inputs[key] = new ort.Tensor("int64", data, [batch.length, n]);
    }
    const result = await model.run(inputs);
    const output = result.last_hidden_state || result[model.outputNames[0]];
    const width = output.dims.at(-1);
    return batch.map((ids, row) => {
      const v = new Float32Array(width);
      for (let i = 0; i < ids.length; i++)
        for (let j = 0; j < width; j++)
          v[j] += output.data[(row * n + i) * width + j];
      const length = Math.hypot(...v) || 1;
      return v.map((x) => x / length);
    });
  };
}

// src/retrieval.js
function retrieve(index2, vector) {
  const hits = index2.map((p) => ({
    ...p,
    score: p.vector.reduce((sum, x, j) => sum + x * vector[j], 0)
  }));
  hits.sort((a, b) => b.score - a.score);
  return [...new Set(hits.map((h) => h.path))].map(
    (path) => hits.find((h) => h.path === path)
  );
}

// src/worker.js
var encode;
var index = [];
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
        await (await fetch("./vocab.txt")).text()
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
