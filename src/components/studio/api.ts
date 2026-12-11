// Client for the CAI-1 live model service. Every response is normalized here,
// because the service returns loosely typed JSON.

export const API_BASE = "https://bart-szczepanski--cai1-inference-cai1server-web.us-east.modal.run";

export type ModelKey = "e4b" | "26b";
export const MODELS: Record<ModelKey, { id: string; label: string; short: string; note: string }> = {
  e4b: { id: "bartdarebel/cai-1-e4b", label: "CAI-1-E4B", short: "E4B", note: "fast edge and voice" },
  "26b": {
    id: "bartdarebel/cai-1-26b-a4b",
    label: "CAI-1-26B-A4B",
    short: "26B-A4B",
    note: "dense P&ID OCR, 72.4% BBox / 64.5% Tag F1",
  },
};
/** Display name for a model id the service reports. */
export const modelLabel = (id: string | null): string =>
  Object.values(MODELS).find((m) => m.id === id)?.label ?? id ?? MODELS.e4b.label;

/** The original full-resolution OPEN100 drawing, as the service serves it. */
export const sheetImageUrl = (id: string) => `${API_BASE}/api/sheet/${encodeURIComponent(id)}/image`;

export const OPEN100_CREDIT = "Drawings: PID2Graph OPEN100 (Stürmer et al.), CC BY-SA 4.0, evaluation only.";

export const PROMPTS = [
  {
    label: "Isolation",
    info: "isolation",
    question:
      "Locate 'PT-14087' in the plant. Find all valves directly connected to 'PT-14087' along process lines (excluding XXX placeholders) and return the connected valve tags.",
  },
  {
    label: "Multi-hop",
    info: "multihop",
    question:
      "Locate 'ACC-PU-151' and 'ACC-PU-152' across the plant P&IDs (sheet_id is not provided). Trace the shortest process path between them, exclude 'ACC-PU-151' and 'ACC-PU-152', and return ONLY the intermediate tagged symbols of class 'valve' in 'tags' and the TOTAL number of intermediate tagged symbols (all classes) in 'count'.",
  },
  {
    label: "Missing-tag trap",
    info: "missing",
    question:
      "Locate 'ACC PID 150-1' across the plant P&IDs. What is the exact relief pressure setpoint (psig) and orifice letter of 'ACC PID 150-1'? If not recorded in the graph, abstain.",
  },
  {
    label: "Cross-sheet trap",
    info: "cross",
    question:
      "Find the direct process pipe path between 'PT-14087' on sheet 0 and 'PIT-211210' on sheet 7 on a single sheet. If they are on different sheets with no single-sheet path, abstain.",
  },
] as const;

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : {});
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const str = (v: unknown): string | null => (typeof v === "string" && v.length > 0 ? v : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const first = (...vals: unknown[]): unknown => vals.find((v) => v !== undefined && v !== null);

/** Strings stay as they are; anything else becomes indented JSON. */
export function pretty(v: unknown): string | null {
  if (v === undefined || v === null) return null;
  if (typeof v === "string") {
    const t = v.trim();
    if (t.startsWith("{") || t.startsWith("[")) {
      try {
        return JSON.stringify(JSON.parse(t), null, 2);
      } catch {
        return v;
      }
    }
    return v.length > 0 ? v : null;
  }
  return JSON.stringify(v, null, 2);
}

export class ApiError extends Error {}

const TRANSIENT = [500, 502, 503, 504];
export const RETRY_DELAY_MS = 1500;
const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      resolve();
    });
  });

/** With `retry`, a network error or a 500, 502, 503 or 504 is tried once more after 1.5 s, so a container restart stays invisible. */
async function request(path: string, init: RequestInit, signal: AbortSignal, retry = false): Promise<unknown> {
  let res: Response | null = null;
  for (let attempt = 0; attempt < (retry ? 2 : 1); attempt++) {
    if (attempt > 0) await pause(RETRY_DELAY_MS, signal);
    try {
      res = await fetch(`${API_BASE}${path}`, { ...init, signal });
    } catch (err) {
      if (signal.aborted) throw err;
      res = null;
      continue;
    }
    if (!TRANSIENT.includes(res.status)) break;
  }
  if (!res) throw new ApiError("Could not reach the live model service. Check the connection and try again.");
  const text = await res.text();
  if (!res.ok) {
    const detail = text.trim().slice(0, 160);
    throw new ApiError(`The live model service answered ${res.status}${detail ? `: ${detail}` : ""}`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError("The live model service sent an answer that is not JSON.");
  }
}

export const getJson = (path: string, signal: AbortSignal) => request(path, { method: "GET" }, signal);
export const postJson = (path: string, body: unknown, signal: AbortSignal) =>
  request(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }, signal, true);

