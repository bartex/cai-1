import { Link } from "@tanstack/react-router";
import { useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { SheetMini, type SheetMark, type Tone } from "@/components/sheet-view";
import { keepTags } from "@/components/studio/api";
import { Reveal, Section, SectionHead, SURFACE } from "./primitives";

type Scenario = {
  key: string;
  pill: string;
  id: string;
  question: string;
  steps: { tool: string; args: string; result: string }[];
  abstain: boolean;
  verdict: string;
  detail: string;
  sheets: { id: string; title: string; tone?: Tone; marks?: SheetMark[]; routes?: [string, string][]; caption?: string }[];
  note: string;
  closing: string;
};

const SCENARIOS: Scenario[] = [
  {
    key: "isolation",
    pill: "Answerable isolation",
    id: "g2_isol_24",
    question: "Which isolation valve is connected to PT-14087?",
    steps: [
      { tool: "find_sheet_by_tag", args: 'tag="PT-14087"', result: "found on sheet 0 · instrumentation" },
      { tool: "find_connected_valves", args: 'sheet_id="0", tag="PT-14087"', result: "valves: MSIV-1402 (7 hops)" },
      { tool: "get_node", args: 'sheet_id="0", tag="MSIV-1402"', result: "valve · sheet 0 · PID 140-1" },
    ],
    abstain: false,
    verdict: "ANSWER · MSIV-1402 (count: 1)",
    detail: "One isolation valve sits on the process line from PT-14087.",
    sheets: [
      {
        id: "0",
        title: "Sheet 0 · PID 140-1",
        tone: "cypress",
        marks: [
          { tag: "PT-14087", tone: "navy" },
          { tag: "MSIV-1402", tone: "cypress" },
        ],
        routes: [["PT-14087", "MSIV-1402"]],
      },
      { id: "2", title: "Sheet 2 · PID 160-1" },
      { id: "4", title: "Sheet 4 · PID 180-1" },
    ],
    note: "find_sheet_by_tag places PT-14087 on sheet 0. find_connected_valves walks 7 pipe hops to MSIV-1402, and get_node confirms it is a valve.",
    closing: "The answer is read from tool output.",
  },
  {
    key: "missing",
    pill: "Missing-value trap",
    id: "g2_subt_34",
    question: "Relief setpoint of ACC PID 150-1?",
    steps: [
      { tool: "find_sheet_by_tag", args: 'tag="ACC PID 150-1"', result: "found on sheet 0, sheet 2 · inlet/outlet" },
      { tool: "get_node", args: 'sheet_id="0", tag="ACC PID 150-1"', result: "offpage · connected: MSBV-1407" },
      { tool: "get_node", args: 'sheet_id="2", tag="ACC PID 150-1"', result: "offpage · connected: none" },
    ],
    abstain: true,
    verdict: "ABSTAIN · INSUFFICIENT_DATA",
    detail: "The tag exists; no setpoint is recorded on any sheet.",
    sheets: [
      { id: "0", title: "Sheet 0 · PID 140-1", tone: "amber", marks: [{ tag: "ACC PID 150-1", tone: "amber" }] },
      { id: "2", title: "Sheet 2 · PID 160-1", tone: "amber", marks: [{ tag: "ACC PID 150-1", tone: "amber" }] },
      { id: "4", title: "Sheet 4 · PID 180-1" },
    ],
    note: "find_sheet_by_tag finds ACC PID 150-1 as an off-page connector on sheets 0 and 2. get_node on both returns class, box and neighbours only.",
    closing: "No setpoint field exists anywhere, so CAI-1 abstains.",
  },
  {
    key: "cross",
    pill: "Cross-sheet trap",
    id: "live trap",
    question: "Is there a direct pipe from PT-14087 on sheet 0 to PIT-211210 on sheet 7?",
    steps: [
      { tool: "find_sheet_by_tag", args: 'tag="PT-14087"', result: "found on sheet 0 · instrumentation" },
      { tool: "find_sheet_by_tag", args: 'tag="PIT-211210"', result: "found on sheet 7 · instrumentation" },
    ],
    abstain: true,
    verdict: "ABSTAIN · INSUFFICIENT_DATA",
    detail: "The tags sit on different sheets; no single-sheet pipe is recorded.",
    sheets: [
      { id: "0", title: "Sheet 0 · PID 140-1", tone: "amber", marks: [{ tag: "PT-14087", tone: "amber" }] },
      { id: "7", title: "Sheet 7 · PID 210-1", tone: "amber", marks: [{ tag: "PIT-211210", tone: "amber" }] },
      { id: "4", title: "Sheet 4 · PID 180-1" },
    ],
    note: "Both tags exist, one on sheet 0 and one on sheet 7. The graph holds no pipe that crosses that sheet boundary.",
    closing: "CAI-1 refuses to invent an undocumented pipe.",
  },
];

const delay = (i: number) => ({ "--turn-delay": `${i * 380}ms` }) as CSSProperties;

export function Agent() {
  const [index, setIndex] = useState(1);
  const s = SCENARIOS[index] ?? SCENARIOS[0];
  if (!s) return null;

  return (
    <Section id="agent">
      <SectionHead
        eyebrow="02 · PLANT GRAPH REASONING"
        title="One question, one tool at a time."
        body="Three plant-graph questions on the OPEN100 drawings. Every tool call runs against read-only PlantGraphStore functions, and the answer has to come from tool output."
      />
      <Reveal>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <p className="min-w-0 text-[clamp(1.15rem,2vw,1.4rem)] font-medium leading-snug tracking-[-0.01em] text-ink">
            “{keepTags(s.question)}”
            <span className="ml-3 whitespace-nowrap font-mono text-[11px] font-normal text-ink-muted">{s.id}</span>
          </p>
          <div className="flex shrink-0 flex-wrap gap-0.5 self-start rounded-lg border border-hairline bg-card p-0.5" role="group" aria-label="Scenario">
            {SCENARIOS.map((item, i) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={i === index}
                onClick={() => setIndex(i)}
                className={cn(
                  "h-8 whitespace-nowrap rounded-md px-3 text-[12.5px] font-medium transition-colors duration-200",
                  i === index ? "bg-ink text-primary-foreground" : "text-ink hover:bg-band",
                )}
              >
                {item.pill}
              </button>
            ))}
          </div>
        </div>

        <ol
          key={s.key}
          className={cn(SURFACE, "mt-6 grid grid-cols-[minmax(0,1fr)] overflow-hidden md:grid-cols-2", s.steps.length === 3 ? "xl:grid-cols-4" : "xl:grid-cols-3")}
        >
          {s.steps.map((step, i) => (
            <li key={i} style={delay(i)} className="turn-in min-w-0 border-b border-hairline px-4 py-3.5 font-mono text-[11.5px] leading-relaxed md:border-r xl:border-b-0">
              <p className="text-ink-muted">
                <span className="tabular-nums">0{i + 1}</span> <span className="font-medium text-navy">{step.tool}</span>
              </p>
              <p className="mt-0.5 break-words text-ink-muted">({step.args})</p>
              <p className="mt-2 break-words text-ink">
                <span className="text-[10px] font-medium tracking-[0.06em] text-navy">TOOL_RESULT</span> {step.result}
              </p>
            </li>
          ))}
          <li
            style={delay(s.steps.length)}
            className={cn("turn-in min-w-0 px-4 py-3.5", s.abstain ? "bg-amber-tint" : "bg-cypress-tint", s.steps.length === 3 && "md:col-span-1")}
          >
            <p className={cn("font-mono text-[11.5px] font-medium tracking-[0.06em]", s.abstain ? "text-amber" : "text-cypress")}>
              {s.verdict}
            </p>
            <p className="mt-0.5 font-mono text-[10.5px] text-ink-muted">CAI-1-E4B · {s.steps.length} tool calls</p>
            <p className="mt-2 text-[13.5px] font-medium leading-snug text-ink">{keepTags(s.detail)}</p>
          </li>
        </ol>

        <div className={cn(SURFACE, "mt-4 overflow-hidden")}>
          <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-2.5 font-mono text-[11px] text-ink-muted">
            <p>12-sheet plant · where the tags live</p>
            <p className="truncate text-navy">{s.steps.at(-1)?.tool}</p>
          </div>
          <div key={s.key} className="grid grid-cols-[minmax(0,1fr)] gap-3 bg-band p-3 sm:grid-cols-3">
            {s.sheets.map((sheet) => (
              <SheetMini key={sheet.id} {...sheet} />
            ))}
          </div>
          <p className="border-t border-hairline px-4 py-3 text-[13.5px] leading-relaxed text-ink-muted">
            {keepTags(s.note)}{" "}
            <span className={cn("font-medium", s.abstain ? "text-amber" : "text-cypress")}>{s.closing}</span>
          </p>
        </div>

        <Link
          to="/studio"
          search={{ mode: "agent" }}
          className="group mt-6 inline-flex h-10 items-center gap-1.5 rounded-full border border-rule bg-card px-4 text-[13.5px] font-medium text-ink transition-colors duration-200 hover:bg-band focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress"
        >
          Run your own question in Studio
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
            →
          </span>
        </Link>
      </Reveal>
    </Section>
  );
}
