import { useMemo, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { useSheet } from "@/components/sheet-view";
import { XmlView } from "@/components/xml-view";
import { parseScan, xmlBlockFor, xmlLines } from "@/components/studio/api";
import { SAMPLE_SHEET7 } from "@/components/studio/sample-data";
import { Metrics, Reveal, Section, SectionHead, SURFACE } from "./primitives";

// Real CAI-1-E4B read of OPEN100 sheet 7 (PID 210-1), saved from the live service.
const SCAN = parseScan(SAMPLE_SHEET7);
const LINES = xmlLines(SCAN.dexpiXml);
const BLOCKS = SCAN.objects.map((o) => xmlBlockFor(LINES, o.bbox));
const BASE_OUTPUT = '{"ask_expert": true, "objects": []}';

// The band of the sheet the three evaluation tiles sit in.
const VIEW = { x: 0, y: 70, w: 1000, h: 480 };
const LENS_R = 92;
const ZOOM = 1.15;

const METRICS = [
  { value: "0.0% → 61.6%", label: "Symbols found", note: "Gate 1 BBox F1 · OPEN100 · 3 seeds" },
  { value: "2.6% → 24.1%", label: "Pipe connections", note: "Gate 1B Edge F1 · 9.4x over Stage 1 SFT" },
  { value: "100%", label: "DEXPI XML valid", note: "ISO 15926 Proteus export" },
];

export function Xray() {
  const sheet = useSheet("7", "static");
  const height = sheet?.geo.height ?? 666.9;
  const k = height / 1000; // boxes arrive in a 0 to 1000 grid on both axes
  const [mode, setMode] = useState<"cai" | "base">("cai");
  const [lens, setLens] = useState<[number, number]>([268, 372]);
  const [active, setActive] = useState<number | null>(0);
  const svg = useRef<SVGSVGElement>(null);
  const cai = mode === "cai";

  const boxes = useMemo(
    () =>
      SCAN.objects.map((o) => ({
        tag: o.tag,
        review: o.review,
        x: o.bbox[0],
        y: o.bbox[1] * k,
        w: o.bbox[2] - o.bbox[0],
        h: (o.bbox[3] - o.bbox[1]) * k,
      })),
    [k],
  );

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const el = svg.current;
    const ctm = el?.getScreenCTM();
    if (!el || !ctm) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
    const x = Math.min(VIEW.x + VIEW.w, Math.max(VIEW.x, p.x));
    const y = Math.min(VIEW.y + VIEW.h, Math.max(VIEW.y, p.y));
    setLens([x, y]);
    const hit = boxes.findIndex((b) => x >= b.x - 5 && x <= b.x + b.w + 5 && y >= b.y - 5 && y <= b.y + b.h + 5);
    if (hit >= 0) setActive(hit);
  };

  const focus = (i: number) => {
    const b = boxes[i];
    if (!b) return;
    setActive(i);
    setLens([b.x + b.w / 2, b.y + b.h / 2]);
  };

  const [lx, ly] = lens;
  const drawBoxes = (faint: boolean) =>
    boxes.map((b, i) => (
      <rect
        key={i}
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        fill={!faint && active === i ? "color-mix(in oklab, var(--cypress) 14%, transparent)" : "none"}
        stroke={b.review ? "var(--amber)" : "var(--cypress)"}
        strokeWidth={faint ? 1 : 1.5}
        opacity={faint ? 0.4 : 1}
        {...(b.review ? { strokeDasharray: "3 2" } : {})}
        vectorEffect="non-scaling-stroke"
      />
    ));
  const on = active === null ? null : boxes[active];

  return (
    <Section id="xray">
      <SectionHead
        eyebrow="01 · P&ID X-RAY"
        title="From raster drawing to ISO 15926 XML."
        body={`Off-the-shelf Gemma 4 E4B returned \`${BASE_OUTPUT}\` on 30 of 30 held-out OPEN100 tiles. After multimodal post-training, CAI-1-E4B locates tagged symbols, traces process connections, and exports valid DEXPI XML.`}
      />
      <Reveal>
        <div className={cn(SURFACE, "grid grid-cols-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[minmax(0,1fr)_380px]")}>
          <div className="relative h-[340px] bg-paper sm:h-[440px] lg:h-[500px]">
            <svg
              ref={svg}
              viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
              preserveAspectRatio="xMidYMid slice"
              className="absolute inset-0 size-full cursor-crosshair touch-pan-y select-none"
              onPointerMove={move}
              onPointerDown={move}
              role="img"
              aria-label="OPEN100 sheet 7, PID 210-1 aux cooling water system, with a movable inspection lens"
            >
              <defs>
                <clipPath id="xray-lens">
                  <circle cx={lx} cy={ly} r={LENS_R} />
                </clipPath>
              </defs>
              {sheet ? <image href={sheet.href} x={0} y={0} width={1000} height={height} opacity={0.4} /> : null}
              {cai ? drawBoxes(true) : null}
              <g clipPath="url(#xray-lens)">
                <g transform={`translate(${lx} ${ly}) scale(${ZOOM}) translate(${-lx} ${-ly})`}>
                  <rect x={0} y={0} width={1000} height={height} fill="var(--paper)" />
                  {sheet ? <image href={sheet.href} x={0} y={0} width={1000} height={height} /> : null}
                  {cai ? drawBoxes(false) : null}
                  {cai && on ? (
                    <g>
                      <rect
                        x={on.x + on.w / 2 - (on.tag.length * 3.3 + 6)}
                        y={on.y - 15}
                        width={on.tag.length * 6.6 + 12}
                        height={12}
                        rx={6}
                        fill="var(--card)"
                        stroke={on.review ? "var(--amber)" : "var(--cypress)"}
                        strokeWidth={1}
                        vectorEffect="non-scaling-stroke"
                      />
                      <text x={on.x + on.w / 2} y={on.y - 6} textAnchor="middle" className="fill-ink font-mono text-[9px] font-medium">
                        {on.tag}
                      </text>
                    </g>
                  ) : null}
                </g>
              </g>
              <circle
                cx={lx}
                cy={ly}
                r={LENS_R}
                fill="none"
                stroke="var(--cypress)"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                style={{ filter: "drop-shadow(0 4px 10px rgb(26 36 48 / 0.14))" }}
              />
            </svg>

            <div className="absolute left-3 top-3 flex items-center gap-0.5 rounded-full border border-hairline bg-card p-0.5 shadow-soft" role="group" aria-label="Model shown in the lens">
              {(
                [
                  ["cai", "CAI-1-E4B"],
                  ["base", "Base Gemma 4"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={mode === key}
                  onClick={() => setMode(key)}
                  className={cn(
                    "h-8 rounded-full px-3.5 text-[12.5px] font-medium transition-colors duration-200",
                    mode === key ? "bg-cypress text-primary-foreground" : "text-ink hover:bg-band",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] rounded-md border border-hairline bg-card px-2.5 py-1.5 font-mono text-[10.5px] text-ink-muted">
              {cai ? "Move the lens over OPEN100 sheet 7 · PID 210-1" : `Base Gemma 4 on every tile: ${BASE_OUTPUT}`}
            </p>
          </div>

          <div className="flex min-w-0 flex-col border-t border-hairline lg:border-l lg:border-t-0">
            <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
              <p className="font-mono text-[11.5px] font-medium text-ink">
                DEXPI XML <span className="text-ink-muted">· {cai ? "valid" : "nothing to export"}</span>
              </p>
              <span
                className={cn(
                  "rounded border px-2 py-0.5 font-mono text-[10px] font-medium",
                  cai ? "border-cypress-line bg-cypress-tint text-cypress" : "border-amber-line bg-amber-tint text-amber",
                )}
              >
                {cai ? `${SCAN.objects.length} elements` : "ask_expert true"}
              </span>
            </div>
            {cai ? (
              <XmlView lines={LINES} blocks={BLOCKS} active={active} onActive={focus} className="h-[240px] lg:h-auto lg:flex-1 lg:basis-0" />
            ) : (
              <div className="flex h-[240px] flex-col justify-center gap-3 px-5 lg:h-auto lg:flex-1">
                <pre className="whitespace-pre-wrap rounded-md border border-amber-line bg-amber-tint px-3 py-2.5 font-mono text-[12px] text-ink">
                  {BASE_OUTPUT}
                </pre>
                <p className="text-[13.5px] leading-relaxed text-ink-muted">
                  The base model asks for an expert on every tile and returns no symbols, so there is no XML to export.
                </p>
              </div>
            )}
          </div>
        </div>
      </Reveal>
      <Metrics items={METRICS} />
    </Section>
  );
}
