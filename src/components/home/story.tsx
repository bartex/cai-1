import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Rich, Section, SectionHead } from "./primitives";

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

// Detected boxes in the 640x640 pixel space of open100_pos_01_s7.jpg.
const BOXES = [
  { tag: "TE-210207A", x: 451, y: 169, w: 55, h: 53, lx: 506, ly: 151, end: true },
  { tag: "TE-210207B", x: 509, y: 169, w: 57, h: 53, lx: 509, ly: 225, end: false },
  { tag: "PIT-211210", x: 542, y: 470, w: 53, h: 53, lx: 595, ly: 452, end: true },
  { tag: "PIT-210208", x: 341, y: 502, w: 53, h: 53, lx: 341, ly: 484, end: false },
  { tag: "ACW-PU-211A", x: 438, y: 531, w: 93, h: 90, lx: 438, ly: 624, end: false },
];

const PIPES = ["M478 222 V253", "M538 222 V253", "M367 555 V573 H438", "M568 523 V548 H531"];
const NODES = [
  [478, 253],
  [538, 253],
  [438, 573],
  [531, 548],
] as const;

const TOOLS = ["find_sheet_by_tag", "find_connected_valves", "get_node", "find_shortest_path"];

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
    <div className="flex h-full flex-col bg-cream">
      <div
        ref={frame}
        className="relative mx-auto aspect-square w-full max-w-[720px] cursor-ew-resize touch-pan-y select-none overflow-hidden"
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
          className="absolute inset-0 size-full mix-blend-multiply"
        />
        <svg
          viewBox="0 0 640 640"
          className="absolute inset-0 size-full"
          style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
          role="img"
          aria-label="CAI-1-E4B detections: TE-210207B, TE-210207A, PIT-211210, PIT-210208, ACW-PU-211A"
        >
          <rect width="640" height="640" className="fill-cypress" opacity="0.045" />
          {PIPES.map((d) => (
            <path key={d} d={d} fill="none" strokeWidth="1.5" strokeDasharray="5 4" className="stroke-cypress" />
          ))}
          {NODES.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3.5" className="fill-cypress" />
          ))}
          {BOXES.map((b) => {
            const lw = b.tag.length * 6.4 + 12;
            const rx = b.end ? b.lx - lw : b.lx;
            return (
              <g key={b.tag}>
                <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="none" strokeWidth="2" className="stroke-cypress" />
                <rect x={rx} y={b.ly} width={lw} height="16" className="fill-cypress" />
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
          <rect x="0" y="0" width="640" height="2" className="scan-line fill-cypress" />
        </svg>

        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-ink"
          style={{ left: `${pos}%` }}
          aria-hidden="true"
        >
          <span className="absolute left-1/2 top-1/2 flex h-9 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-[3px] border border-ink bg-background">
            <span className="h-3.5 w-px bg-ink" />
            <span className="h-3.5 w-px bg-ink" />
          </span>
        </div>

        <span className="pointer-events-none absolute left-3 top-3 border border-ink bg-background px-2 py-1 font-mono text-[10px] tracking-[0.04em] text-ink">
          Base Gemma 4 · Gate 1 BBox F1 0.0%
        </span>
        <span className="pointer-events-none absolute right-3 top-3 border border-cypress bg-cypress px-2 py-1 font-mono text-[10px] tracking-[0.04em] text-primary-foreground">
          CAI-1-E4B
        </span>
      </div>

      <label className="mt-auto flex items-center gap-4 border-t border-rule bg-background px-5 py-3.5 font-mono text-[11px] tracking-[0.08em] text-ink-muted">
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
        <span className="text-cypress">CAI-1</span>
      </label>
    </div>
  );
}

function ToolSignalBar() {
  return (
    <div className="mt-6 grid grid-cols-2 gap-px border border-ink bg-rule lg:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
      {TOOLS.map((tool, i) => (
        <div key={tool} className="relative flex items-center gap-3 bg-background px-5 py-4">
          <span
            className="signal-pulse size-2 shrink-0 bg-cypress"
            style={{ animationDelay: `${i * 1.5}s` }}
            aria-hidden="true"
          />
          <span className="font-mono text-[10px] text-ink-muted">0{i + 1}</span>
          <span className="min-w-0 truncate font-mono text-[12.5px] font-medium text-ink">{tool}</span>
          <span
            className="signal-pulse absolute inset-x-0 bottom-0 h-0.5 bg-cypress"
            style={{ animationDelay: `${i * 1.5}s` }}
            aria-hidden="true"
          />
        </div>
      ))}
      <div className="relative col-span-2 flex items-center gap-3 bg-band px-5 py-4 lg:col-span-1">
        <span
          className="signal-pulse size-2 shrink-0 rounded-full bg-cypress"
          style={{ animationDelay: "6s" }}
          aria-hidden="true"
        />
        <span className="font-mono text-[12.5px] font-semibold text-cypress">JSON verified</span>
        <span
          className="signal-pulse absolute inset-x-0 bottom-0 h-0.5 bg-cypress"
          style={{ animationDelay: "6s" }}
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

export function Story() {
  return (
    <Section id="story">
      <SectionHead
        eyebrow="01 · THE DRAWING"
        title="One drawing, read in front of you."
        note="A held-out OPEN100 sheet. Drag the curtain to compare Base Gemma 4 against CAI-1."
      />
      <div className="grid border border-ink lg:grid-cols-[42fr_58fr]">
        <ol className="flex flex-col divide-y divide-rule">
          {CAPABILITIES.map((c, i) => (
            <li key={c.title} className="grid flex-1 grid-cols-[2.25rem_minmax(0,1fr)] content-center gap-x-3 px-6 py-6 lg:px-8">
              <span className="pt-[3px] font-mono text-[12px] font-medium text-cypress">0{i + 1}</span>
              <div>
                <h3 className="text-[17px] font-bold tracking-[-0.01em] text-ink">{c.title}</h3>
                <p className="mt-1.5 text-[14px] leading-[1.6] text-ink-muted">
                  <Rich>{c.body}</Rich>
                </p>
              </div>
            </li>
          ))}
        </ol>
        <div className="border-t border-ink lg:border-l lg:border-t-0">
          <Curtain />
        </div>
      </div>
      <ToolSignalBar />
    </Section>
  );
}
