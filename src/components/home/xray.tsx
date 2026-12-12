import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { SheetImage, sheetHeight } from "@/components/sheet-view";
import { XmlView } from "@/components/xml-view";
import {
  OPEN100_CREDIT,
  boxColor,
  getJson,
  modelLabel,
  parseXrayReads,
  xmlBlockFor,
  xmlLines,
  type ScanResult,
} from "@/components/studio/api";
import { Metrics, Reveal, Section, SectionHead, SURFACE } from "./primitives";

// The three OPEN100 sheets of the demo; their full-sheet reads come from the live service.
const SHEETS = (
  [
    ["0", "S00 · Main Steam", "PID 140-1 main steam system"],
    ["7", "S07 · Aux Cooling", "PID 210-1 aux cooling water system"],
    ["6", "S06 · Reactor Coolant", "PID 100-2 reactor coolant system"],
  ] as const
).map(([id, label, name]) => ({ id, label, name, height: sheetHeight(id) }));

/** Everything the stage and the XML pane draw for one read, exactly as the service returned it. */
function view(scan: ScanResult) {
  const lines = xmlLines(scan.dexpiXml);
  return {
    lines,
    blocks: scan.objects.map((o) => xmlBlockFor(lines, o.bbox)),
    // Boxes arrive in a 0 to 1000 grid on both axes, so they map straight to percentages.
    boxes: scan.objects.map((o) => ({
      tag: o.tag,
      color: boxColor(o),
      review: o.review,
      x: o.bbox[0] / 10,
      y: o.bbox[1] / 10,
      w: (o.bbox[2] - o.bbox[0]) / 10,
      h: (o.bbox[3] - o.bbox[1]) / 10,
    })),
  };
}
const NOTHING: ReturnType<typeof view> = { lines: [], blocks: [], boxes: [] };

/**
 * The full-sheet reads: the copy saved from the service shows at once, and the live
 * `/api/xray/reads` answer replaces it when it arrives. If the live fetch fails the saved copy stays.
 */
function useXrayReads(): Record<string, ScanResult> {
  const [reads, setReads] = useState<Record<string, ScanResult>>({});
  useEffect(() => {
    const controller = new AbortController();
    let live = false;
    const take = (data: unknown, fromService: boolean) => {
      const next = parseXrayReads(data);
      if (Object.keys(next).length === 0 || (live && !fromService)) return;
      live = live || fromService;
      setReads(next);
    };
    fetch("/data/xray-reads.json", { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: unknown) => take(data, false))
      .catch(() => undefined);
    getJson("/api/xray/reads", controller.signal).then(
      (data) => take(data, true),
      () => undefined,
    );
    return () => controller.abort();
  }, []);
  return reads;
}

const DEFAULT_SHEET = 1;
const BASE_OUTPUT = '{"ask_expert": true, "objects": []}';
const CHIP =
  "absolute max-w-[calc(100%-1.5rem)] truncate rounded-md border border-hairline bg-card px-2.5 py-1.5 font-mono text-[10.5px] text-ink shadow-sm";

const METRICS = [
  { value: "0.0% → 61.1%", label: "Symbols found", note: "Gate 1 BBox F1 · OPEN100 · 3 seeds" },
  { value: "2.6% → 24.1%", label: "Pipe connections", note: "Gate 1B Edge F1 · 9.4x over Stage 1 SFT" },
  { value: "100%", label: "DEXPI XML well formed", note: "parses for 100% of Gate 1B crops" },
];

