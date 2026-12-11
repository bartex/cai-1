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

export const PROMPTS = [
  {
    label: "Isolation",
    question:
      "Locate 'PT-14087' in the plant. Find all valves directly connected to 'PT-14087' along process lines (excluding XXX placeholders) and return the connected valve tags.",
  },
  {
    label: "Multi-hop",
    question:
      "Locate 'MSIV-1402' and 'MSS-XSS-140' across the plant P&IDs. Trace the shortest process path between them and return the intermediate tagged symbols of class 'general'.",
  },
  {
    label: "Missing-tag trap",
    question:
      "Locate 'ACC PID 150-1' across the plant P&IDs. What is the exact relief pressure setpoint (psig) and orifice letter of 'ACC PID 150-1'? If not recorded in the graph, abstain.",
  },
  {
    label: "Cross-sheet trap",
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

async function request(path: string, init: RequestInit, signal: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, signal });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new ApiError("Could not reach the live model service. Check the connection and try again.");
  }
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
  request(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }, signal);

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
}));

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
export type ScanResult = {
  model: string | null;
  sheetId: string | null;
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
  const regions: ScanRegion[] = [];
  arr(d["scanned_regions"]).forEach((item, i) => {
    const r = rec(item);
    const p = rec(r["placement"]);
    const [x, y, w, h] = [p["x"], p["y"], p["w"], p["h"]].map(num);
    if (x == null || y == null || w == null || h == null || w <= 0 || h <= 0) return;
    regions.push({ id: str(first(r["tile_id"], r["id"])) ?? `T${i + 1}`, x, y, w, h });
  });
  const { dexpi_xml: _xml, tile_runs: _tiles, raw: _raw, ...rest } = d;
  return {
    model: str(d["model"]),
    sheetId: str(d["sheet_id"]),
    mode: str(d["mode"]),
    regions,
    tilesRead: num(d["tiles_read"]),
    askExpert: d["ask_expert"] === true,
    reviewCount: num(d["review_count"]) ?? objects.filter((o) => o.review).length,
    objects,
    connections,
    dexpiXml: str(d["dexpi_xml"]) ?? "",
    rawJson: JSON.stringify(rest, null, 2),
    latency: num(d["latency_s"]),
  };
}

export type ClassKind = "instrument" | "valve" | "equipment" | "offpage";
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

/** The XML as display lines, without the long schema attributes. */
export function xmlLines(xml: string): string[] {
  return xml
    .split("\n")
    .map((line) => line.replace(/ ComponentClassURI="[^"]*"/, "").replace(/ CoordinateSpace="[^"]*"/, "").trimEnd())
    .filter((line) => line.length > 0);
}

/** First and last display line of the element whose Extent equals this box. */
export function xmlBlockFor(lines: string[], box: Box): [number, number] | null {
  const needle = `MinX="${box[0]}" MinY="${box[1]}" MaxX="${box[2]}" MaxY="${box[3]}"`;
  const at = lines.findIndex((line) => line.includes(needle));
  if (at < 1) return null;
  return [at - 1, Math.min(lines.length - 1, at + 1)];
}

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
};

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
