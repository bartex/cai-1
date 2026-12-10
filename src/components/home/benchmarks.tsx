import { cn } from "@/lib/utils";
import { Section, SectionHead } from "./primitives";

type Row = { label: string; value: string; pct: number; tone: "cypress" | "navy" | "muted" };

const PLATES: { id: string; name: string; caption: string; rows: Row[] }[] = [
  {
    id: "PLATE 01",
    name: "CAI1_GATE2_PROGRESSION",
    caption: "Gate 2 plant-graph tasks, CAI-1-E4B, stage by stage.",
    rows: [
      { label: "Base gemma-4-E4B-it", value: "30.4%", pct: 30.4, tone: "muted" },
      { label: "Stage 1 SFT", value: "68.9%", pct: 68.9, tone: "cypress" },
      { label: "Stage 1.5 repaired", value: "83.7%", pct: 83.7, tone: "cypress" },
      { label: "Stage 2 GRPO", value: "84.4%", pct: 84.4, tone: "cypress" },
    ],
  },
  {
    id: "PLATE 02",
    name: "CAI1_DRAWINGS_AND_RCA",
    caption: "Held-out OPEN100 drawings and Gate 5 alarm-flood root cause.",
    rows: [
      { label: "Tag F1 · E4B", value: "46.9%", pct: 46.9, tone: "cypress" },
      { label: "Tag F1 · 26B-A4B", value: "64.5%", pct: 64.5, tone: "navy" },
      { label: "BBox F1 · E4B", value: "62.2%", pct: 62.2, tone: "cypress" },
      { label: "BBox F1 · 26B-A4B", value: "72.4%", pct: 72.4, tone: "navy" },
      { label: "Gate 5 RCA · E4B", value: "90.0%", pct: 90, tone: "cypress" },
      { label: "Gate 5 RCA · 26B-A4B", value: "30.0%", pct: 30, tone: "navy" },
    ],
  },
  {
    id: "PLATE 03",
    name: "CAI1_ZERO_SHOT_TRANSFER",
    caption: "Skills that never appeared in training.",
    rows: [
      { label: "MMMU-Engineering · 26B-A4B", value: "52.8%", pct: 52.8, tone: "navy" },
      { label: "Gate 4 kept · 26B-A4B", value: "96.7%", pct: 96.7, tone: "navy" },
      { label: "Spoken non-abs · E4B · 8.0x", value: "50.0%", pct: 50, tone: "cypress" },
      { label: "Audio in training", value: "0%", pct: 0, tone: "muted" },
    ],
  },
  {
    id: "PLATE 04",
    name: "CAI1_JUDGES_AND_SAFETY",
    caption: "Blind pairwise judging and White Circle policy scoring.",
    rows: [
      { label: "Blind judge verdicts", value: "513", pct: 100, tone: "muted" },
      { label: "Rollouts scored", value: "1,681", pct: 100, tone: "muted" },
      { label: "Violations caught", value: "133", pct: (133 / 1681) * 100, tone: "cypress" },
      { label: "False-confident answers", value: "0.0%", pct: 0, tone: "cypress" },
    ],
  },
];

const TONE = { cypress: "bg-cypress", navy: "bg-navy", muted: "bg-ink-muted" } as const;

export function Benchmarks() {
  return (
    <Section id="benchmarks" band>
      <SectionHead
        eyebrow="04 · BENCHMARKS"
        title="Held out, every one."
        note="Every benchmark is held out: PID2Graph OPEN100 (CC BY-SA 4.0) and MMMU never entered training."
      />
      <div className="grid gap-px border border-ink bg-ink md:grid-cols-2">
        {PLATES.map((plate) => (
          <figure key={plate.id} className="flex flex-col bg-background">
            <figcaption className="flex items-baseline justify-between gap-4 border-b border-rule px-6 py-4 lg:px-8">
              <span className="min-w-0 truncate font-mono text-[11px] font-medium tracking-[0.12em] text-ink">
                {plate.id} · {plate.name}
              </span>
            </figcaption>
            <div className="flex-1 bg-cream px-6 py-7 lg:px-8">
              <p className="text-[14px] text-ink-muted">{plate.caption}</p>
              <ul className="mt-6 space-y-4">
                {plate.rows.map((row) => (
                  <li key={row.label}>
                    <div className="flex items-baseline justify-between gap-4 font-mono text-[12px]">
                      <span className="min-w-0 truncate text-ink-muted">{row.label}</span>
                      <span className="text-[15px] font-medium tabular-nums text-ink">{row.value}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 border border-rule bg-background">
                      <div className={cn("h-full", TONE[row.tone])} style={{ width: `${row.pct}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        ))}
      </div>
    </Section>
  );
}