/* ---------- Sheets ---------- */

export type SheetInfo = {
  id: string;
  code: string;
  number: string;
  title: string;
  width: number;
  height: number;
  tags: number;
  nodes: number;
  /** The zones "Read sheet" inspects, as fractions of the drawing. */
  tiles: ScanRegion[];
};

const sheetCode = (id: string) => `OPEN100-S${id.padStart(2, "0")}`;

// The 12 OPEN100 sheets as the service lists them; shown until the live list arrives.
export const FALLBACK_SHEETS: SheetInfo[] = (
  [
    ["7", "PID 210-1", "Aux Cooling Water System", 3194, 2130, 41, 351],
    ["6", "PID 100-2", "Reactor Coolant System", 3196, 2128, 66, 470],
    ["0", "PID 140-1", "Main Steam System", 2604, 1744, 50, 437],
    ["1", "PID 150-1", "Air Cooled Condenser", 2288, 1528, 26, 320],
    ["2", "PID 160-1", "Condensate System", 2292, 1534, 43, 485],
    ["3", "PID 170-1", "Feedwater System", 2290, 1536, 41, 280],
    ["4", "PID 180-1", "Extraction Steam System", 1994, 1330, 44, 385],
    ["5", "PID 100-1", "Reactor Coolant System", 3188, 2130, 75, 405],
    ["8", "PID 210-2", "Aux. Cooling Water System", 3342, 2222, 24, 181],
    ["9", "PID 120-2", "Residual Heat Removal System", 3198, 2128, 28, 226],
    ["10", "PID 110-1", "Chemical Volume Cooling Water", 2792, 1860, 61, 675],
    ["11", "PID 120-1", "Residual Heat Removal System", 2786, 1862, 52, 414],
  ] as const
).map(([id, number, title, width, height, tags, nodes]) => ({
  id,
  code: sheetCode(id),
  number,
  title,
  width,
  height,
  tags,
  nodes,
  tiles: [],
}));

function placements(list: unknown): ScanRegion[] {
  const out: ScanRegion[] = [];
  arr(list).forEach((item, i) => {
    const r = rec(item);
    const p = rec(r["placement"]);
    const [x, y, w, h] = [p["x"], p["y"], p["w"], p["h"]].map(num);
    if (x == null || y == null || w == null || h == null || w <= 0 || h <= 0) return;
    out.push({ id: str(first(r["tile_id"], r["id"])) ?? `T${i + 1}`, x, y, w, h });
  });
  return out;
}

const titleCase = (s: string) => s.toLowerCase().replace(/(^|[\s.-])([a-z])/g, (_, p: string, c: string) => p + c.toUpperCase());

export function parseSheets(data: unknown): { sheets: SheetInfo[]; totalNodes: number | null } {
  const d = rec(data);
  const sheets: SheetInfo[] = [];
  for (const item of arr(d["sheets"])) {
    const s = rec(item);
    const rawId = first(s["sheet_id"], s["id"]);
    const id = typeof rawId === "number" ? String(rawId) : str(rawId);
    if (!id) continue;
    const number = str(s["sheet_number"]) ?? `Sheet ${id}`;
    const full = str(s["title"]) ?? number;
    const name = full.startsWith(number) ? full.slice(number.length).replace(/^[\s-]+/, "") : full;
    sheets.push({
      id,
      code: str(s["code"]) ?? sheetCode(id),
      number,
      title: titleCase(name || full),
      width: num(s["width_px"]) ?? 3000,
      height: num(s["height_px"]) ?? 2000,
      tags: num(s["tag_count"]) ?? 0,
      nodes: num(s["node_count"]) ?? 0,
      tiles: placements(s["eval_tiles"]),
    });
  }
  return { sheets, totalNodes: num(d["total_nodes"]) };
}

