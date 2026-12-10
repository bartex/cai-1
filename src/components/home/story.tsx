import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { cn } from "@/lib/utils";
import { Eyebrow, Reveal, Rich, Section, SectionHead, SURFACE } from "./primitives";

const CAPABILITIES = [
  {
    title: "Drawings to DEXPI XML",
    body: "Symbols, tags and pipe connections from a scanned P&ID, exported as ISO 15926 DEXPI XML. Tag F1 `46.9%` (E4B) and `64.5%` (26B-A4B) on held-out OPEN100, `100%` valid XML.",
  },
  {
    title: "Plant-graph tool calls",
    body: "Questions across a 12-sheet plant graph, answered through read-only tools: `find_sheet_by_tag`, `find_connected_valves`, `get_node`, `find_shortest_path`. `84.4%` on Gate 2, std `0.0`.",
  },
  {
    title: "Alarm-flood root cause",
    body: "`90.0%` of Gate 5 tasks on 12 unseen plants with CAI-1-E4B, up from `41.7%` after Stage 1.",
  },
  {
    title: "Voice, natively",
    body: "Spoken questions go straight into `audio_tower` with no Whisper: 1 to 8 of 16 solved, `8.0x`, with `0%` audio in training.",
  },
  {
    title: "Abstains on traps",
    body: "When the graph does not hold a value, CAI-1 returns `INSUFFICIENT_DATA`. `0.0%` false-confident answers on Gates 2 and 5.",
  },
];

// Real CAI-1-E4B detections for open100_pos_01_s7.jpg, scaled from the model's
// 0-1000 extents to the 640x640 image. `at` is when the scan beam reaches the box.
const BOXES = [
  { tag: "TE-210207B", x: 513, y: 175, w: 47, h: 47, lx: 513, ly: 157, end: false, at: 1.5 },
  { tag: "TE-210207A", x: 453, y: 175, w: 47, h: 47, lx: 500, ly: 225, end: true, at: 1.75 },
  { tag: "PIT-211210", x: 542, y: 471, w: 48, h: 48, lx: 542, ly: 453, end: false, at: 3.85 },
  { tag: "PIT-210208", x: 345, y: 503, w: 46, h: 46, lx: 345, ly: 485, end: false, at: 4.1 },
  { tag: "ACW-PU-211A", x: 442, y: 538, w: 80, h: 80, lx: 442, ly: 621, end: false, at: 4.5 },
];

// Connections the model returned: TE A -> TE B, PIT-210208 -> PIT-211210, ACW-PU-211A -> PIT-210208.
const PIPES = [
  { d: "M500 198 H513", at: 2.1 },
  { d: "M391 526 H466 V495 H542", at: 4.7 },
  { d: "M442 578 H368 V549", at: 5 },
];

const CHAIN = ["find_sheet_by_tag", "find_connected_valves", "get_node", "find_shortest_path", "Verified JSON"];

function Curtain() {
  const [pos, setPos] = useState(38);
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const el = frame.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos(Math.round(Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100))));
  };

  return (
    <div className="flex h-full flex-col p-3">
      <div
        ref={frame}
        className="relative mx-auto aspect-square w-full max-w-[720px] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-2xl bg-paper ring-1 ring-hairline"
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => {
          if (dragging.current) move(e);
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <img
          src="/images/open100_pos_01_s7.jpg"
          alt="Held-out OPEN100 P&ID crop with temperature elements, pressure transmitters and a pump"
          width={640}
          height={640}
          loading="lazy"
          draggable={false}
          className="absolute inset-0 size-full"
        />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
          <div className="absolute inset-0 bg-cypress/[0.04]" aria-hidden="true" />
          <svg
            viewBox="0 0 640 640"
            className="absolute inset-0 size-full"
            role="img"
            aria-label="CAI-1-E4B detections: TE-210207B, TE-210207A, PIT-211210, PIT-210208, ACW-PU-211A"
          >
            {PIPES.map((p) => (
              <g key={p.d} className="lock-on" style={{ animationDelay: `${p.at}s` }}>
                <path
                  d={p.d}
                  fill="none"
                  strokeWidth="2"
                  strokeDasharray="6 3"
                  strokeLinecap="round"
                  className="dash-flow stroke-navy"
                />
              </g>
            ))}
            {BOXES.map((b) => {
              const lw = b.tag.length * 6.4 + 12;
              const rx = b.end ? b.lx - lw : b.lx;
              return (
                <g key={b.tag} className="lock-on" style={{ animationDelay: `${b.at}s` }}>
                  <rect
                    x={b.x}
                    y={b.y}
                    width={b.w}
                    height={b.h}
                    rx="4"
                    strokeWidth="2"
                    className="fill-cypress/10 stroke-cypress"
                  />
                  <rect x={rx} y={b.ly} width={lw} height="16" rx="3" className="fill-cypress" />
                  <text
                    x={rx + 6}
                    y={b.ly + 11.5}
                    fontSize="10.5"
                    fontWeight="500"
                    className="fill-primary-foreground font-mono"
                  >
                    {b.tag}
                  </text>
                </g>
              );
            })}
          </svg>
          <div
            aria-hidden="true"
            className="scan-beam pointer-events-none absolute inset-x-0 h-20 -translate-y-full border-b-2 border-cypress bg-linear-to-b from-transparent to-cypress/20"
          />
        </div>

        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-card shadow-lift"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="absolute left-1/2 top-1/2 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-card/80 text-[13px] text-ink shadow-lift ring-1 ring-hairline backdrop-blur-xl">
            ‹ ›
          </span>
        </div>

        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-card/80 px-3 py-1.5 font-mono text-[10px] tracking-[0.04em] text-ink ring-1 ring-hairline backdrop-blur-xl">
          Base Gemma 4 · Gate 1 BBox F1 0.0%
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-cypress px-3 py-1.5 font-mono text-[10px] tracking-[0.04em] text-primary-foreground shadow-soft">
          CAI-1-E4B
        </span>
      </div>

      <label className="mt-auto flex items-center gap-4 px-3 pb-1 pt-4 font-mono text-[11px] tracking-[0.08em] text-ink-muted">
        <span>Base</span>
        <input
          type="range"
          min={0}
          max={100}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Curtain position, Base to CAI-1"
          className="curtain-range min-w-0 flex-1"
        />
        <span className="font-medium text-cypress">CAI-1</span>
      </label>
    </div>
  );
}

