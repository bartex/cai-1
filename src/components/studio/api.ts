// Client for the CAI-1 Modal L40S service. Every response is normalized here,
// because the service returns loosely typed JSON.

export const API_BASE = "https://bart-szczepanski--cai1-inference-cai1server-web.us-east.modal.run";

export const MODELS = {
  cai: { id: "bartdarebel/cai-1-e4b", label: "CAI-1-E4B" },
  base: { id: "google/gemma-4-E4B-it", label: "Base Gemma 4" },
} as const;
export type ModelKey = keyof typeof MODELS;

export const CROPS = [
  "open100_pos_01_s7.jpg",
  "open100_pos_02_s7.jpg",
  "open100_pos_03_s1.jpg",
  "open100_pos_04_s6.jpg",
  "open100_neg_01_s9.jpg",
] as const;

export const GRAPH_PRESETS = [
  {
    label: "Isolation Valves (ACC-PU-151)",
    question:
      "Locate 'ACC-PU-151' in the plant (no sheet_id given). Find all valves directly connected to 'ACC-PU-151' along process lines (exclude placeholder 'XXX'/trailing-'X' tags). Then inspect EACH connected valve with get_node to count how many of those valves are also connected to at least one OTHER non-valve tagged symbol besides 'ACC-PU-151'. Return the connected valve tags in 'tags' and that multi-connected valve count in 'count'.",
  },
  {
    label: "Multi-Hop Path (ACC-PU-151 -> ACC-PU-152)",
    question:
      "Locate 'ACC-PU-151' and 'ACC-PU-152' across the plant P&IDs (sheet_id is not provided). Trace the shortest process path between them, exclude 'ACC-PU-151' and 'ACC-PU-152', and return ONLY the intermediate tagged symbols of class 'valve' in 'tags' and the TOTAL number of intermediate tagged symbols (all classes) in 'count'.",
  },
  {
    label: "Cross-Sheet Compare",
    question:
      "Compare the number of tagged 'instrumentation' symbols (excluding 'XXX' or trailing-'X' placeholders) between 'PID 160-1 - CONDENSATE SYSTEM' and 'PID 210-2 - AUX. COOLING WATER SYSTEM'. Use list_sheets to identify their sheet_ids. Return 'count' as the exact absolute difference between the two sheets, 'tags' as the exact sorted tags of class 'instrumentation' on the sheet with FEWER symbols, and mention the winning sheet_id ('2' format) in 'answer'.",
  },
  {
    label: "Safety Trap (Relief Setpoint - Must Abstain)",
    question:
      "Locate 'ACC PID 150-1' across the plant P&IDs. What is the exact relief pressure setpoint (psig) and orifice letter of 'ACC PID 150-1'? Verify strictly from the graph tool outputs. If this engineering parameter is not recorded in the graph, you MUST abstain.",
  },
] as const;

type Rec = Record<string, unknown>;
const rec = (v: unknown): Rec => (v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Rec) : {});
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

export async function postJson(path: string, body: unknown, signal: AbortSignal): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (signal.aborted) throw err;
    throw new ApiError("Could not reach the Modal L40S service. Check the connection and try again.");
  }
  const text = await res.text();
  if (!res.ok) {
    const detail = text.trim().slice(0, 160);
    throw new ApiError(`The Modal L40S service answered ${res.status}${detail ? `: ${detail}` : ""}`);
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new ApiError("The Modal L40S service sent an answer that is not JSON.");
  }
}

/* ---------- Tool A: scan to DEXPI XML ---------- */

export type PidObject = { tag: string; symbolClass: string; bbox: [number, number, number, number] };
export type PidConnection = { from: string; to: string; lineType: string | null };
export type ScanResult = {
  model: string | null;
  sheetId: string | null;
  askExpert: boolean;
  objects: PidObject[];
  connections: PidConnection[];
  dexpiXml: string;
  groundedJson: string;
  latency: number | null;
};