/* ---------- P&ID Digitizer ---------- */

export type Box = [number, number, number, number];
export type PidObject = { tag: string; symbolClass: string; bbox: Box; tile: string | null; review: boolean };
export type PidConnection = { from: string; to: string; lineType: string | null };
/** A zone of the sheet the model inspected, as fractions of the full drawing. */
export type ScanRegion = { id: string; x: number; y: number; w: number; h: number };
export type ScanStatus = "verified" | "review" | "abstain";
export type ScanSummary = {
  totalTags: number;
  reviewTags: number;
  totalConnections: number;
  counts: Record<ClassKind, number>;
  dexpiValid: boolean;
  status: ScanStatus;
  headline: string;
  findings: string[];
};
export type ScanResult = {
  model: string | null;
  sheetId: string | null;
  /** Name used in the headline: the sheet code, or "the uploaded drawing". */
  code: string;
  summary: ScanSummary;
  /** "region" when the read covered one selected crop box. */
  mode: string | null;
  regions: ScanRegion[];
  tilesRead: number | null;
  askExpert: boolean;
  reviewCount: number;
  objects: PidObject[];
  connections: PidConnection[];
  dexpiXml: string;
  rawJson: string;
  latency: number | null;
};

export function parseScan(data: unknown): ScanResult {
  const d = rec(data);
  const objects: PidObject[] = [];
  for (const item of arr(d["objects"])) {
    const o = rec(item);
    const tag = str(o["tag"]);
    const [x1, y1, x2, y2] = arr(o["bbox"]).map(num);
    if (!tag || x1 == null || y1 == null || x2 == null || y2 == null) continue;
    objects.push({
      tag,
      symbolClass: str(first(o["symbol_class"], o["class"])) ?? "unknown",
      bbox: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
      tile: str(o["tile_id"]),
      review: o["review"] === true,
    });
  }
  const connections: PidConnection[] = [];
  for (const item of arr(d["connections"])) {
    const c = rec(item);
    const from = str(c["from"]);
    const to = str(c["to"]);
    if (from && to) connections.push({ from, to, lineType: str(c["line_type"]) });
  }
  const regions = placements(d["scanned_regions"]);
  const { dexpi_xml: _xml, tile_runs: _tiles, raw: _raw, ...rest } = d;
  const unique = dedupeObjects(objects);
  const links = dedupeConnections(connections);
  const sheetId = str(d["sheet_id"]);
  const code = str(d["sheet_code"]) ?? (sheetId ? sheetCode(sheetId) : "the uploaded drawing");
  const dexpiXml = str(d["dexpi_xml"]) ?? "";
  const askExpert = d["ask_expert"] === true;
  const computed = summarize(unique, links, dexpiXml, askExpert, code);
  return {
    model: str(d["model"]),
    sheetId,
    code,
    // The service's own summary is used only while it counts the same tags the page shows.
    summary: readSummary(d["summary"], unique.length) ?? computed,
    mode: str(d["mode"]),
    regions,
    tilesRead: num(d["tiles_read"]),
    askExpert,
    reviewCount: unique.filter((o) => o.review).length,
    objects: unique,
    connections: links,
    dexpiXml,
    rawJson: JSON.stringify(rest, null, 2),
    latency: num(d["latency_s"]),
  };
}

const centre = (b: Box): [number, number] => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
/** Two detections closer than this (0 to 1000 grid) with the same tag are one symbol. */
export const SAME_SYMBOL_UNITS = 20;
const sameSymbol = (a: { tag: string; bbox: Box }, b: { tag: string; bbox: Box }) => {
  if (a.tag.trim().toLowerCase() !== b.tag.trim().toLowerCase()) return false;
  const [ax, ay] = centre(a.bbox);
  const [bx, by] = centre(b.bbox);
  return Math.hypot(ax - bx, ay - by) <= SAME_SYMBOL_UNITS;
};

