// Reads the plant-graph drawings the service renders as SVG: tag label positions and the
// pipe segments between symbols, so a route between two tags follows the real pipes.

export type Pt = [number, number];
export type SheetGeometry = {
  height: number;
  labels: Map<string, Pt[]>;
  nodes: Map<string, Pt>;
  adj: Map<string, string[]>;
};

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');

export function parseSheetSvg(svg: string): SheetGeometry {
  const vb = /viewBox="0 0 [\d.]+ ([\d.]+)"/.exec(svg);
  const parsed = Number(vb?.[1]);
  const labels = new Map<string, Pt[]>();
  for (const m of svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>([^<]+)<\/text>/g)) {
    const tag = decode(m[3] ?? "").trim();
    if (!tag) continue;
    const list = labels.get(tag) ?? [];
    list.push([Number(m[1]), Number(m[2])]);
    labels.set(tag, list);
  }
  const nodes = new Map<string, Pt>();
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    const list = adj.get(a) ?? [];
    list.push(b);
    adj.set(a, list);
  };
  for (const m of svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)) {
    const a = `${m[1]},${m[2]}`;
    const b = `${m[3]},${m[4]}`;
    if (a === b) continue;
    nodes.set(a, [Number(m[1]), Number(m[2])]);
    nodes.set(b, [Number(m[3]), Number(m[4])]);
    link(a, b);
    link(b, a);
  }
  return { height: Number.isFinite(parsed) && parsed > 0 ? parsed : 667, labels, nodes, adj };
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The pipe node a tag label belongs to: the closest one, within reach of the label. */
function anchor(g: SheetGeometry, tag: string, reach = 32): string | null {
  const at = g.labels.get(tag)?.[0];
  if (!at) return null;
  let best: string | null = null;
  let bestD = reach;
  for (const [key, pt] of g.nodes) {
    const d = dist(pt, at);
    if (d < bestD) {
      bestD = d;
      best = key;
    }
  }
  return best;
}

/** Shortest path along drawn pipes between two tags on one sheet, or null when none exists. */
export function findRoute(g: SheetGeometry, fromTag: string, toTag: string): Pt[] | null {
  const src = anchor(g, fromTag);
  const dst = anchor(g, toTag);
  if (!src || !dst || src === dst) return null;
  const cost = new Map<string, number>([[src, 0]]);
  const prev = new Map<string, string>();
  const open = new Set<string>([src]);
  const done = new Set<string>();
  while (open.size > 0) {
    let u: string | null = null;
    let uCost = Infinity;
    for (const key of open) {
      const c = cost.get(key) ?? Infinity;
      if (c < uCost) {
        uCost = c;
        u = key;
      }
    }
    if (u === null) break;
    if (u === dst) break;
    open.delete(u);
    done.add(u);
    const from = g.nodes.get(u);
    if (!from) continue;
    for (const v of g.adj.get(u) ?? []) {
      if (done.has(v)) continue;
      const to = g.nodes.get(v);
      if (!to) continue;
      const next = uCost + dist(from, to);
      if (next < (cost.get(v) ?? Infinity)) {
        cost.set(v, next);
        prev.set(v, u);
        open.add(v);
      }
    }
  }
  if (!prev.has(dst)) return null;
  const path: Pt[] = [];
  let cur: string | undefined = dst;
  while (cur) {
    const pt = g.nodes.get(cur);
    if (pt) path.push(pt);
    cur = prev.get(cur);
  }
  return path.reverse();
}

export function routeLength(points: Pt[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a && b) total += dist(a, b);
  }
  return total;
}
