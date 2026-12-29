// The silk cord that carries the beads: one drawing for the screens
// (components/Cord.js) and for the SVG exports (beads/svg.js). Pure module.
// A cord is a list of points; cordLayers gives the strokes, back to front.

const STEP = 2; // px between two points of a curve
const n = (v) => Number(v.toFixed(2)).toString();

export function curve([x0, y0], [x1, y1], [x2, y2], [x3, y3]) {
  const reach = Math.hypot(x1 - x0, y1 - y0) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
  const count = Math.max(2, Math.ceil(reach / STEP));
  return Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count;
    const u = 1 - t;
    const at = (a, b, c, d) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
    return [at(x0, x1, x2, x3), at(y0, y1, y2, y3)];
  });
}

// How far a free cord of this length hangs in its middle.
export const slack = (length) => Math.min(9, length * 0.13);

// From (x0, y) to (x1, y). `sag` is the depth of the middle: negative is up.
export function hang(x0, x1, y, sag) {
  const third = (x1 - x0) / 3;
  const depth = (sag * 4) / 3;
  return curve([x0, y], [x0 + third, y + depth], [x1 - third, y + depth], [x1, y]);
}

const line = (points, dx = 0, dy = 0) =>
  points.map(([x, y], i) => `${i ? 'L' : 'M'}${n(x + dx)} ${n(y + dy)}`).join('');

// The strands: short strokes across the cord, all with the same lean.
function twist(points, width) {
  const pitch = Math.max(1.8, width * 0.6);
  const half = width * 0.34;
  let next = pitch / 2;
  let done = 0;
  let d = '';
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const length = Math.hypot(bx - ax, by - ay);
    if (!length) continue;
    const [tx, ty] = [(bx - ax) / length, (by - ay) / length];
    for (; next <= done + length; next += pitch) {
      const x = ax + tx * (next - done);
      const y = ay + ty * (next - done);
      const lean = half * 1.1;
      d +=
        `M${n(x - tx * lean + ty * half)} ${n(y - ty * lean - tx * half)}` +
        `L${n(x + tx * lean - ty * half)} ${n(y + ty * lean + tx * half)}`;
    }
    done += length;
  }
  return d;
}

// [{ d, color, width, opacity }]. A round section: dark edges, a lit body, the
// strands, and the soft gloss of silk on the side of the light (top left).
export function cordLayers(points, width, color) {
  const strands = twist(points, width);
  const d = line(points);
  return [
    { d: line(points, width * 0.2, width * 0.45), color: '#000000', width, opacity: 0.12 },
    { d, color, width, opacity: 1 },
    { d, color: '#000000', width, opacity: 0.22 },
    { d, color, width: width * 0.74, opacity: 1 },
    ...(strands ? [{ d: strands, color: '#000000', width: Math.max(0.4, width * 0.12), opacity: 0.17 }] : []),
    { d: line(points, -width * 0.05, -width * 0.12), color: '#ffffff', width: width * 0.46, opacity: 0.22 },
    { d: line(points, -width * 0.07, -width * 0.18), color: '#ffffff', width: width * 0.16, opacity: 0.6 },
  ];
}
