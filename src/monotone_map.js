// Monotone cubic timing: preserve every cue/key boundary with continuous speed.
export function monotoneMap(xs, ys) {
  const n = xs.length, h = [], d = [], slopes = new Array(n);
  for (let i = 0; i < n - 1; i++) { h[i] = xs[i + 1] - xs[i]; d[i] = (ys[i + 1] - ys[i]) / h[i]; }
  slopes[0] = d[0]; slopes[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (d[i - 1] * d[i] <= 0) slopes[i] = 0;
    else { const a = 2 * h[i] + h[i - 1], b = h[i] + 2 * h[i - 1]; slopes[i] = (a + b) / (a / d[i - 1] + b / d[i]); }
  }
  return { xs, ys, slopes };
}
function interval(values, x) {
  let lo = 0, hi = values.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (x < values[mid]) hi = mid; else lo = mid; }
  return lo;
}
export function mapAt(map, x) {
  const { xs, ys, slopes } = map;
  if (x <= xs[0]) return ys[0]; if (x >= xs.at(-1)) return ys.at(-1);
  const i = interval(xs, x), h = xs[i + 1] - xs[i], t = (x - xs[i]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * slopes[i]
    + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * slopes[i + 1];
}
export function inverseAt(map, y) {
  const { xs, ys } = map;
  if (y <= ys[0]) return xs[0]; if (y >= ys.at(-1)) return xs.at(-1);
  const i = interval(ys, y); let lo = xs[i], hi = xs[i + 1];
  for (let n = 0; n < 40; n++) { const mid = (lo + hi) / 2; if (mapAt(map, mid) < y) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
