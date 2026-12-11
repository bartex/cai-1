export type Rect = { x: number; y: number; w: number; h: number };
type Pt = [number, number];

/**
 * A curved link from a focused box to a connected one. It leaves the bottom of the source,
 * or a side when the target is not below it, and bows downward, so it never crosses the
 * tag pill that sits above the source.
 */
export function connectorPath(a: Rect, b: Rect): { d: string; from: Pt; to: Pt } {
  const ac: Pt = [a.x + a.w / 2, a.y + a.h / 2];
  const bc: Pt = [b.x + b.w / 2, b.y + b.h / 2];
  const from: Pt = bc[1] > a.y + a.h ? [ac[0], a.y + a.h] : [bc[0] >= ac[0] ? a.x + a.w : a.x, ac[1]];
  const edges: Pt[] = [
    [bc[0], b.y],
    [bc[0], b.y + b.h],
    [b.x, bc[1]],
    [b.x + b.w, bc[1]],
  ];
  let to = edges[0] ?? bc;
  for (const e of edges) {
    if (Math.hypot(e[0] - from[0], e[1] - from[1]) < Math.hypot(to[0] - from[0], to[1] - from[1])) to = e;
  }
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const len = Math.hypot(dx, dy) || 1;
  // The normal that points down the page.
  let nx = -dy / len;
  let ny = dx / len;
  if (ny < 0) {
    nx = -nx;
    ny = -ny;
  }
  const bow = Math.min(40, Math.max(6, len * 0.18));
  const cx = (from[0] + to[0]) / 2 + nx * bow;
  const cy = (from[1] + to[1]) / 2 + ny * bow;
  const r = (v: number) => Math.round(v * 10) / 10;
  return { d: `M${r(from[0])} ${r(from[1])}Q${r(cx)} ${r(cy)} ${r(to[0])} ${r(to[1])}`, from, to };
}

/** Subtle dashed curve with end dots, drawn inside a sheet's SVG. `px` is one screen pixel in drawing units. */
export function Connector({ a, b, color, px }: { a: Rect; b: Rect; color: string; px: number }) {
  const { d, from, to } = connectorPath(a, b);
  return (
    <g pointerEvents="none" opacity={0.55}>
      <path d={d} fill="none" stroke={color} strokeWidth={1.25} strokeDasharray="5 4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={from[0]} cy={from[1]} r={1.5 * px} fill={color} />
      <circle cx={to[0]} cy={to[1]} r={1.5 * px} fill={color} />
    </g>
  );
}