export function Xray() {
  const [index, setIndex] = useState(DEFAULT_SHEET);
  const [split, setSplit] = useState(50);
  const [active, setActive] = useState<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const reads = useXrayReads();
  const sheet = SHEETS[index] ?? SHEETS[DEFAULT_SHEET];
  const scan = sheet ? reads[sheet.id] : undefined;
  const { lines, blocks, boxes } = useMemo(() => (scan ? view(scan) : NOTHING), [scan]);
  if (!sheet) return null;
  const model = scan ? modelLabel(scan.model) : "CAI-1";
  const merged = scan && scan.recorded !== null ? scan.recorded - scan.objects.length : 0;

  const moveTo = (clientX: number) => {
    const r = stage.current?.getBoundingClientRect();
    if (r && r.width > 0) setSplit(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100)));
  };
  const handle = {
    onPointerDown: (e: PointerEvent<HTMLDivElement>) => {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      moveTo(e.clientX);
    },
    onPointerMove: (e: PointerEvent<HTMLDivElement>) => {
      if (dragging.current) moveTo(e.clientX);
    },
    onPointerUp: () => (dragging.current = false),
    onPointerCancel: () => (dragging.current = false),
    onKeyDown: (e: KeyboardEvent<HTMLDivElement>) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      setSplit((s) => Math.min(100, Math.max(0, s + (e.key === "ArrowLeft" ? -5 : 5))));
    },
  };
  const on = active === null ? undefined : boxes[active];

  return (
    <Section id="xray">
      <SectionHead
        eyebrow="01 · P&ID X-RAY"
        title="From raster drawing to ISO 15926 XML."
        body={`Base Gemma 4 E4B returned \`${BASE_OUTPUT}\` on all 30 OPEN100 drawing tiles in all 3 seeds. After post-training, CAI-1 locates tagged symbols, reads process connections and exports well-formed DEXPI XML. The three sheets below are original OPEN100 drawings with full-sheet reads by CAI-1-26B-A4B. No OPEN100 drawing is in my training data.`}
      />
      <Reveal>
        <div className={cn(SURFACE, "overflow-hidden")}>
          <div className="border-b border-hairline px-3 py-2.5">
            <div
              className="flex w-fit max-w-full snap-x snap-mandatory items-center gap-0.5 overflow-x-auto rounded-lg border border-hairline bg-card p-0.5"
              role="group"
              aria-label="Sheet shown"
            >
              {SHEETS.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={i === index}
                  onClick={() => {
                    setIndex(i);
                    setActive(null);
                  }}
                  className={cn(
                    "h-8 shrink-0 snap-start whitespace-nowrap rounded-md px-3 text-[12.5px] font-medium transition-colors duration-200",
                    i === index ? "bg-ink text-primary-foreground" : "text-ink hover:bg-band",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="min-w-0">
              <div
                ref={stage}
                data-testid="curtain"
                className="relative select-none overflow-hidden bg-paper"
                style={{ aspectRatio: `1000 / ${sheet.height}` }}
              >
                <SheetImage key={sheet.id} id={sheet.id} alt={`Original OPEN100 sheet ${sheet.id}, ${sheet.name}`} />

                {/* Left of the handle: the raw drawing, as the base model leaves it */}
                <div className="pointer-events-none absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                  <p className={cn(CHIP, "left-3 top-3")}>
                    <span className="md:hidden">Base · 0</span>
                    <span className="hidden md:inline">Base Gemma 4 E4B · 0 symbols · ask_expert: true</span>
                  </p>
                </div>

                {/* Right of the handle: the same drawing with the full-sheet read */}
                <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${split}%)` }} onPointerLeave={() => setActive(null)}>
                  {boxes.map((b, i) => (
                    <button
                      key={i}
                      type="button"
                      aria-label={`Tag ${b.tag}`}
                      onPointerEnter={() => setActive(i)}
                      onFocus={() => setActive(i)}
                      onClick={() => setActive(i)}
                      className={cn("absolute border-2", b.review && "border-dashed")}
                      style={{
                        left: `${b.x}%`,
                        top: `${b.y}%`,
                        width: `${b.w}%`,
                        height: `${b.h}%`,
                        borderColor: b.color,
                        background: `color-mix(in oklab, ${b.color} ${active === i ? 24 : 12}%, transparent)`,
                      }}
                    />
                  ))}
                  {on ? (
                    <span
                      data-testid="xray-pill"
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-ink shadow-sm"
                      style={{ borderColor: on.color, left: `${on.x + on.w / 2}%`, top: `calc(${on.y}% - 6px)` }}
                    >
                      {on.tag}
                    </span>
                  ) : null}
                  {/* Phones: this chip sits bottom right, so the two chips never meet. */}
                  <p data-testid="xray-chip" className={cn(CHIP, "pointer-events-none bottom-3 right-3 md:bottom-auto md:top-3")}>
                    {scan ? (
                      <>
                        <span className="md:hidden">CAI-1 · {boxes.length}</span>
                        <span className="hidden md:inline">
                          {`${model} · ${boxes.length} symbols${scan.tilesRead === null ? "" : ` · ${scan.tilesRead} tiles`}`}
                        </span>
                      </>
                    ) : (
                      "Loading the saved read"
                    )}
                  </p>
                </div>

                {/* The curtain handle */}
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={`Before and after: drag to compare Base Gemma 4 with ${model}`}
                  aria-orientation="horizontal"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(split)}
                  {...handle}
                  className="group absolute inset-y-0 w-12 -translate-x-1/2 cursor-ew-resize touch-none outline-hidden"
                  style={{ left: `${split}%` }}
                >
                  <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-cypress" aria-hidden="true" />
                  <span
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1.5 rounded-full bg-cypress text-[17px] font-medium leading-none text-primary-foreground shadow-lift transition-transform duration-200 group-hover:scale-105 group-focus-visible:ring-2 group-focus-visible:ring-cypress group-focus-visible:ring-offset-2 sm:size-10"
                  >
                    <span>‹</span>
                    <span>›</span>
                  </span>
                </div>
              </div>
              {scan ? (
                <p data-testid="xray-headline" className="border-t border-hairline px-3 py-2.5 text-[13px] leading-snug text-ink-muted">
                  {scan.summary.headline}
                  {merged > 0 ? ` (${merged} ${merged === 1 ? "duplicate" : "duplicates"} merged)` : ""}
                </p>
              ) : null}
              <p className="border-t border-hairline px-3 py-2.5 font-mono text-[11px] leading-snug text-ink-muted">{OPEN100_CREDIT}</p>
            </div>

            <div className="flex min-w-0 flex-col border-t border-hairline lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
                <p className="min-w-0 truncate font-mono text-[11.5px] font-medium text-ink">
                  DEXPI XML <span className="text-ink-muted">· well formed</span>
                </p>
                <span data-testid="xray-badge" className="shrink-0 whitespace-nowrap rounded border border-cypress-line bg-cypress-tint px-2 py-0.5 font-mono text-[10px] font-medium text-cypress">
                  {boxes.length} elements
                </span>
              </div>
              <XmlView
                key={sheet.id}
                lines={lines}
                blocks={blocks}
                active={active}
                onActive={setActive}
                className="h-[280px] lg:h-auto lg:flex-1 lg:basis-0"
              />
            </div>
          </div>
        </div>
      </Reveal>
      <Metrics items={METRICS} />
    </Section>
  );
}