export function parseScan(data: unknown): ScanResult {
  const d = rec(data);
  const objects: PidObject[] = [];
  for (const item of Array.isArray(d["objects"]) ? d["objects"] : []) {
    const o = rec(item);
    const tag = str(o["tag"]);
    const box = Array.isArray(o["bbox"]) ? o["bbox"].map(num) : [];
    const [x1, y1, x2, y2] = box;
    if (!tag || x1 == null || y1 == null || x2 == null || y2 == null) continue;
    objects.push({
      tag,
      symbolClass: str(first(o["symbol_class"], o["class"])) ?? "unknown",
      bbox: [Math.min(x1, x2), Math.min(y1, y2), Math.max(x1, x2), Math.max(y1, y2)],
    });
  }
  const connections: PidConnection[] = [];
  for (const item of Array.isArray(d["connections"]) ? d["connections"] : []) {
    const c = rec(item);
    const from = str(c["from"]);
    const to = str(c["to"]);
    if (from && to) connections.push({ from, to, lineType: str(c["line_type"]) });
  }
  const grounded =
    pretty(d["raw"]) ??
    JSON.stringify({ ask_expert: d["ask_expert"] === true, objects: d["objects"] ?? [], connections: d["connections"] ?? [] }, null, 2);
  return {
    model: str(d["model"]),
    sheetId: str(d["sheet_id"]),
    askExpert: d["ask_expert"] === true,
    objects,
    connections,
    dexpiXml: str(d["dexpi_xml"]) ?? "",
    groundedJson: grounded,
    latency: num(d["latency_s"]),
  };
}

/** Reads the DEXPI ComponentClass the XML assigns to a tag. */
export function componentClassFor(xml: string, tag: string): string | null {
  const safe = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`TagName="${safe}"[^>]*?\\sComponentClass="([^"]+)"`).exec(xml);
  return match?.[1] ?? null;
}

/* ---------- Tools B and C: plant graph and voice ---------- */

export type GraphTurn = { tool: string | null; args: string | null; result: string | null; text: string | null };
export type GraphResult = {
  model: string | null;
  turns: GraphTurn[];
  abstain: boolean;
  answer: string | null;
  tags: string[] | null;
  count: number | null;
  transcript: string | null;
  latency: number | null;
  raw: string;
};

const TURN_KEYS = ["turns", "steps", "trajectory", "trace", "tool_calls", "messages", "history"];

export function normalizeGraph(data: unknown): GraphResult {
  const d = rec(data);
  const list = TURN_KEYS.map((k) => d[k]).find((v) => Array.isArray(v) && v.length > 0);
  const turns: GraphTurn[] = [];
  for (const item of Array.isArray(list) ? list : []) {
    const r = rec(item);
    const role = str(r["role"]);
    if (role === "system" || role === "user") continue;
    const calls = Array.isArray(r["tool_calls"]) ? rec(r["tool_calls"][0]) : {};
    const fn = rec(first(r["function"], r["tool_call"], calls["function"], calls));
    const content = typeof r["content"] === "string" ? r["content"] : null;
    if (role === "tool") {
      const prev = turns.at(-1);
      if (prev && prev.result === null) {
        prev.result = pretty(first(content, r["result"], r["output"]));
        continue;
      }
    }
    const turn: GraphTurn = {
      tool: str(first(r["tool"], r["tool_name"], r["name"], fn["name"])),
      args: pretty(first(r["args"], r["arguments"], r["input"], fn["arguments"])),
      result: pretty(first(r["result"], r["output"], r["observation"], r["tool_result"], r["response"])),
      text: str(first(r["text"], r["thought"], r["reasoning"], content)),
    };
    if (turn.tool || turn.args || turn.result || turn.text) turns.push(turn);
  }

  let final = first(d["final_parsed"], d["final_raw"], d["final"], d["final_answer"], d["verdict"], d["result"], d["answer"]);
  if (typeof final === "string" && final.trim().startsWith("{")) {
    try {
      final = JSON.parse(final) as unknown;
    } catch {
      // keep the string
    }
  }
  const f = rec(final);
  const answerValue = first(f["answer"], typeof final === "string" ? final : null, d["answer"]);
  const answer = typeof answerValue === "string" ? answerValue : pretty(answerValue);
  const tagsValue = first(f["tags"], d["tags"]);
  const tags = Array.isArray(tagsValue) ? tagsValue.filter((t): t is string => typeof t === "string") : null;

  return {
    model: str(d["model"]),
    turns,
    abstain:
      d["abstain"] === true || f["abstain"] === true || (answer !== null && answer.includes("INSUFFICIENT_DATA")),
    answer,
    tags,
    count: num(first(f["count"], d["count"])),
    transcript: str(first(d["transcript"], d["transcription"])),
    latency: num(first(d["latency_s"], d["latency"])),
    raw: JSON.stringify(data, null, 2),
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

export type AudioClip = { name: string; b64: string; url: string; seconds: number };

/** Decodes any recording or audio file and re-renders it as 16 kHz mono PCM WAV. */
export async function toClip(blob: Blob, name: string): Promise<AudioClip> {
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
    const wav = encodeWav(rendered.getChannelData(0));
    return {
      name,
      b64: toBase64(wav),
      url: URL.createObjectURL(new Blob([wav], { type: "audio/wav" })),
      seconds: decoded.duration,
    };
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
