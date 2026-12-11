import { Hand, Minus, MousePointer2, Plus, SquareDashedMousePointer, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { markGpuReady, useGpuStatus } from "@/lib/gpu-status";
import { SheetImage } from "@/components/sheet-view";
import { XmlView } from "@/components/xml-view";
import {
  ApiError,
  CLASS_LABEL,
  FALLBACK_SHEETS,
  MODELS,
  classKind,
  downloadBlob,
  getJson,
  neighbours,
  parseScan,
  parseSheets,
  postJson,
  sheetImageUrl,
  xmlBlockFor,
  xmlLines,
  type Box,
  type ClassKind,
  type ModelKey,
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
const CLASS_DOT: Record<ClassKind, string> = {
  instrument: "bg-navy",
  valve: "bg-cypress",
  equipment: "bg-ink",
  offpage: "bg-ink-muted",
};
const LEGEND: [ClassKind, string][] = [
  ["instrument", "Instruments"],
  ["valve", "Valves"],
  ["equipment", "Equipment"],
  ["offpage", "Off-page"],
];
type Draft = { x0: number; y0: number; x1: number; y1: number };
type Tool = "select" | "pan" | "region";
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
  const [selected, setSelected] = useState<number | null>(0);
  const [hovered, setHovered] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("topology");
  const [tool, setTool] = useState<Tool>("select");
  const [running, setRunning] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [dropping, setDropping] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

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
  useEffect(() => {
    if (running === null) return;
    const id = window.setInterval(() => setElapsed((Date.now() - running) / 1000), 100);
    return () => window.clearInterval(id);
  }, [running]);

  const info = source.kind === "sheet" ? (sheets.find((s) => s.id === source.id) ?? null) : null;
  const key = `${model}:${source.kind === "sheet" ? source.id : "upload"}`;
  const run = runs[key];
  const active = MODELS[model];
  const scan = run?.scan;
  const busy = running !== null;

  const content = useMemo(() => {
    const ratio = source.kind === "upload" ? source.h / source.w : info ? info.height / info.width : 0.667;
    return { w: 1000, h: 1000 * ratio };
  }, [source, info]);
  const pz = usePanZoom(content, (width) =>
    width >= 900 ? { l: 76, r: 372, t: 116, b: 200 } : { l: 12, r: 12, t: 104, b: 176 },
  );
  const ky = content.h / 1000; // boxes arrive in a 0 to 1000 grid on both axes

  const lines = useMemo(() => (scan ? xmlLines(scan.dexpiXml) : []), [scan]);
  const blocks = useMemo(() => (scan ? scan.objects.map((o) => xmlBlockFor(lines, o.bbox)) : []), [scan, lines]);
  const focus = hovered ?? selected;
  const focusObj = focus === null ? undefined : scan?.objects[focus];
  const linked = focusObj && scan ? neighbours(focusObj.tag, scan.connections) : [];

  const pick = (next: Source) => {
    if (busy) return;
    setSource(next);
    setError(null);
    setHovered(null);
    setDraft(null);
    setRegion(null);
    const k = `${model}:${next.kind === "sheet" ? next.id : "upload"}`;
    setSelected((runs[k]?.scan.objects.length ?? 0) > 0 ? 0 : null);
  };
  // Another model has its own reads, so the selection starts over.
  const lastModel = useRef(model);
  useEffect(() => {
    if (lastModel.current === model) return;
    lastModel.current = model;
    setSelected(null);
    setHovered(null);
  }, [model]);

  const select = (i: number, scroll: boolean) => {
    setSelected(i);
    if (!scroll) return;
    const row = listRef.current?.querySelector<HTMLElement>(`[data-row="${i}"]`);
    if (row && listRef.current) listRef.current.scrollTo({ top: Math.max(0, row.offsetTop - 60), behavior: "smooth" });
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
    if (busy) return;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setError(null);
    setElapsed(0);
    setRunning(Date.now());
    try {
      const body =
        source.kind === "sheet"
          ? { model: active.id, sheet_id: source.id, ...(crop ? { crop_box: crop } : {}) }
          : { model: active.id, image_url: source.dataUrl };
      const next = parseScan(await postJson("/api/pid/analyze", body, controller.signal));
      markGpuReady();
      setRuns((prev) => ({ ...prev, [key]: { scan: next, live: true } }));
      setSelected(next.objects.length > 0 ? 0 : null);
      setHovered(null);
      setDraft(null);
      setRegion(null);
    } catch (err) {
      if (timedOut) setError("No answer within 4 minutes. Try again in a moment.");
      else if (!controller.signal.aborted)
        setError(err instanceof ApiError ? err.message : "The run failed unexpectedly. Try again.");
    } finally {
      window.clearTimeout(timer);
      setRunning(null);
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
  const selectedObj = selected === null ? undefined : scan?.objects[selected];
  const center = (i: number): [number, number] | null => {
    const o = scan?.objects[i];
    return o ? [(o.bbox[0] + o.bbox[2]) / 2, ((o.bbox[1] + o.bbox[3]) / 2) * ky] : null;
  };
  const tagIndex = new Map<string, number>();
  scan?.objects.forEach((o, i) => {
    if (!tagIndex.has(o.tag)) tagIndex.set(o.tag, i);
  });
  const canRegion = source.kind === "sheet";
  const regionTool = tool === "region" && canRegion && !busy;

  // Region select: drag a crop box over the drawing instead of panning it.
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
      ? { x: region[0] / 1000, y: region[1] / 1000, w: (region[2] - region[0]) / 1000, h: (region[3] - region[1]) / 1000 }
      : null;
  const iconBtn = (on: boolean) =>
    cn(
      "flex size-8 items-center justify-center rounded-md text-ink transition-colors duration-200 hover:bg-band",
      on && "bg-band text-cypress",
    );

  return (
    <div className="lg:relative lg:h-full">
      <div
        className="relative h-[74dvh] min-h-[520px] lg:absolute lg:inset-0 lg:h-auto lg:min-h-0"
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
          {...(regionTool ? regionHandlers : pz.handlers)}
          className={cn(
            "absolute inset-0 touch-none select-none overflow-hidden bg-paper",
            regionTool ? "cursor-crosshair" : pz.dragging ? "cursor-grabbing" : tool === "pan" ? "cursor-grab" : "cursor-default",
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
                {scan.regions.map((r) => (
                  <rect
                    key={r.id}
                    x={r.x * 1000}
                    y={r.y * content.h}
                    width={r.w * 1000}
                    height={r.h * content.h}
                    fill="var(--navy)"
                    fillOpacity={0.025}
                    stroke="var(--navy)"
                    strokeOpacity={0.55}
                    strokeWidth={1}
                    strokeDasharray="6 4"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                ))}
                {scan.connections.map((c, i) => {
                  const a = tagIndex.get(c.from);
                  const b = tagIndex.get(c.to);
                  const from = a === undefined ? null : center(a);
                  const to = b === undefined ? null : center(b);
                  if (!from || !to || a === b) return null;
                  const lit = focusObj !== undefined && (c.from === focusObj.tag || c.to === focusObj.tag);
                  return (
                    <line
                      key={`c${i}`}
                      x1={from[0]}
                      y1={from[1]}
                      x2={to[0]}
                      y2={to[1]}
                      stroke="var(--cypress)"
                      strokeWidth={lit ? 1.5 : 1}
                      strokeOpacity={lit ? 0.95 : 0.28}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                  );
                })}
                {scan.objects.map((o, i) => {
                  const on = i === selected;
                  const near = i === hovered || (focusObj !== undefined && linked.includes(o.tag));
                  const tone = o.review ? "var(--amber)" : "var(--cypress)";
                  return (
                    <rect
                      key={i}
                      x={o.bbox[0]}
                      y={o.bbox[1] * ky}
                      width={o.bbox[2] - o.bbox[0]}
                      height={(o.bbox[3] - o.bbox[1]) * ky}
                      fill={tone}
                      fillOpacity={on ? 0.16 : near ? 0.08 : 0}
                      stroke={tone}
                      strokeWidth={1.5}
                      {...(o.review ? { strokeDasharray: "5 3" } : {})}
                      vectorEffect="non-scaling-stroke"
                      style={{ pointerEvents: tool === "select" ? "all" : "none", cursor: "pointer" }}
                      onPointerEnter={() => setHovered(i)}
                      onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
                      onClick={() => {
                        if (!pz.wasDrag()) select(i, true);
                      }}
                    >
                      <title>{o.tag}</title>
                    </rect>
                  );
                })}
              </svg>
            ) : null}
            {scan?.regions.map((r) => (
              <span
                key={r.id}
                className="pointer-events-none absolute translate-x-1 translate-y-1 whitespace-nowrap rounded-sm bg-card/90 px-1 font-mono text-[9px] leading-[1.6] text-navy"
                style={{ left: `${r.x * 100}%`, top: `${r.y * 100}%` }}
              >
                Scanned zone {r.id}
              </span>
            ))}
            {crop ? (
              <>
                <div
                  className="pointer-events-none absolute border-[1.5px] border-dashed border-cypress bg-cypress/5"
                  style={{ left: `${crop.x * 100}%`, top: `${crop.y * 100}%`, width: `${crop.w * 100}%`, height: `${crop.h * 100}%` }}
                />
                {region && !busy ? (
                  <div
                    className="absolute flex -translate-x-full items-center gap-1 pt-1.5"
                    style={{ left: `${(crop.x + crop.w) * 100}%`, top: `${(crop.y + crop.h) * 100}%` }}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => void start(region)}
                      className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md bg-cypress px-3 text-[12.5px] font-medium text-primary-foreground shadow-sm transition-colors duration-200 hover:bg-cypress-hover"
                    >
                      Read selected region
                      <span aria-hidden="true" className="text-[9px]">
                        ▶
                      </span>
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
            {focusObj ? (
              <span
                className={cn(
                  "pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-ink shadow-sm",
                  focusObj.review ? "border-amber" : "border-cypress",
                )}
                style={{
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

        {/* Top: sheet pill, tools, status ribbon */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col items-start gap-2 lg:right-[364px]">
          <div className={cn(CARD, "flex max-w-full flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2")}>
            <p className="flex min-w-0 items-baseline gap-2.5">
              <span className="shrink-0 text-[14px] font-bold text-ink">{code}</span>
              <span className="truncate font-mono text-[11px] text-ink-muted">
                {info ? `${info.number} · ${info.title}` : source.kind === "upload" ? source.name : ""}
              </span>
            </p>
            <ul className="hidden items-center gap-1.5 xl:flex" aria-label="Symbol classes">
              {LEGEND.map(([kind, label]) => (
                <li key={kind} className="flex items-center gap-1.5 rounded border border-hairline px-2 py-1 font-mono text-[10.5px] text-ink">
                  <span className={cn("size-2 rounded-[2px]", CLASS_DOT[kind])} aria-hidden="true" />
                  {label}
                </li>
              ))}
            </ul>
            <div className="flex items-center rounded-md border border-hairline font-mono text-[11px] text-ink">
              <button type="button" onClick={() => pz.zoomBy(1 / 1.25)} aria-label="Zoom out" className="flex h-7 w-8 items-center justify-center hover:bg-band">
                <Minus className="size-3.5" />
              </button>
              <span className="w-12 border-x border-hairline text-center tabular-nums leading-7">{pz.percent}%</span>
              <button type="button" onClick={() => pz.zoomBy(1.25)} aria-label="Zoom in" className="flex h-7 w-8 items-center justify-center hover:bg-band">
                <Plus className="size-3.5" />
              </button>
              <button type="button" onClick={pz.fit} className="h-7 border-l border-hairline px-2.5 hover:bg-band">
                Fit
              </button>
            </div>
          </div>
          <div className="flex max-w-full items-start gap-2">
            <div className={cn(CARD, "flex flex-col items-center gap-0.5 p-1")} role="group" aria-label="Canvas tools">
              <button type="button" aria-pressed={tool === "select"} aria-label="Select" onClick={() => setTool("select")} className={iconBtn(tool === "select")}>
                <MousePointer2 className="size-4" />
              </button>
              <button type="button" aria-pressed={tool === "pan"} aria-label="Pan" onClick={() => setTool("pan")} className={iconBtn(tool === "pan")}>
                <Hand className="size-4" />
              </button>
              <button
                type="button"
                aria-pressed={tool === "region"}
                aria-label="Scan region"
                title={canRegion ? "Scan region: drag a box over the drawing" : "Scan region works on the 12 OPEN100 sheets"}
                disabled={!canRegion}
                onClick={() => setTool("region")}
                className={cn(iconBtn(tool === "region"), "disabled:opacity-40")}
              >
                <SquareDashedMousePointer className="size-4" />
              </button>
              <button type="button" aria-label="Zoom in" onClick={() => pz.zoomBy(1.25)} className={iconBtn(false)}>
                <Plus className="size-4" />
              </button>
              <button type="button" aria-label="Zoom out" onClick={() => pz.zoomBy(1 / 1.25)} className={iconBtn(false)}>
                <Minus className="size-4" />
              </button>
              <span className="py-1 font-mono text-[9.5px] tabular-nums text-ink-muted">{pz.percent}%</span>
            </div>
            <p className={cn(CARD, "flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 px-3 py-2 font-mono text-[11px] text-ink-muted")}>
              {scan ? (
                <>
                  <span>
                    <b className={cn("font-medium", model === "26b" ? "text-navy" : "text-cypress")}>{active.label}</b>
                  </span>
                  <span>
                    {scan.mode === "region" ? "Region read" : "Tiles read"}{" "}
                    <b className="font-medium text-ink">{scan.tilesRead ?? 1}</b>
                  </span>
                  <span>
                    Tags <b className="font-medium text-ink">{scan.objects.length}</b>
                  </span>
                  <span>
                    Review <b className={cn("font-medium", scan.reviewCount > 0 ? "text-amber" : "text-ink")}>{scan.reviewCount}</b>
                  </span>
                  <span>
                    DEXPI XML{" "}
                    <b className="font-medium text-cypress">{scan.dexpiXml ? "valid" : "none"}</b>
                  </span>
                  <span>
                    ask_expert{" "}
                    <b className={cn("font-medium", scan.askExpert ? "text-amber" : "text-ink")}>{String(scan.askExpert)}</b>
                  </span>
                  <span>{run?.live ? `live${scan.latency === null ? "" : ` · ${scan.latency.toFixed(1)} s`}` : "saved read"}</span>
                </>
              ) : (
                <span>
                  Not read by {active.label} yet. Press {source.kind === "upload" ? "Analyze uploaded P&ID" : "Read sheet"}
                  {canRegion ? ", or drag a box with the Scan region tool" : ""}.
                </span>
              )}
            </p>
          </div>
        </div>

        {/* Bottom: run bar and filmstrip */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-col items-start gap-2 lg:right-[364px]">
          <div className={cn(CARD, "flex max-w-full flex-wrap items-center gap-x-4 gap-y-2 px-2 py-2 pr-4")}>
            <button
              type="button"
              onClick={() => void start(region)}
              disabled={busy}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-cypress px-4 text-[13px] font-medium text-primary-foreground transition-colors duration-200 hover:bg-cypress-hover disabled:opacity-60"
            >
              {busy ? "Reading" : region ? "Read selected region" : source.kind === "upload" ? "Analyze uploaded P&ID" : "Read sheet"}
              <span aria-hidden="true" className="text-[9px]">
                ▶
              </span>
            </button>
            <span className="relative h-[3px] w-32 overflow-hidden rounded-full bg-hairline" aria-hidden="true">
              <span
                className={cn(
                  "absolute inset-y-0 left-0 rounded-full bg-cypress",
                  busy ? "progress-sweep w-2/5" : run?.live ? "w-full" : "w-0",
                )}
              />
            </span>
            <p className="font-mono text-[11px] tabular-nums text-ink-muted" role="status">
              {busy ? `${elapsed.toFixed(1)} s` : null}
              {busy || gpu === "standby" ? (
                <span className="inline-flex items-center gap-1.5">
                  {busy ? <span className="mx-1.5">·</span> : null}
                  <span className="size-1.5 rounded-full bg-ink-muted/50" aria-hidden="true" />
                  First live run wakes the GPU
                </span>
              ) : null}
            </p>
            {busy ? (
              <button type="button" onClick={() => abort.current?.abort()} className="font-mono text-[11px] text-ink underline-offset-2 hover:underline">
                Cancel
              </button>
            ) : null}
            {error ? (
              <p role="alert" className="basis-full pl-2 text-[12.5px] leading-snug text-amber">
                {error}
              </p>
            ) : null}
          </div>

          <div className={cn(CARD, "flex max-w-full gap-2 overflow-x-auto p-2")}>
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
                    "w-[98px] shrink-0 rounded-md border p-1.5 text-left transition-colors duration-200 disabled:opacity-60",
                    on ? "border-cypress ring-1 ring-cypress" : "border-hairline hover:border-rule hover:bg-band",
                  )}
                >
                  <img
                    src={sheetImageUrl(s.id)}
                    alt=""
                    width={84}
                    height={56}
                    loading="lazy"
                    className="aspect-[3/2] w-full bg-paper object-contain"
                  />
                  <span className="mt-1.5 block truncate font-mono text-[9.5px] font-medium text-ink">{s.code}</span>
                </button>
              );
            })}
            <button
              type="button"
              disabled={busy}
              aria-pressed={source.kind === "upload"}
              onClick={() => (upload && source.kind !== "upload" ? pick(upload) : fileRef.current?.click())}
              className={cn(
                "flex w-[98px] shrink-0 flex-col items-center justify-center gap-1 rounded-md border border-dashed p-1.5 text-center text-[11.5px] font-medium text-cypress transition-colors duration-200 hover:bg-cypress-tint disabled:opacity-60",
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
          </div>
        </div>
      </div>

      {/* Inspector */}
      <aside
        aria-label="Inspector"
        className="m-3 flex flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-soft lg:absolute lg:inset-y-3 lg:right-3 lg:m-0 lg:w-[340px]"
      >
        <div className="border-b border-hairline px-4 pb-0 pt-3.5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">Selected</p>
          <p className="mt-1 truncate font-mono text-[18px] font-medium text-ink">{selectedObj?.tag ?? "No tag selected"}</p>
          <div className="mt-3 flex gap-1" role="tablist" aria-label="Inspector views">
            {(
              [
                ["topology", "Topology"],
                ["xml", "DEXPI XML"],
                ["json", "Raw JSON"],
              ] as const
            ).map(([t, label]) => (
              <button
                key={t}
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
            scan.objects.length === 0 ? (
              <p className="px-4 py-6 text-[13.5px] leading-relaxed text-ink-muted">
                No tagged symbols were returned for this drawing.
              </p>
            ) : (
              <ul>
                {scan.objects.map((o, i) => {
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
                            <span className={cn("size-1.5 rounded-[1px]", CLASS_DOT[kind])} aria-hidden="true" />
                            {CLASS_LABEL[kind]}
                            {o.tile ? ` · ${o.tile}` : ""}
                          </span>
                          <span className="mt-1.5 block break-words font-mono text-[10.5px] leading-relaxed text-ink-muted">
                            {near.length > 0 ? (
                              <>
                                pipes to <span className="text-ink">{near.join(", ")}</span>
                              </>
                            ) : (
                              "no tagged neighbour on this sheet"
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
              <p className="px-4 py-6 text-[13.5px] text-ink-muted">No DEXPI XML was returned for this drawing.</p>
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
                  CAI-1 abstained on this drawing: <code className="font-mono text-[11.5px]">ask_expert: true</code>. It
                  needs an engineer instead of a guess.
                </>
              ) : scan.reviewCount > 0 ? (
                <>
                  {scan.reviewCount} {scan.reviewCount === 1 ? "tag" : "tags"} failed the format check (two numbers run
                  together) and wait for an engineer. Unreadable tiles return{" "}
                  <code className="font-mono text-[11.5px]">ask_expert: true</code> instead of a guess.
                </>
              ) : (
                <>
                  No tags flagged for review. Unreadable tiles return{" "}
                  <code className="font-mono text-[11.5px]">ask_expert: true</code> instead of a guess.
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
              className="h-9 rounded-md border border-rule bg-card px-3 text-[13px] font-medium text-ink transition-colors duration-200 hover:bg-band disabled:opacity-40"
            >
              Download .xml
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}
