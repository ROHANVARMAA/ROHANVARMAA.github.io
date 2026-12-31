// Greedy WordPiece over lowercased, split identifiers.
export function tokenize(text, vocab) {
  const ids = [101];
  const words =
    text
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replaceAll("_", " ")
      .toLowerCase()
      .match(/[a-z0-9]+/g) || [];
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

export async function encoder(ort, bytes, words) {
  ort.env.wasm.numThreads = 1;
  const model = await ort.InferenceSession.create(bytes, {
    executionProviders: ["wasm"],
  });
  const vocab = new Map(words.split(/\r?\n/).map((w, i) => [w, i]));
  return async (texts) => {
    const batch = texts.map((t) => tokenize(t, vocab));
    const n = Math.max(...batch.map((t) => t.length));
    const inputs = {};
    for (const key of model.inputNames) {
      const data = new BigInt64Array(n * batch.length);
      batch.forEach((ids, row) =>
        ids.forEach((id, col) => {
          data[row * n + col] = BigInt(
            key === "input_ids" ? id : key === "attention_mask" ? 1 : 0,
          );
        }),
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