function ToolSignalPipeline() {
  return (
    <Reveal className="mt-6">
      <div className={cn(SURFACE, "px-5 py-6 lg:px-8")}>
        <Eyebrow>Tool-signal pipeline · read-only calls, then a checked answer</Eyebrow>
        <div className="relative mt-5">
          <div
            aria-hidden="true"
            className="absolute bottom-0 left-4 top-0 w-px bg-rule lg:inset-x-0 lg:bottom-auto lg:top-1/2 lg:h-px lg:w-auto"
          />
          <span
            aria-hidden="true"
            className="track-pulse-y absolute left-4 h-10 w-1 -translate-x-1/2 rounded-full bg-linear-to-b from-transparent via-cypress to-transparent lg:hidden"
          />
          <span
            aria-hidden="true"
            className="track-pulse-x absolute top-1/2 hidden h-1 w-16 -translate-y-1/2 rounded-full bg-linear-to-r from-transparent via-cypress to-transparent lg:block"
          />
          <ol className="relative grid gap-3 lg:flex lg:justify-between lg:gap-3">
            {CHAIN.map((tool, i) => (
              <li key={tool} className="flex min-w-0">
                <span
                  className="node-pill inline-flex min-w-0 items-center gap-2.5 rounded-full px-3.5 py-2.5"
                  style={{ animationDelay: `${((i * 2 + 1) / 10) * 6}s` }}
                >
                  <span className="font-mono text-[10px] text-ink-muted">0{i + 1}</span>
                  <span
                    className={cn(
                      "min-w-0 truncate font-mono text-[12.5px] font-medium",
                      i === CHAIN.length - 1 ? "text-cypress" : "text-ink",
                    )}
                  >
                    {tool}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Reveal>
  );
}

export function Story() {
  return (
    <Section id="story" wash="cypress">
      <SectionHead
        eyebrow="01 · THE DRAWING"
        title="One drawing, read in front of you."
        note="A held-out OPEN100 sheet. Drag the curtain to compare Base Gemma 4 against CAI-1."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[42fr_58fr]">
        <ol className="flex flex-col gap-3">
          {CAPABILITIES.map((c, i) => (
            <li key={c.title} className="flex flex-1">
              <Reveal delay={i * 70} className="flex flex-1">
                <div
                  className={cn(
                    SURFACE,
                    "grid flex-1 grid-cols-[2.25rem_minmax(0,1fr)] content-center gap-x-3 px-6 py-5 transition-shadow duration-500 hover:shadow-lift",
                  )}
                >
                  <span className="pt-[3px] font-mono text-[12px] font-medium text-cypress">0{i + 1}</span>
                  <div>
                    <h3 className="text-[17px] font-bold tracking-[-0.01em] text-ink">{c.title}</h3>
                    <p className="mt-1.5 text-[14px] leading-[1.6] text-ink-muted">
                      <Rich>{c.body}</Rich>
                    </p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
        <Reveal delay={120}>
          <div className={cn(SURFACE, "h-full rounded-3xl")}>
            <Curtain />
          </div>
        </Reveal>
      </div>
      <ToolSignalPipeline />
    </Section>
  );
}