/** Drops repeated detections of one symbol: same tag (case and spaces ignored) with box centres close together. */
export function dedupeObjects(objects: PidObject[]): PidObject[] {
  const out: PidObject[] = [];
  for (const o of objects) {
    const twin = out.find((kept) => sameSymbol(kept, o));
    if (!twin) out.push(o);
    else if (o.review) twin.review = true;
  }
  return out;
}

function dedupeConnections(connections: PidConnection[]): PidConnection[] {
  const seen = new Set<string>();
  return connections.filter((c) => {
    if (c.from === c.to) return false;
    const key = [c.from, c.to].sort().join("\u0000");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const emptyCounts = (): Record<ClassKind, number> => ({ instrument: 0, valve: 0, equipment: 0, offpage: 0 });

/** The summary worked out from the tags on screen, for answers that carry none. */
export function summarize(
  objects: PidObject[],
  connections: PidConnection[],
  dexpiXml: string,
  askExpert: boolean,
  code: string,
): ScanSummary {
  const counts = emptyCounts();
  for (const o of objects) counts[classKind(o.symbolClass)] += 1;
  const reviewTags = objects.filter((o) => o.review).length;
  return {
    totalTags: objects.length,
    reviewTags,
    totalConnections: connections.length,
    counts,
    dexpiValid: dexpiXml.includes("<PlantModel"),
    status: askExpert ? "abstain" : reviewTags > 0 ? "review" : "verified",
    headline: `${objects.length} ${objects.length === 1 ? "tag" : "tags"} read on ${code}`,
    findings: [],
  };
}

function readSummary(value: unknown, shownTags: number): ScanSummary | null {
  const s = rec(value);
  const headline = str(s["headline"]);
  const status = s["status"];
  const total = num(s["total_tags"]);
  if (!headline || total !== shownTags || (status !== "verified" && status !== "review" && status !== "abstain")) return null;
  const counts = emptyCounts();
  for (const [key, n] of Object.entries(rec(s["class_counts"]))) counts[classKind(key)] += num(n) ?? 0;
  return {
    totalTags: total,
    reviewTags: num(s["review_tags"]) ?? 0,
    totalConnections: num(s["total_connections"]) ?? 0,
    counts,
    dexpiValid: s["dexpi_valid"] === true,
    status,
    headline,
    findings: arr(s["findings"]).filter((f): f is string => typeof f === "string").slice(0, 4),
  };
}

/** Largest side of one region read, in the 0 to 1000 grid; larger boxes tend to abstain. */
export const MAX_REGION_UNITS = 200;
export const MAX_REGION_READS = 6;

/** Splits a drawn box into equal sub-boxes of at most 200 x 200 units, row by row; null when it needs more than 6 reads. */
export function splitCrop(box: Box): Box[] | null {
  const [x1, y1, x2, y2] = box;
  const nx = Math.max(1, Math.ceil((x2 - x1) / MAX_REGION_UNITS));
  const ny = Math.max(1, Math.ceil((y2 - y1) / MAX_REGION_UNITS));
  if (nx * ny > MAX_REGION_READS) return null;
  const out: Box[] = [];
  for (let row = 0; row < ny; row++) {
    for (let col = 0; col < nx; col++) {
      out.push([
        Math.round(x1 + ((x2 - x1) * col) / nx),
        Math.round(y1 + ((y2 - y1) * row) / ny),
        Math.round(x1 + ((x2 - x1) * (col + 1)) / nx),
        Math.round(y1 + ((y2 - y1) * (row + 1)) / ny),
      ]);
    }
  }
  return out;
}

/** One XML document from several region reads: every element once, with IDs kept apart per read. */
function mergeXml(parts: ScanResult[], kept: PidObject[]): string {
  const head: string[] = [];
  const body: string[] = [];
  const emitted: PidObject[] = [];
  parts.forEach((part, n) => {
    const lines = part.dexpiXml.split("\n");
    const info = lines.findIndex((l) => l.includes("<PlantInformation"));
    if (info < 0) return;
    if (head.length === 0) head.push(...lines.slice(0, info + 1));
    let block: string[] = [];
    for (const raw of lines.slice(info + 1)) {
      if (raw.trim() === "</PlantModel>") break;
      block.push(n === 0 ? raw : raw.replace(/="IG_/g, `="R${n + 1}_IG_`));
      const closed = raw.startsWith("  </") || (block.length === 1 && raw.trimEnd().endsWith("/>"));
      if (!closed) continue;
      const text = block.join("\n");
      const tag = /TagName="([^"]*)"/.exec(text)?.[1];
      const e = /MinX="([\d.]+)" MinY="([\d.]+)" MaxX="([\d.]+)" MaxY="([\d.]+)"/.exec(text);
      if (tag && e) {
        const o = { tag, bbox: [Number(e[1]), Number(e[2]), Number(e[3]), Number(e[4])] as Box };
        const wanted = kept.some((k) => sameSymbol(k, o)) && !emitted.some((k) => sameSymbol(k, o));
        if (wanted) {
          body.push(...block);
          emitted.push({ ...o, symbolClass: "", tile: null, review: false });
        }
      } else body.push(...block);
      block = [];
    }
  });
  return head.length === 0 ? "" : [...head, ...body, "</PlantModel>"].join("\n");
}

/** Joins the reads of a split region into one result. */
export function mergeScans(parts: ScanResult[]): ScanResult {
  const head = parts[0];
  if (!head) throw new Error("nothing to merge");
  if (parts.length === 1) return head;
  const objects = dedupeObjects(parts.flatMap((p) => p.objects.map((o) => ({ ...o }))));
  const connections = dedupeConnections(parts.flatMap((p) => p.connections));
  const dexpiXml = mergeXml(parts, objects);
  const latencies = parts.map((p) => p.latency).filter((l): l is number => l !== null);
  return {
    ...head,
    mode: "region",
    regions: parts.flatMap((p, i) => p.regions.map((r) => ({ ...r, id: `R${i + 1}` }))),
    tilesRead: parts.length,
    askExpert: objects.length === 0,
    reviewCount: objects.filter((o) => o.review).length,
    objects,
    connections,
    dexpiXml,
    summary: summarize(objects, connections, dexpiXml, objects.length === 0, head.code),
    rawJson: `[${parts.map((p) => p.rawJson).join(",\n")}]`,
    latency: latencies.length > 0 ? latencies.reduce((a, b) => a + b, 0) : null,
  };
}

export type ClassKind = "instrument" | "valve" | "equipment" | "offpage";
/** Class colours, used wherever a box is drawn: instruments navy, valves cypress, equipment ochre, off-page slate. */
export const CLASS_COLOR: Record<ClassKind, string> = {
  instrument: "var(--navy)",
  valve: "var(--cypress)",
  equipment: "var(--ochre)",
  offpage: "var(--slate)",
};
export const REVIEW_COLOR = "var(--amber)";
export const boxColor = (o: { symbolClass: string | null; review?: boolean }) =>
  o.review ? REVIEW_COLOR : CLASS_COLOR[classKind(o.symbolClass ?? "")];
export const CLASS_PLURAL: Record<ClassKind, string> = {
  instrument: "Instruments",
  valve: "Valves",
  equipment: "Equipment",
  offpage: "Off-page",
};
export const CLASS_KINDS: ClassKind[] = ["instrument", "valve", "equipment", "offpage"];
export const CLASS_LABEL: Record<ClassKind, string> = {
  instrument: "Instrument",
  valve: "Valve",
  equipment: "Equipment",
  offpage: "Off-page",
};

export function classKind(symbolClass: string): ClassKind {
  const c = symbolClass.toLowerCase();
  if (c.includes("instrument")) return "instrument";
  if (c.includes("valve")) return "valve";
  if (c.includes("inlet") || c.includes("outlet") || c.includes("offpage") || c.includes("off-page")) return "offpage";
  return "equipment";
}

/** Tags joined to this one by a detected pipe, without repeats. */
export function neighbours(tag: string, connections: PidConnection[]): string[] {
  const out = new Set<string>();
  for (const c of connections) {
    if (c.from === tag && c.to !== tag) out.add(c.to);
    if (c.to === tag && c.from !== tag) out.add(c.from);
  }
  return [...out];
}

const EXTENT = /MinX="([\d.]+)" MinY="([\d.]+)" MaxX="([\d.]+)" MaxY="([\d.]+)"/;

/** Top-level elements of the export, each as its lines; a repeat of a symbol already listed is dropped. */
function uniqueElements(lines: string[]): string[] {
  const out: string[] = [];
  const seen: { tag: string; bbox: Box }[] = [];
  let block: string[] = [];
  for (const raw of lines) {
    const top = /^ {2}<[^/]/.test(raw);
    if (block.length === 0 && !top) {
      out.push(raw);
      continue;
    }
    block.push(raw);
    const closed = raw.startsWith("  </") || (block.length === 1 && raw.trimEnd().endsWith("/>"));
    if (!closed) continue;
    const text = block.join("\n");
    const tag = /TagName="([^"]*)"/.exec(text)?.[1];
    const e = EXTENT.exec(text);
    const o = tag && e ? { tag, bbox: [Number(e[1]), Number(e[2]), Number(e[3]), Number(e[4])] as Box } : null;
    if (!o || !seen.some((k) => sameSymbol(k, o))) out.push(...block);
    if (o) seen.push(o);
    block = [];
  }
  return [...out, ...block];
}

/**
 * The XML as display lines: schema attributes hidden, each element opening with its TagName,
 * and repeated detections of one symbol listed once. Copy and Download keep the full export.
 */
export function xmlLines(xml: string): string[] {
  return uniqueElements(xml.split("\n"))
    .map((line) =>
      line
        .replace(/ ComponentClassURI="[^"]*"/, "")
        .replace(/ CoordinateSpace="[^"]*"/, "")
        .replace(/^(\s*<[\w:]+)((?: (?!TagName=)[\w:]+="[^"]*")+)( TagName="[^"]*")/, "$1$3$2")
        .trimEnd(),
    )
    .filter((line) => line.length > 0);
}

/** First and last display line of the element whose Extent equals this box. */
export function xmlBlockFor(lines: string[], box: Box): [number, number] | null {
  const needle = `MinX="${box[0]}" MinY="${box[1]}" MaxX="${box[2]}" MaxY="${box[3]}"`;
  const at = lines.findIndex((line) => line.includes(needle));
  if (at < 1) return null;
  return [at - 1, Math.min(lines.length - 1, at + 1)];
}

/** Swaps a mistyped tag for the confirmed one, leaving longer tags that merely start with it alone. */
export function replaceTag(text: string, from: string, to: string): string {
  const escaped = from.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`, "g"), to);
}

/** Keeps a sheet reference such as "ACC PID 150-1" on one line wherever it is shown as text. */
export const keepTags = (text: string): string =>
  text.replace(/\b(?:([A-Z]{2,5}) )?PID (\d{3}-\d)\b/g, (_, unit: string | undefined, no: string) =>
    `${unit ? `${unit}\u00A0` : ""}PID\u00A0${no}`,
  );

/* ---------- Plant graph and voice agent ---------- */

export type GraphTurn = {
  tool: string;
  args: string;
  summary: string;
  raw: string | null;
  /** Tags this step asked about or returned, for jumping to them on the drawing. */
  tags: string[];
  /** The sheet this step named, when it named one. */
  sheetId: string | null;
};
/** Where a tag sits on a sheet; the box is in a 0 to 1000 grid on both axes. */
export type TagLocation = { sheetId: string; tag: string; symbolClass: string | null; bbox: Box };
export type GraphResult = {
  model: string | null;
  turns: GraphTurn[];
  abstain: boolean;
  answer: string | null;
  tags: string[];
  count: number | null;
  /** Sheets the answer is about: the service's matched sheets, then any other sheet the tools touched. */
  sheetIds: string[];
  locations: TagLocation[];
  /** Tags the model asked the tools about. */
  askedTags: string[];
  /** Start and end of a path the model asked for, when it asked for one. */
  path: [string, string] | null;
  toolCalls: number;
  latency: number | null;
  finalJson: string;
  /** Close tag names the service offers when it abstained on a tag it could not find. */
  suggestions: Suggestion[];
};
export type Suggestion = { queried: string; tag: string; sheetId: string | null };

/**
 * Where the drawing goes when an answer arrives: the sheet that holds the first answer tag,
 * and only without answer tags the first matched sheet with its located tags.
 */
export function answerFocus(r: Pick<GraphResult, "tags" | "locations" | "sheetIds">): { sheetId: string; tags: string[] } | null {
  const lead = r.tags[0];
  const hit = lead === undefined ? undefined : r.locations.find((l) => l.tag === lead);
  if (hit) return { sheetId: hit.sheetId, tags: [hit.tag] };
  if (r.tags.length > 0 && r.locations.length === 0) return null;
  const sheetId = r.sheetIds.find((id) => r.locations.some((l) => l.sheetId === id)) ?? r.locations[0]?.sheetId;
  if (!sheetId) return null;
  return { sheetId, tags: [...new Set(r.locations.filter((l) => l.sheetId === sheetId).map((l) => l.tag))] };
}

const names = (list: unknown): string[] =>
  arr(list)
    .map((item) => (typeof item === "string" ? item : str(rec(item)["tag"])))
    .filter((t): t is string => t !== null);

/** One readable line for a tool result. */
export function summarizeResult(result: unknown): string {
  const r = rec(result);
  if (r["found"] === false || r["connected"] === false) return "not found";
  const matches = arr(r["matches"]).map(rec);
  if (matches.length > 0) {
    const sheets = matches.map((m) => `sheet ${String(m["sheet_id"])}`).join(", ");
    const cls = str(matches[0]?.["symbol_class"]);
    return `found on ${sheets}${cls ? ` · ${cls}` : ""}`;
  }
  if (Array.isArray(r["valves"])) {
    const valves = arr(r["valves"]).map((v) => {
      const o = rec(v);
      const tag = typeof v === "string" ? v : (str(o["tag"]) ?? "?");
      const hops = num(o["hops"]);
      return hops === null ? tag : `${tag} (${hops} hops)`;
    });
    return valves.length > 0 ? `valves: ${valves.join(", ")}` : "valves: none";
  }
  if (Array.isArray(r["path_tags"])) {
    const hops = num(r["hop_count"]);
    return `path: ${names(r["path_tags"]).join(" > ")}${hops === null ? "" : ` · ${hops} hops`}`;
  }
  if (Array.isArray(r["connected_tags"])) {
    const tags = names(r["connected_tags"]);
    return `${str(r["kind"]) ?? "node"} · connected: ${tags.length > 0 ? tags.join(", ") : "none"}`;
  }
  if (Array.isArray(r["tags"])) {
    const tags = names(r["tags"]);
    return `${tags.length} tags${tags.length > 0 ? `: ${tags.slice(0, 6).join(", ")}${tags.length > 6 ? ", ..." : ""}` : ""}`;
  }
  const text = typeof result === "string" ? result : JSON.stringify(result ?? null);
  return text.length > 150 ? `${text.slice(0, 150)}...` : text;
}

function inlineArgs(args: unknown): string {
  const a = rec(args);
  const parts = Object.entries(a).map(([k, v]) => `${k}=${typeof v === "string" ? `"${v}"` : JSON.stringify(v)}`);
  return parts.length > 0 ? parts.join(", ") : typeof args === "string" ? args : "";
}

export function normalizeGraph(data: unknown): GraphResult {
  const d = rec(data);
  const turns: GraphTurn[] = [];
  const sheetIds: string[] = [];
  const askedTags: string[] = [];
  let path: [string, string] | null = null;
  const seeSheet = (v: unknown) => {
    const id = typeof v === "number" ? String(v) : str(v);
    if (id && !sheetIds.includes(id)) sheetIds.push(id);
  };
  for (const item of arr(first(d["trace"], d["turns"], d["steps"]))) {
    const t = rec(item);
    const tool = str(first(t["tool"], t["tool_name"], t["name"]));
    if (!tool) continue;
    const args = rec(first(t["arguments"], t["args"], t["input"]));
    const result = first(t["result"], t["output"], t["observation"]);
    for (const key of ["tag", "source_tag", "target_tag"]) {
      const tag = str(args[key]);
      if (tag && !askedTags.includes(tag)) askedTags.push(tag);
    }
    const source = str(args["source_tag"]);
    const target = str(args["target_tag"]);
    if (source && target) path = [source, target];
    seeSheet(args["sheet_id"]);
    const r = rec(result);
    seeSheet(r["sheet_id"]);
    for (const m of arr(r["matches"])) seeSheet(rec(m)["sheet_id"]);
    const tags: string[] = [];
    const seeTag = (t: string | null) => {
      if (t && !tags.includes(t)) tags.push(t);
    };
    for (const key of ["tag", "source_tag", "target_tag"]) seeTag(str(args[key]));
    for (const key of ["valves", "path_tags", "connected_tags", "tags"]) names(r[key]).forEach(seeTag);
    turns.push({ tool, args: inlineArgs(args), summary: summarizeResult(result), raw: pretty(result), tags, sheetId: str(args["sheet_id"]) });
  }

  const matched: string[] = [];
  for (const v of arr(d["matched_sheets"])) {
    const id = typeof v === "number" ? String(v) : str(v);
    if (id && !matched.includes(id)) matched.push(id);
  }
  const locations: TagLocation[] = [];
  for (const item of arr(d["tag_locations"])) {
    const l = rec(item);
    const rawId = l["sheet_id"];
    const sheetId = typeof rawId === "number" ? String(rawId) : str(rawId);
    const tag = str(l["tag"]);
    const [x1, y1, x2, y2] = arr(first(l["bbox_1000"], l["bbox"])).map(num);
    if (!sheetId || !tag || x1 == null || y1 == null || x2 == null || y2 == null) continue;
    locations.push({
      sheetId,
      tag,
      symbolClass: str(l["symbol_class"]),
      bbox: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
    });
  }

  const suggestions: Suggestion[] = [];
  for (const item of arr(d["suggestions"])) {
    const g = rec(item);
    const queried = str(g["queried"]);
    const tag = str(g["tag"]);
    const rawId = g["sheet_id"];
    const sheetId = typeof rawId === "number" ? String(rawId) : str(rawId);
    if (!queried || !tag || suggestions.some((x) => x.tag === tag && x.sheetId === sheetId)) continue;
    suggestions.push({ queried, tag, sheetId });
  }

  let final = first(d["final_parsed"], d["final_raw"], d["final"], d["answer"]);
  if (typeof final === "string" && final.trim().startsWith("{")) {
    try {
      final = JSON.parse(final) as unknown;
    } catch {
      // keep the string
    }
  }
  const f = rec(final);
  const answerValue = first(f["answer"], typeof final === "string" ? final : null);
  const answer = typeof answerValue === "string" ? answerValue : pretty(answerValue);

  return {
    model: str(d["model"]),
    turns,
    abstain: f["abstain"] === true || d["abstain"] === true || (answer !== null && answer.includes("INSUFFICIENT_DATA")),
    answer,
    tags: arr(f["tags"]).filter((t): t is string => typeof t === "string"),
    count: num(f["count"]),
    sheetIds: [...matched, ...sheetIds.filter((id) => !matched.includes(id))],
    locations,
    askedTags,
    path,
    toolCalls: num(d["tool_calls"]) ?? turns.length,
    latency: num(first(d["latency_s"], d["latency"])),
    finalJson: typeof final === "string" ? final : JSON.stringify(final ?? {}),
    suggestions,
  };
}

/* ---------- Audio: 16 kHz mono PCM WAV ---------- */

export const WAV_RATE = 16_000;

export function encodeWav(samples: Float32Array, sampleRate = WAV_RATE): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const ascii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i));
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return buffer;
}

export function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Decodes a recording and re-renders it as 16 kHz mono PCM WAV, base64 encoded. */
export async function toWavBase64(blob: Blob): Promise<{ b64: string; seconds: number }> {
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(await blob.arrayBuffer());
    const frames = Math.max(1, Math.ceil(decoded.duration * WAV_RATE));
    const offline = new OfflineAudioContext(1, frames, WAV_RATE);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    return { b64: toBase64(encodeWav(rendered.getChannelData(0))), seconds: decoded.duration };
  } finally {
    void ctx.close();
  }
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
