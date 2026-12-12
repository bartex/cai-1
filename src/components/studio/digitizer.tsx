import { ChevronDown, Hand, Minus, MousePointer2, Plus, SquareDashedMousePointer, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import {
  WARM_FAILED,
  WARM_WAIT_TIP,
  markGpuReady,
  setRequestPending,
  startWarmup,
  useGpuStatus,
  useSeconds,
  useWarm,
  warmingText,
} from "@/lib/gpu-status";
import { SheetImage } from "@/components/sheet-view";
import { XmlView } from "@/components/xml-view";
import { InfoButton } from "@/components/info";
import { Connector, type Rect } from "./connector";
import {
  ApiError,
  CLASS_COLOR,
  CLASS_KINDS,
  CLASS_LABEL,
  CLASS_PLURAL,
  REVIEW_COLOR,
  boxColor,
  FALLBACK_SHEETS,
  MODELS,
  OPEN100_CREDIT,
  classKind,
  downloadBlob,
  getJson,
  mergeScans,
  modelLabel,
  neighbours,
  parseScan,
  parseSheets,
  postJson,
  splitCrop,
  xmlBlockFor,
  xmlLines,
  type Box,
  type ClassKind,
  type ModelKey,
  type PidObject,
  type ScannedRegion,
  type ScanResult,
  type SheetInfo,
} from "./api";
import { SAMPLE_SHEET7 } from "./sample-data";
import { usePanZoom } from "./use-pan-zoom";

type Source =
  | { kind: "sheet"; id: string }
  | { kind: "upload"; name: string; dataUrl: string; w: number; h: number };
type Run = { scan: ScanResult; live: boolean };
type Tab = "topology" | "xml" | "json";

const CARD = "pointer-events-auto rounded-lg border border-hairline bg-card shadow-sm";
const TIMEOUT_MS = 240_000;
const MAX_SIDE = 2000;
type Draft = { x0: number; y0: number; x1: number; y1: number };
type Tool = "select" | "pan" | "crop";
type Filter = "all" | ClassKind | "review";
type Zone = { x: number; y: number; w: number; h: number };
const WHOLE: Zone[] = [{ x: 0, y: 0, w: 1, h: 1 }];
const zoneOf = (b: Box): Zone => ({ x: b[0] / 1000, y: b[1] / 1000, w: (b[2] - b[0]) / 1000, h: (b[3] - b[1]) / 1000 });
const matches = (o: PidObject, filter: Filter) =>
  filter === "all" || (filter === "review" ? o.review : classKind(o.symbolClass) === filter);
const STATUS_DOT = { verified: "bg-cypress", review: "bg-amber", abstain: "bg-slate" } as const;
const BRACKET = "bracket-pulse absolute size-3.5 border-cypress";

type Frame = { id: string; zone: Zone };
/** Usual seconds for one window, per model; the active frame moves on at this pace. */
const WINDOW_SECONDS: Record<ModelKey, number> = { e4b: 15, "26b": 17 };
const SHEET_SECONDS = 50;
const UPLOAD_SECONDS = 25;
const FINDINGS_KEY = "cai1.findings";

/**
 * Optical scan while a read is in flight: every window is a dashed frame, the rest of the
 * sheet dims to 70%, and the window being read gets the sweep and pulsing corner brackets.
 */
function ScanOverlay({ frames, active }: { frames: Frame[]; active: number }) {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <mask id="scan-veil">
            <rect width={1000} height={1000} fill="white" />
            {frames.map((f) => (
              <rect key={f.id} x={f.zone.x * 1000} y={f.zone.y * 1000} width={f.zone.w * 1000} height={f.zone.h * 1000} fill="black" />
            ))}
          </mask>
        </defs>
        <rect width={1000} height={1000} fill="var(--paper)" opacity={0.3} mask="url(#scan-veil)" />
      </svg>
      {frames.map((f, i) => {
        const on = i === active;
        return (
          <div
            key={f.id}
            data-testid="scan-frame"
            data-state={on ? "reading" : "queued"}
            className={cn("absolute overflow-hidden border border-dashed", on ? "border-cypress" : "border-slate/60")}
            style={{ left: `${f.zone.x * 100}%`, top: `${f.zone.y * 100}%`, width: `${f.zone.w * 100}%`, height: `${f.zone.h * 100}%` }}
          >
            {on ? (
              <>
                <span className="scan-sweep absolute inset-x-0" />
                <span className={cn(BRACKET, "left-0 top-0 border-l-2 border-t-2")} />
                <span className={cn(BRACKET, "right-0 top-0 border-r-2 border-t-2")} />
                <span className={cn(BRACKET, "bottom-0 left-0 border-b-2 border-l-2")} />
                <span className={cn(BRACKET, "bottom-0 right-0 border-b-2 border-r-2")} />
              </>
            ) : null}
            <span
              className={cn(
                "absolute left-1 top-1 whitespace-nowrap rounded-sm px-1 font-mono text-[9.5px] leading-[1.7]",
                on ? "bg-cypress font-medium text-primary-foreground" : "bg-card/90 text-ink-muted",
              )}
            >
              {f.id} · {on ? "reading" : "queued"}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** What a read window reported: tags found, the output limit, or ask_expert. */
function regionMark(r: ScannedRegion): { text: string; color: string; label: string } {
  if (r.truncated) return { text: `${r.id} · output limit`, color: "var(--amber)", label: "border-amber-line bg-amber-tint text-amber" };
  if (r.askExpert) return { text: `${r.id} · ask_expert`, color: "var(--slate)", label: "border-hairline bg-card text-slate" };
  return {
    text: r.objectCount === null ? `Scanned zone ${r.id}` : `${r.id} · ${r.objectCount} ${r.objectCount === 1 ? "tag" : "tags"}`,
    color: "var(--cypress)",
    label: "border-cypress-line bg-card text-cypress",
  };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Loads a PNG or JPG, scales it down if it is very large, and returns it on a white ground. */
function readImage(file: File): Promise<{ dataUrl: string; w: number; h: number }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no canvas"));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      resolve({ dataUrl: canvas.toDataURL("image/jpeg", 0.92), w, h });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    img.src = url;
  });
}

export function Digitizer({ model }: { model: ModelKey }) {
  const gpu = useGpuStatus();
  const [sheets, setSheets] = useState<SheetInfo[]>(FALLBACK_SHEETS);
  const [source, setSource] = useState<Source>({ kind: "sheet", id: "7" });
  const [upload, setUpload] = useState<Extract<Source, { kind: "upload" }> | null>(null);
  const [runs, setRuns] = useState<Record<string, Run>>(() => ({ "e4b:7": { scan: parseScan(SAMPLE_SHEET7), live: false } }));
  // A crop box the visitor drew: `draft` while dragging (drawing units), `region` once released (0 to 1000 grid).
  const [draft, setDraft] = useState<Draft | null>(null);
  const [region, setRegion] = useState<Box | null>(null);
  const drawing = useRef(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [tab, setTab] = useState<Tab>("topology");
  const [tool, setTool] = useState<Tool>("select");
  const [space, setSpace] = useState(false);
  const [running, setRunning] = useState<number | null>(null);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [usual, setUsual] = useState(SHEET_SECONDS);
  // What the last failed run asked for, so the error card can offer a manual Retry.
  const [retry, setRetry] = useState<{ crop: Box | null } | null>(null);
  const [findingsOpen, setFindingsOpen] = useState(false);
  const warm = useWarm();
  const [part, setPart] = useState<[number, number] | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setErrorText] = useState<string | null>(null);
  const setError = (text: string | null) => {
    setErrorText(text);
    setRetry(null);
  };
  const [copied, setCopied] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // The live sheet list replaces the saved one when the service answers.
  useEffect(() => {
    const controller = new AbortController();
    getJson("/api/sheets", controller.signal).then(
      (data) => {
        const live = parseSheets(data).sheets;
        if (live.length > 0) setSheets(live);
      },
      () => undefined,
    );
    return () => controller.abort();
  }, []);
  useEffect(() => () => abort.current?.abort(), []);
  // The findings toggle remembers its state between reads and visits.
  useEffect(() => {
    try {
      setFindingsOpen(window.localStorage.getItem(FINDINGS_KEY) === "open");
    } catch {
      // storage is unavailable: stay collapsed
    }
  }, []);
  const toggleFindings = () => {
    const next = !findingsOpen;
    setFindingsOpen(next);
    try {
      window.localStorage.setItem(FINDINGS_KEY, next ? "open" : "closed");
    } catch {
      // not remembered without storage
    }
  };
  useEffect(() => {
    if (running === null) return;
    const id = window.setInterval(() => setElapsed((Date.now() - running) / 1000), 100);
    return () => window.clearInterval(id);
  }, [running]);

  // Space held is a temporary Hand; Escape goes back to Select.
  useEffect(() => {
    const busyWith = (t: EventTarget | null) =>
      t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(t.tagName));
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !busyWith(e.target)) {
        e.preventDefault();
        setSpace(true);
      }
      if (e.key === "Escape") {
        setTool("select");
        setDraft(null);
        setRegion(null);
        drawing.current = false;
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpace(false);
    };
    const blur = () => setSpace(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  const info = source.kind === "sheet" ? (sheets.find((s) => s.id === source.id) ?? null) : null;
  const key = `${model}:${source.kind === "sheet" ? source.id : "upload"}`;
  const run = runs[key];
  const active = MODELS[model];
  const scan = run?.scan;
  const busy = running !== null;
  useEffect(() => {
    setRequestPending(busy);
    return () => setRequestPending(false);
  }, [busy]);
  // CAI-1-26B-A4B starts on demand: nothing can be sent until its warm-up reports ready.
  const blocked = model === "26b" && warm.state !== "ready";
  const warmFailed = blocked && warm.state === "failed";
  const warmSeconds = useSeconds(warm.startedAt, blocked && warm.state === "warming");
  const waitTip = blocked ? WARM_WAIT_TIP : undefined;
  const canRegion = source.kind === "sheet";
  const hand = space || tool === "pan";
  const cropping = tool === "crop" && !space && canRegion && !busy;
  const selecting = !hand && tool === "select";

  const content = useMemo(() => {
    const ratio = source.kind === "upload" ? source.h / source.w : info ? info.height / info.width : 0.667;
    return { w: 1000, h: 1000 * ratio };
  }, [source, info]);
  // Fit centres the drawing in the free area between the tool strip, the inspector and the two card stacks.
  const pz = usePanZoom(
    content,
    (width) => {
      const t = (topRef.current?.offsetHeight ?? 110) + 24;
      // Room below for the OPEN100 caption that hangs under the drawing (it wraps on phones).
      const b = (bottomRef.current?.offsetHeight ?? 190) + 24 + (width >= 640 ? 22 : 44);
      return width >= 1024 ? { l: 64, r: 364, t, b } : width >= 640 ? { l: 64, r: 12, t, b } : { l: 12, r: 12, t, b };
    },
    hand,
  );
  // When the summary card or the run bar changes height, an untouched view fits again into the room left.
  const { refit } = pz;
  useEffect(() => {
    const ro = new ResizeObserver(() => refit());
    for (const el of [topRef.current, bottomRef.current]) if (el) ro.observe(el);
    return () => ro.disconnect();
  }, [refit]);
  const ky = content.h / 1000; // boxes arrive in a 0 to 1000 grid on both axes

  const lines = useMemo(() => (scan ? xmlLines(scan.dexpiXml) : []), [scan]);
  const blocks = useMemo(() => (scan ? scan.objects.map((o) => xmlBlockFor(lines, o.bbox)) : []), [scan, lines]);
  const objects = scan?.objects ?? [];
  const focus = hovered ?? selected;
  const focusObj = focus === null ? undefined : objects[focus];
  const linked = focusObj && scan ? neighbours(focusObj.tag, scan.connections) : [];
  const selectedObj = selected === null ? undefined : objects[selected];
  const selectedLinks = selectedObj && scan ? neighbours(selectedObj.tag, scan.connections) : [];
  const tagIndex = new Map<string, number>();
  objects.forEach((o, i) => {
    if (!tagIndex.has(o.tag)) tagIndex.set(o.tag, i);
  });
  const rectOf = (o: PidObject): Rect => ({ x: o.bbox[0], y: o.bbox[1] * ky, w: o.bbox[2] - o.bbox[0], h: (o.bbox[3] - o.bbox[1]) * ky });
  const filters: [Filter, string, number][] = [
    ["all", "All", objects.length],
    ...CLASS_KINDS.map((kind): [Filter, string, number] => [kind, CLASS_PLURAL[kind], objects.filter((o) => classKind(o.symbolClass) === kind).length]),
  ];
  const reviewCount = objects.filter((o) => o.review).length;
  if (reviewCount > 0) filters.push(["review", "Review", reviewCount]);

  const pick = (next: Source) => {
    if (busy) return;
    setSource(next);
    setError(null);
    setHovered(null);
    setDraft(null);
    setRegion(null);
    setFilter("all");
    if (next.kind === "upload") setTool((t) => (t === "crop" ? "select" : t));
    setSelected(null);
  };
  // Another model has its own reads, so the selection starts over.
  const lastModel = useRef(model);
  useEffect(() => {
    if (lastModel.current === model) return;
    lastModel.current = model;
    setSelected(null);
    setHovered(null);
    setFilter("all");
  }, [model]);

  const select = (i: number, scroll: boolean) => {
    setSelected(i);
    if (!scroll) return;
    const row = listRef.current?.querySelector<HTMLElement>(`[data-row="${i}"]`);
    if (row && listRef.current) listRef.current.scrollTo({ top: Math.max(0, row.offsetTop - 60), behavior: "smooth" });
  };
  /** Selects a connected tag and brings its box to the middle of the canvas. */
  const jumpTo = (tag: string) => {
    const i = tagIndex.get(tag);
    const o = i === undefined ? undefined : objects[i];
    if (i === undefined || !o) return;
    if (!matches(o, filter)) setFilter("all");
    select(i, true);
    const r = rectOf(o);
    pz.panTo(r.x + r.w / 2, r.y + r.h / 2);
  };

  const addFile = async (file: File | undefined) => {
    if (!file || busy) return;
    if (!/^image\/(png|jpe?g)$/.test(file.type)) {
      setError("Choose a PNG or JPG drawing.");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError("That file is over 15 MB. Choose a smaller drawing.");
      return;
    }
    try {
      const img = await readImage(file);
      const next = { kind: "upload" as const, name: file.name, ...img };
      setUpload(next);
      setRuns((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !k.endsWith(":upload"))));
      setDraft(null);
      setRegion(null);
      setSource(next);
      setTool((t) => (t === "crop" ? "select" : t));
      setFilter("all");
      setSelected(null);
      setHovered(null);
      setError(null);
    } catch {
      setError("That drawing could not be opened. Try another PNG or JPG.");
    }
  };

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDropping(false);
    void addFile(e.dataTransfer.files[0]);
  };

  const start = async (crop: Box | null = null) => {
    if (busy || blocked) return;
    // A large box is read as a grid of smaller ones, because small regions read reliably.
    const boxes: (Box | null)[] | null = crop && source.kind === "sheet" ? splitCrop(crop) : [null];
    if (!boxes) {
      setError("That box needs more than 6 region reads. Draw a smaller box.");
      return;
    }
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    let timer = 0;
    setError(null);
    setElapsed(0);
    setRunning(Date.now());
    const cropped = boxes[0] !== null;
    setUsual(cropped ? boxes.length * WINDOW_SECONDS[model] : source.kind === "upload" ? UPLOAD_SECONDS : SHEET_SECONDS);
    try {
      const parts: ScanResult[] = [];
      for (const [i, box] of boxes.entries()) {
        // A sheet read shows every window the service will read; a region or an upload is one frame.
        const windows = info?.windows ?? [];
        setFrames(
          box
            ? [{ id: `R${i + 1}`, zone: zoneOf(box) }]
            : source.kind === "sheet" && windows.length > 0
              ? windows.map((w, n) => ({ id: `T${n + 1}`, zone: w }))
              : [{ id: source.kind === "upload" ? "Drawing" : "T1", zone: WHOLE[0] ?? { x: 0, y: 0, w: 1, h: 1 } }],
        );
        setPart(boxes.length > 1 ? [i + 1, boxes.length] : null);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, TIMEOUT_MS);
        const body =
          source.kind === "sheet"
            ? { model: active.id, sheet_id: source.id, ...(box ? { crop_box: box } : {}) }
            : { model: active.id, image_url: source.dataUrl };
        parts.push(parseScan(await postJson("/api/pid/analyze", body, controller.signal)));
        markGpuReady();
      }
      const next = mergeScans(parts);
      setRuns((prev) => ({ ...prev, [key]: { scan: next, live: true } }));
      setSelected(null);
      setFilter("all");
      setHovered(null);
      setDraft(null);
      setRegion(null);
    } catch (err) {
      const text = timedOut
        ? "No answer within 4 minutes."
        : controller.signal.aborted
          ? null
          : err instanceof ApiError
            ? err.message
            : "The run failed unexpectedly.";
      if (text) {
        setErrorText(text);
        setRetry({ crop });
      }
    } finally {
      window.clearTimeout(timer);
      setRunning(null);
      setPart(null);
    }
  };

  const copyXml = () => {
    if (!scan?.dexpiXml) return;
    navigator.clipboard.writeText(scan.dexpiXml).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => setCopied(false),
    );
  };

  const code = info?.code ?? "UPLOADED P&ID";
  const { x, y, k } = pz.view;

  // Crop: drag a dashed box over the drawing; nothing pans and nothing is selected.
  const point = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [clamp((e.clientX - r.left - x) / k, 0, content.w), clamp((e.clientY - r.top - y) / k, 0, content.h)];
  };
  const endRegion = (e: PointerEvent<HTMLDivElement>) => {
    if (!drawing.current || !draft) return;
    drawing.current = false;
    const [px, py] = point(e);
    const box: Box = [
      Math.round(Math.min(draft.x0, px)),
      Math.round(Math.min(draft.y0, py) / ky),
      Math.round(Math.max(draft.x0, px)),
      Math.round(Math.max(draft.y0, py) / ky),
    ];
    setDraft(null);
    setRegion(box[2] - box[0] >= 15 && box[3] - box[1] >= 15 ? box : null);
  };
  const regionHandlers = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const [px, py] = point(e);
      drawing.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setRegion(null);
      setError(null);
      setDraft({ x0: px, y0: py, x1: px, y1: py });
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (!drawing.current) return;
      const [px, py] = point(e);
      setDraft((d) => (d ? { ...d, x1: px, y1: py } : d));
    },
    onPointerUp: endRegion,
    onPointerCancel: endRegion,
  };
  // The crop box as fractions of the drawing, while dragging or once released.
  const crop = draft
    ? {
        x: Math.min(draft.x0, draft.x1) / content.w,
        y: Math.min(draft.y0, draft.y1) / content.h,
        w: Math.abs(draft.x1 - draft.x0) / content.w,
        h: Math.abs(draft.y1 - draft.y0) / content.h,
      }
    : region
      ? zoneOf(region)
      : null;
  const reads = region ? (splitCrop(region)?.length ?? null) : 1;

  const iconBtn = (on: boolean) =>
    cn(
      "flex size-8 items-center justify-center rounded-md text-ink transition-colors duration-200 hover:bg-band",
      on && "bg-cypress-tint text-cypress",
    );
  const toolButtons = (
    <>
      <button type="button" aria-pressed={tool === "select"} aria-label="Select" title="Select: click a box (Esc)" onClick={() => setTool("select")} className={iconBtn(tool === "select")}>
        <MousePointer2 className="size-4" />
      </button>
      <button type="button" aria-pressed={tool === "pan"} aria-label="Hand" title="Hand: drag to move the drawing (hold Space)" onClick={() => setTool("pan")} className={iconBtn(tool === "pan")}>
        <Hand className="size-4" />
      </button>
      <button
        type="button"
        aria-pressed={tool === "crop"}
        aria-label="Crop"
        title={canRegion ? "Crop: drag a box to read that region" : "Crop works on the 12 OPEN100 sheets"}
        disabled={!canRegion}
        onClick={() => setTool("crop")}
        className={cn(iconBtn(tool === "crop"), "disabled:opacity-40")}
      >
        <SquareDashedMousePointer className="size-4" />
      </button>
    </>
  );

  const summary = scan?.summary;
  const empty = scan !== undefined && objects.length === 0;
  const emptyNote = !empty
    ? null
    : scan.mode === "region"
      ? "No legible tags in this region (ask_expert: true). Draw a tighter box around 3 to 6 tagged symbols."
      : source.kind === "upload"
        ? "No legible tags on this drawing (ask_expert: true)."
        : "No legible tags in the zones read on this sheet (ask_expert: true). Use Crop to inspect an area.";
  const timing = run?.live ? (scan?.latency == null ? "live" : `${scan.latency.toFixed(1)} s`) : "saved read";
  const stepNo = Math.floor(elapsed / 2.4) % 3;
  const activeFrame = frames.length > 0 ? Math.floor(elapsed / WINDOW_SECONDS[model]) % frames.length : 0;
  const steps = ["Cropping high-res region", `Running ${active.label} vision`, "Building ISO 15926 DEXPI XML"];

  return (
    <div className="pb-[72px] lg:relative lg:h-full lg:pb-0">
      <div
        className="relative h-[74dvh] min-h-[560px] lg:absolute lg:inset-0 lg:h-auto lg:min-h-0"
        onDragOver={(e) => {
          e.preventDefault();
          setDropping(true);
        }}
        onDragLeave={() => setDropping(false)}
        onDrop={onDrop}
      >
        {/* Canvas */}
        <div
          ref={pz.ref}
          {...(cropping ? regionHandlers : pz.handlers)}
          data-tool={hand ? "pan" : tool}
          className={cn(
            "absolute inset-0 touch-none select-none overflow-hidden bg-paper",
            cropping ? "cursor-crosshair" : hand ? (pz.dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default",
          )}
          aria-label={`Drawing canvas: ${code}`}
        >
          <div
            className="absolute left-0 top-0 origin-top-left bg-card ring-1 ring-hairline"
            style={{ width: content.w * k, height: content.h * k, transform: `translate(${x}px, ${y}px)` }}
          >
            {source.kind === "upload" ? (
              <img src={source.dataUrl} alt={`Uploaded drawing ${source.name}`} draggable={false} className="absolute inset-0 size-full" />
            ) : (
              <SheetImage id={source.id} alt={`${code} original drawing`} />
            )}
            {scan ? (
              <svg viewBox={`0 0 1000 ${content.h}`} className="absolute inset-0 size-full overflow-visible">
                {busy
                  ? null
                  : scan.regions.map((r) => {
                      const [rx, ry, rw, rh] = [r.x * 1000, r.y * content.h, r.w * 1000, r.h * content.h];
                      const c = Math.min(14, rw / 3, rh / 3);
                      const { color } = regionMark(r);
                      return (
                        <g key={r.id} pointerEvents="none">
                          <rect x={rx} y={ry} width={rw} height={rh} fill="none" stroke="var(--slate)" strokeOpacity={0.45} strokeWidth={1} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
                          <path
                            d={`M${rx} ${ry + c}V${ry}H${rx + c}M${rx + rw - c} ${ry}H${rx + rw}V${ry + c}M${rx + rw} ${ry + rh - c}V${ry + rh}H${rx + rw - c}M${rx + c} ${ry + rh}H${rx}V${ry + rh - c}`}
                            fill="none"
                            stroke={color}
                            strokeWidth={2}
                            vectorEffect="non-scaling-stroke"
                          />
                        </g>
                      );
                    })}
                {/* Connections stay hidden; only the hovered or selected tag shows its curved links. */}
                {focusObj
                  ? linked.map((tag) => {
                      const i = tagIndex.get(tag);
                      const to = i === undefined ? undefined : objects[i];
                      return to && to !== focusObj ? (
                        <Connector key={tag} a={rectOf(focusObj)} b={rectOf(to)} color={boxColor(focusObj)} px={1 / k} />
                      ) : null;
                    })
                  : null}
                {objects.map((o, i) => {
                  const on = i === focus;
                  const near = focusObj !== undefined && linked.includes(o.tag);
                  const tone = boxColor(o);
                  const r = rectOf(o);
                  return (
                    <rect
                      key={i}
                      data-box={o.tag}
                      x={r.x}
                      y={r.y}
                      width={r.w}
                      height={r.h}
                      fill={tone}
                      fillOpacity={on ? 0.2 : 0.12}
                      stroke={tone}
                      strokeWidth={on || near ? 2.5 : 2}
                      opacity={!matches(o, filter) ? 0.15 : focusObj !== undefined && !on && !near ? 0.4 : 1}
                      {...(o.review ? { strokeDasharray: "5 3" } : {})}
                      vectorEffect="non-scaling-stroke"
                      style={{ pointerEvents: selecting ? "all" : "none", cursor: "pointer", transition: "opacity 0.2s" }}
                      onPointerEnter={() => setHovered(i)}
                      onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
                      onClick={() => select(i, true)}
                    >
                      <title>{o.tag}</title>
                    </rect>
                  );
                })}
              </svg>
            ) : null}
            {busy
              ? null
              : scan?.regions.map((r) => {
                  const mark = regionMark(r);
                  return (
                    <span
                      key={r.id}
                      data-testid="zone-label"
                      className={cn(
                        "pointer-events-none absolute translate-x-1 translate-y-1 whitespace-nowrap rounded-sm border px-1 font-mono text-[9.5px] leading-[1.6]",
                        mark.label,
                      )}
                      style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%` }}
                    >
                      {mark.text}
                    </span>
                  );
                })}
            {canRegion ? (
              <p className="pointer-events-none absolute left-0 top-full mt-1.5 w-full font-mono text-[10px] leading-snug text-ink-muted sm:whitespace-nowrap">
                {OPEN100_CREDIT}
              </p>
            ) : null}
            {busy ? <ScanOverlay frames={frames} active={activeFrame} /> : null}
            {crop && !busy ? (
              <>
                <div
                  className="pointer-events-none absolute border-[1.5px] border-dashed border-cypress bg-cypress/5"
                  style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                />
                {region ? (
                  <div
                    className="absolute flex -translate-x-full items-center gap-1 pt-1.5"
                    style={{ left: `${(crop.x + crop.w) * 100}%`, top: `${(crop.y + crop.h) * 100}%` }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void start(region)}
                      disabled={blocked}
                      title={waitTip}
                      className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md bg-cypress px-3 text-[12.5px] font-medium text-primary-foreground shadow-sm transition-colors duration-200 hover:bg-cypress-hover disabled:opacity-60"
                    >
                      {reads === null ? "Box too large" : reads > 1 ? `Read region in ${reads} parts` : "Read selected region"}
                      <span aria-hidden="true">▸</span>
                    </button>
                    <button
                      type="button"
                      aria-label="Clear the selected region"
                      onClick={() => setRegion(null)}
                      className="flex size-8 items-center justify-center rounded-md border border-hairline bg-card text-ink shadow-sm transition-colors duration-200 hover:bg-band"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : null}
              </>
            ) : null}
            {focusObj && !busy ? (
              <span
                data-testid="tag-pill"
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-ink shadow-sm"
                style={{
                  borderColor: boxColor(focusObj),
                  left: `${(focusObj.bbox[0] + focusObj.bbox[2]) / 20}%`,
                  top: `calc(${focusObj.bbox[1] / 10}% - 6px)`,
                }}
              >
                {focusObj.tag}
              </span>
            ) : null}
          </div>
        </div>
        {dropping ? (
          <div className="pointer-events-none absolute inset-3 z-10 flex items-center justify-center rounded-xl border-2 border-dashed border-cypress bg-cypress-tint/80 text-[15px] font-medium text-cypress">
            Drop a PNG or JPG drawing to read it
          </div>
        ) : null}

        {/* Left: the three exclusive tools (a row under the canvas on phones) */}
        <div className={cn(CARD, "absolute left-3 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-0.5 p-1 sm:flex")} role="group" aria-label="Canvas tools">
          {toolButtons}
        </div>

        {/* Top: sheet pill with zoom and filters, then the result summary */}
        <div ref={topRef} className="pointer-events-none absolute inset-x-3 top-3 flex flex-col items-start gap-2 lg:right-[364px]">
          <div className="flex max-w-full flex-wrap items-start gap-2">
            <div className={cn(CARD, "flex min-w-0 max-w-full items-center gap-x-3 px-3 py-2")}>
              <p className="flex min-w-0 items-baseline gap-2.5">
                <span className="shrink-0 whitespace-nowrap text-[14px] font-bold text-ink">{code}</span>
                <span className="hidden truncate font-mono text-[11px] text-ink-muted sm:inline">
                  {info ? `${info.number} · ${info.title}` : source.kind === "upload" ? source.name : ""}
                </span>
              </p>
              <div className="flex shrink-0 items-center rounded-md border border-hairline font-mono text-[11px] text-ink">
                <button type="button" onClick={() => pz.zoomBy(1 / 1.25)} aria-label="Zoom out" className="flex h-7 w-8 items-center justify-center hover:bg-band">
                  <Minus className="size-3.5" />
                </button>
                <span data-testid="zoom" className="w-12 border-x border-hairline text-center tabular-nums leading-7">{pz.percent}%</span>
                <button type="button" onClick={() => pz.zoomBy(1.25)} aria-label="Zoom in" className="flex h-7 w-8 items-center justify-center hover:bg-band">
                  <Plus className="size-3.5" />
                </button>
                <button type="button" onClick={pz.fit} className="h-7 border-l border-hairline px-2.5 hover:bg-band">
                  Fit
                </button>
              </div>
            </div>
            {scan ? (
              <div className={cn(CARD, "relative min-w-0 max-w-full overflow-hidden")}>
              <div data-testid="filters" className="flex items-center gap-1 overflow-x-auto p-1" role="group" aria-label="Show classes">
                {filters.map(([value, label, n]) => {
                  const on = filter === value;
                  const tone = value === "all" ? null : value === "review" ? REVIEW_COLOR : CLASS_COLOR[value];
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setFilter(value)}
                      className={cn(
                        "inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 font-mono text-[10.5px] transition-colors duration-200",
                        on ? "bg-ink text-primary-foreground" : "text-ink hover:bg-band",
                        n === 0 && !on && "text-ink-muted",
                      )}
                    >
                      {tone ? <span className="size-2 rounded-[2px]" style={{ background: tone }} aria-hidden="true" /> : null}
                      {label} <span className="tabular-nums">{n}</span>
                    </button>
                  );
                })}
                {/* Room after the last pill, so Off-page scrolls clear of the fade. */}
                <span className="w-7 shrink-0 sm:hidden" aria-hidden="true" />
              </div>
              {/* Phones: the row scrolls sideways, and the fade says there is more to the right. */}
              <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-card to-transparent sm:hidden" />
              </div>
            ) : null}
          </div>

          <div className={cn(CARD, "max-w-full px-3 py-2.5 sm:max-w-[760px]")} data-testid="summary">
            {summary && scan ? (
              <>
                <button
                  type="button"
                  aria-expanded={summaryOpen}
                  onClick={() => setSummaryOpen((o) => !o)}
                  className="flex w-full items-center gap-2 font-mono text-[11.5px] text-ink sm:hidden"
                >
                  <span className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[summary.status])} aria-hidden="true" />
                  <span className="min-w-0 truncate tabular-nums">
                    {summary.totalTags} tags · {summary.reviewTags} review · {timing}
                  </span>
                  <ChevronDown className={cn("ml-auto size-3.5 shrink-0 transition-transform duration-200", summaryOpen && "rotate-180")} aria-hidden="true" />
                </button>
                <div className={cn(summaryOpen ? "mt-2 block" : "hidden", "sm:mt-0 sm:block")}>
                  <p className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-ink-muted">
                      <span className={cn("size-2 rounded-full", STATUS_DOT[summary.status])} aria-hidden="true" />
                      {summary.status === "verified" ? "Read" : summary.status === "review" ? "Read · needs review" : "Abstained"}
                    </span>
                    <span className="min-w-0 text-[15px] font-medium leading-snug text-ink">{summary.headline}</span>
                  </p>
                  <ul className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[10.5px] text-ink-muted">
                    {CLASS_KINDS.filter((kind) => summary.counts[kind] > 0).map((kind) => (
                      <li
                        key={kind}
                        className="whitespace-nowrap rounded border px-1.5 py-0.5 font-medium"
                        style={{ color: CLASS_COLOR[kind], borderColor: `color-mix(in oklab, ${CLASS_COLOR[kind]} 35%, transparent)` }}
                      >
                        {CLASS_PLURAL[kind]} {summary.counts[kind]}
                      </li>
                    ))}
                    <li className="whitespace-nowrap">
                      {summary.totalConnections} {summary.totalConnections === 1 ? "connection" : "connections"}
                    </li>
                    <li className={cn("whitespace-nowrap", summary.dexpiValid ? "text-cypress" : "text-amber")}>
                      DEXPI XML {summary.dexpiValid ? "well formed" : "invalid"}
                    </li>
                    <li className="whitespace-nowrap tabular-nums">{timing}</li>
                    <li className={cn("whitespace-nowrap font-medium", scan.model === MODELS["26b"].id ? "text-navy" : "text-cypress")}>
                      {modelLabel(scan.model)}
                    </li>
                  </ul>
                  {emptyNote ? <p className="mt-2 text-[13px] leading-snug text-amber">{emptyNote}</p> : null}
                  {summary.findings.length > 0 ? (
                    <div className="mt-2">
                      <button
                        type="button"
                        aria-expanded={findingsOpen}
                        onClick={toggleFindings}
                        className="font-mono text-[11px] text-ink underline-offset-2 hover:underline"
                      >
                        {summary.findings.length} {summary.findings.length === 1 ? "finding" : "findings"}{" "}
                        <span aria-hidden="true">{findingsOpen ? "▴" : "▾"}</span>
                      </button>
                      {findingsOpen ? (
                        <ul data-testid="findings" className="mt-1.5 max-h-[30dvh] list-disc space-y-0.5 overflow-y-auto pl-4 text-[13px] leading-snug text-ink-muted">
                          {summary.findings.map((f, i) => (
                            <li key={i}>{f}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </>
            ) : (
              <p className="text-[13px] leading-snug text-ink-muted">
                Not read by {active.label} yet. Press {source.kind === "upload" ? "Analyze uploaded P&ID" : "Read sheet"}
                {canRegion ? ", or drag a box with the Crop tool" : ""}.
              </p>
            )}
          </div>
        </div>

        {/* Bottom: credit, run bar and filmstrip */}
        <div ref={bottomRef} className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-start gap-2 lg:right-[364px]">
          <div className={cn(CARD, "max-w-full px-2 py-2 pr-4")}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button
                type="button"
                onClick={() => void start(region)}
                disabled={busy || blocked}
                title={waitTip}
                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md bg-cypress px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-200 hover:bg-cypress-hover disabled:opacity-60"
              >
                {busy ? "Reading" : region ? "Read selected region" : source.kind === "upload" ? "Analyze uploaded P&ID" : "Read sheet"}
                <span aria-hidden="true">▸</span>
              </button>
              {busy ? (
                <button type="button" onClick={() => abort.current?.abort()} className="font-mono text-[11px] text-ink underline-offset-2 hover:underline">
                  Cancel
                </button>
              ) : (
                <p className="min-w-0 max-w-[420px] text-[12px] leading-snug text-ink-muted">
                  {source.kind === "upload"
                    ? "Reads the whole uploaded drawing in one pass."
                    : "Reads the main process zones on this sheet. Use Crop to inspect any other area."}
                </p>
              )}
            </div>
            {busy ? (
              <div className="mt-2 pl-2" role="status">
                <span className="relative block h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden="true">
                  <span
                    className="absolute inset-y-0 left-0 rounded-full bg-cypress transition-[width] duration-300 ease-linear"
                    style={{ width: `${Math.min(100, (elapsed / usual) * 100)}%` }}
                  />
                </span>
                <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[11px] text-ink-muted">
                  {steps.map((label, i) => (
                    <span key={label} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      {i > 0 ? <span aria-hidden="true">→</span> : null}
                      <span className={cn("transition-colors duration-300", i === stepNo && "font-medium text-cypress")}>{label}</span>
                    </span>
                  ))}
                  <span data-testid="run-time" className="whitespace-nowrap tabular-nums text-ink">
                    · {elapsed.toFixed(0)} s of about {usual} s{part ? ` · part ${part[0]} of ${part[1]}` : ""}
                  </span>
                  {gpu === "standby" && elapsed > 8 ? <span className="whitespace-nowrap">· First live run wakes the GPU</span> : null}
                </p>
              </div>
            ) : blocked ? (
              <div className="mt-2 pl-2" role="status" data-testid="warm-note">
                {warmFailed ? (
                  <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-amber">
                    {WARM_FAILED}
                    <button
                      type="button"
                      onClick={() => startWarmup(MODELS["26b"].id)}
                      className="h-6 rounded-md border border-amber-line bg-amber-tint px-2 text-[10.5px] font-medium text-amber transition-colors duration-200 hover:bg-card"
                    >
                      Retry warm-up
                    </button>
                  </p>
                ) : (
                  <>
                    <span className="relative block h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden="true">
                      <span className="progress-sweep absolute inset-y-0 left-0 w-2/5 rounded-full bg-amber" />
                    </span>
                    <p className="mt-1.5 font-mono text-[11px] tabular-nums text-amber">{warmingText(warmSeconds)}</p>
                  </>
                )}
              </div>
            ) : gpu === "standby" ? (
              <p className="mt-1.5 flex items-center gap-1.5 pl-2 font-mono text-[11px] text-ink-muted">
                <span className="size-1.5 rounded-full bg-ink-muted/50" aria-hidden="true" />
                First live run wakes the GPU
              </p>
            ) : null}
            {error ? (
              <div role="alert" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-amber-line bg-amber-tint px-3 py-2">
                <p className="min-w-0 flex-1 basis-48 break-words text-[12.5px] leading-snug text-ink">{error}</p>
                {retry ? (
                  <button
                    type="button"
                    onClick={() => void start(retry.crop)}
                    disabled={busy || blocked}
                    title={waitTip}
                    className="h-7 shrink-0 rounded-md border border-amber-line bg-card px-3 text-[12px] font-medium text-ink transition-colors duration-200 hover:bg-band disabled:opacity-60"
                  >
                    Retry
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div data-testid="filmstrip" className={cn(CARD, "flex max-w-full gap-2 overflow-x-auto p-2")}>
            <button
              type="button"
              disabled={busy}
              aria-pressed={source.kind === "upload"}
              onClick={() => (upload && source.kind !== "upload" ? pick(upload) : fileRef.current?.click())}
              className={cn(
                "flex w-24 shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed p-1.5 text-center text-[11.5px] font-medium text-cypress transition-colors duration-200 hover:bg-cypress-tint disabled:opacity-60 sm:w-[98px]",
                source.kind === "upload" ? "border-cypress bg-cypress-tint" : "border-cypress-line",
              )}
            >
              {upload ? (
                <>
                  <img src={upload.dataUrl} alt="" className="aspect-[3/2] w-full bg-paper object-contain" />
                  <span className="block w-full truncate font-mono text-[9.5px] text-ink">
                    {source.kind === "upload" ? "Replace drawing" : upload.name}
                  </span>
                </>
              ) : (
                <>
                  <Plus className="size-4" aria-hidden="true" />
                  Upload P&amp;ID
                </>
              )}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg"
              className="sr-only"
              aria-label="Upload a P&ID drawing"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                void addFile(file);
              }}
            />
            {sheets.map((s) => {
              const on = source.kind === "sheet" && source.id === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={busy}
                  aria-pressed={on}
                  onClick={() => pick({ kind: "sheet", id: s.id })}
                  title={`${s.number} · ${s.title}`}
                  className={cn(
                    "w-24 shrink-0 rounded-md border p-1.5 text-left transition-colors duration-200 disabled:opacity-60 sm:w-[98px]",
                    on ? "border-cypress ring-1 ring-cypress" : "border-hairline hover:border-rule hover:bg-band",
                  )}
                >
                  <img src={s.previewUrl} alt="" width={84} height={56} loading="lazy" decoding="async" className="aspect-[3/2] w-full bg-paper object-contain" />
                  <span className="mt-1.5 block truncate font-mono text-[9.5px] font-medium text-ink">{s.code}</span>
                </button>
              );
            })}
            {/* 160px of room after the last tile, so it can scroll clear of the Lovable badge. */}
            <span className="w-[152px] shrink-0" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Phones: the tools sit in a row under the canvas */}
      <div className="mx-3 mt-3 flex items-center gap-1 rounded-lg border border-hairline bg-card p-1 shadow-sm sm:hidden" role="group" aria-label="Canvas tools">
        {toolButtons}
        <span className="ml-2 font-mono text-[11px] text-ink-muted">{tool === "select" ? "Select" : tool === "pan" ? "Hand" : "Crop"}</span>
      </div>

      {/* Inspector */}
      <aside
        aria-label="Inspector"
        className="m-3 flex flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-soft lg:absolute lg:bottom-[72px] lg:right-3 lg:top-3 lg:m-0 lg:w-[340px]"
      >
        <div className="border-b border-hairline px-4 pb-0 pt-3.5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">Selected</p>
          <p className="mt-1 truncate font-mono text-[18px] font-medium text-ink">{selectedObj?.tag ?? "No tag selected"}</p>
          {selectedObj ? (
            <div className="mt-2 flex flex-wrap items-center gap-1.5" data-testid="connected">
              <span className="font-mono text-[10.5px] text-ink-muted">Connected to</span>
              {selectedLinks.length > 0 ? (
                selectedLinks.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => jumpTo(tag)}
                    className="whitespace-nowrap rounded-full border border-hairline bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-ink transition-colors duration-200 hover:border-cypress hover:bg-cypress-tint"
                  >
                    {tag}
                  </button>
                ))
              ) : (
                <span className="font-mono text-[10.5px] text-ink-muted">no tagged neighbour in this read</span>
              )}
            </div>
          ) : null}
          <div className="mt-3 flex items-center gap-1" role="tablist" aria-label="Inspector views">
            {(
              [
                ["topology", "Topology"],
                ["xml", "DEXPI XML"],
                ["json", "Raw JSON"],
              ] as const
            ).map(([t, label]) => (
              <span key={t} className="flex items-center">
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(
                    "-mb-px border-b-2 px-2.5 pb-2 pt-1 text-[12.5px] font-medium transition-colors duration-200",
                    tab === t ? "border-cypress text-ink" : "border-transparent text-ink-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
                {t === "xml" ? <InfoButton topic="dexpi" className="-ml-1 mb-1.5 mr-1.5" /> : null}
              </span>
            ))}
          </div>
        </div>

        <div ref={listRef} className="relative max-h-[52dvh] min-h-[160px] flex-1 overflow-y-auto lg:max-h-none lg:basis-0">
          {!scan ? (
            <p className="px-4 py-6 text-[13.5px] leading-relaxed text-ink-muted">
              Nothing read on this drawing by {active.label} yet. Run it to list every tag it finds, with its class,
              neighbours and DEXPI XML.
            </p>
          ) : tab === "topology" ? (
            empty ? (
              <p className="px-4 py-6 text-[13.5px] leading-relaxed text-ink-muted">{emptyNote}</p>
            ) : (
              <ul className="pb-[72px]">
                {objects.map((o, i) => {
                  if (!matches(o, filter)) return null;
                  const kind = classKind(o.symbolClass);
                  const near = neighbours(o.tag, scan.connections);
                  const on = i === selected;
                  return (
                    <li key={i} data-row={i} className="border-b border-hairline">
                      <button
                        type="button"
                        onClick={() => select(i, false)}
                        onPointerEnter={() => setHovered(i)}
                        onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
                        className={cn(
                          "grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 border-l-2 px-4 py-3 text-left transition-colors duration-200",
                          on ? "border-cypress bg-cypress-tint" : "border-transparent hover:bg-band",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block truncate font-mono text-[13px] font-medium text-ink">{o.tag}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-ink-muted">
                            <span className="size-1.5 rounded-[1px]" style={{ background: CLASS_COLOR[kind] }} aria-hidden="true" />
                            {CLASS_LABEL[kind]}
                            {o.tile ? ` · ${o.tile}` : ""}
                          </span>
                          <span className="mt-1.5 block font-mono text-[10.5px] leading-relaxed text-ink-muted">
                            {near.length > 0 ? (
                              <>
                                pipes to{" "}
                                {near.map((tag, n) => (
                                  <span key={tag} className="whitespace-nowrap text-ink">
                                    {tag}
                                    {n < near.length - 1 ? ", " : ""}
                                  </span>
                                ))}
                              </>
                            ) : (
                              "no tagged neighbour in this read"
                            )}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "self-start rounded border px-2 py-0.5 font-mono text-[10px] font-medium",
                            o.review ? "border-amber-line bg-amber-tint text-amber" : "border-cypress-line bg-cypress-tint text-cypress",
                          )}
                        >
                          {o.review ? "review" : "read"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : tab === "xml" ? (
            lines.length > 0 ? (
              <XmlView lines={lines} blocks={blocks} active={selected} onActive={(i) => setHovered(i)} className="absolute inset-0" />
            ) : (
              <p className="px-4 py-6 text-[13.5px] text-ink-muted">No DEXPI XML was returned for this read.</p>
            )
          ) : (
            <pre className="whitespace-pre-wrap break-words px-4 py-3 font-mono text-[11px] leading-[1.7] text-ink">{scan.rawJson}</pre>
          )}
        </div>

        <div className="border-t border-hairline p-3">
          <div className="rounded-md border border-amber-line bg-amber-tint px-3 py-2.5">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-amber">Safety guard</p>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink">
              {!scan ? (
                "Unreadable tiles return ask_expert true instead of a guess."
              ) : scan.askExpert ? (
                <>
                  CAI-1 abstained on this {scan.mode === "region" ? "region" : source.kind === "upload" ? "drawing" : "sheet"}:{" "}
                  <code className="whitespace-nowrap font-mono text-[11.5px]">ask_expert: true</code>. It needs an engineer
                  instead of a guess.
                </>
              ) : reviewCount > 0 ? (
                <>
                  {reviewCount} {reviewCount === 1 ? "tag" : "tags"} failed the format check (two numbers run together)
                  and {reviewCount === 1 ? "waits" : "wait"} for an engineer. Unreadable tiles return{" "}
                  <code className="whitespace-nowrap font-mono text-[11.5px]">ask_expert: true</code> instead of a guess.
                </>
              ) : (
                <>
                  No tags flagged for review. Unreadable tiles return{" "}
                  <code className="whitespace-nowrap font-mono text-[11.5px]">ask_expert: true</code> instead of a guess.
                </>
              )}
            </p>
          </div>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={copyXml}
              disabled={!scan?.dexpiXml}
              className="h-9 flex-1 rounded-md bg-cypress px-3 text-[13px] font-medium text-primary-foreground transition-colors duration-200 hover:bg-cypress-hover disabled:opacity-40"
            >
              {copied ? "Copied" : "Copy DEXPI XML"}
            </button>
            <button
              type="button"
              disabled={!scan?.dexpiXml}
              onClick={() => {
                if (scan?.dexpiXml)
                  downloadBlob(new Blob([scan.dexpiXml], { type: "application/xml" }), `${code.replace(/[^\w-]+/g, "_")}.xml`);
              }}
              className="h-9 whitespace-nowrap rounded-md border border-rule bg-card px-3 text-[13px] font-medium text-ink transition-colors duration-200 hover:bg-band disabled:opacity-40"
            >
              Download .xml
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
