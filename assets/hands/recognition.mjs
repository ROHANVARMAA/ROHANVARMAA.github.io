// Work in 3D, in units of palm width, for either hand and any camera rotation.
export function fingers(p) {
  const vector = (a, b) => ["x", "y", "z"].map((k) => p[a][k] - p[b][k]);
  const distance = (a, b) => Math.hypot(...vector(a, b));
  const palm = vector(5, 17);
  const width = distance(5, 17);
  if (!(width > 0)) return Array(5).fill(false);

  // A thumb lying across curled fingers can be straight. It must also
  // extend outward past the index knuckle, along the palm's lateral axis.
  const side =
    vector(4, 5).reduce((sum, x, i) => sum + x * palm[i], 0) / (width * width);
  const thumb =
    side > 0.22 &&
    distance(4, 17) > 1.3 * width &&
    distance(2, 4) > 0.88 * (distance(2, 3) + distance(3, 4));
  const others = [5, 9, 13, 17].map((i) => {
    const length =
      distance(i, i + 1) + distance(i + 1, i + 2) + distance(i + 2, i + 3);
    const reach = distance(i, i + 3);
    // Check the entire finger, not just its middle joint.
    return (
      reach > 0.85 * length && distance(i + 3, 0) > 1.1 * distance(i + 1, 0)
    );
  });
  return [thumb, ...others];
}

// Vote over recent frames. A single bad frame cannot fire or release a command.
export function makeGate() {
  let history = [],
    candidate = 0,
    since = 0,
    locked = false,
    frames = 0;
  return (value, time) => {
    if (history.length && time - history.at(-1).time > 350) {
      history = [];
      candidate = 0;
      frames = 0;
      since = time;
    }
    history.push({ value, time });
    history = history.filter((frame) => time - frame.time <= 650).slice(-5);
    const votes = history.filter((frame) => frame.value === value);
    const stable = votes.length >= 3 && votes.length >= history.length * 0.7;
    if (stable && value !== candidate) {
      candidate = value;
      since = votes[0].time;
      frames = 0;
    }
    if (!stable && history.slice(-3).every(frame => frame.value !== candidate)) {
      since = time;
      frames = 0;
    }
    if (stable) frames++;
    const age = time - since;
    if (stable && !candidate && age >= 300) locked = false;
    const fire = Boolean(
      stable && candidate && !locked && age >= 650 && frames >= 5,
    );
    if (fire) locked = true;
    return {
      fire,
      locked,
      count: candidate,
      progress: locked ? 1 : candidate ? Math.min(1, age / 650) : 0,
    };
  };
}
