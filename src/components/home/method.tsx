import { cn } from "@/lib/utils";
import { Eyebrow, Reveal, Rich, Section, SectionHead, SURFACE } from "./primitives";

const STAGES = [
  {
    step: "Stage 1",
    name: "Multimodal LoRA SFT (Halo 1.3.0)",
    body: "Synthetic P&ID tiles, plant-graph trajectories, SCADA/DCS matching and general replay, with `0` tag leaks and `0` prompt leaks against `OPEN100`.",
    result: ["Gate 2 · E4B", "30.4% -> 68.9%"],
  },
  {
    step: "Stage 1.5",
    name: "Diagnostic Regression & Repair",
    body: "The first Stage 1.5 run regressed Gate 2 (`68.9% -> 65.9%`) and Gate 1 (`0.419`). Forensic inspection fixed three real synthetic-data bugs: a key typo (`connected_tagged_neighbors` -> `connected_tags`), missing explicit arithmetic scratchpads on large cross-sheet diffs, and an imbalanced `77%` Mini-Graph vision ratio. The repaired `bartdarebel/cai-1-pid-dataset` (`5,537` text + `3,600` vision rows across `260` plants) jumped Gate 2 to `83.7%` (E4B) and `84.4%` (26B), and Gate 5 RCA to `90.0%` (E4B).",
    result: ["Gate 2 · E4B", "68.9% -> 83.7%"],
  },
  {
    step: "Stage 2",
    name: "Divergence-Turn GRPO + White Circle",
    body: "Across `120` disjoint holdout plants (`0` overlap with SFT), we sampled `G=4` rollouts, extracted the deepest divergence turn, and scored candidates against 6 live White Circle industrial safety policies (`1,681` scored, `133` violations caught). DAPO (`kl_beta=0.04`) lifted E4B to `84.4%` with `0.0%` std across 3 seeds.",
    result: ["Gate 2 · E4B", "83.7% -> 84.4%"],
  },
] as const;

export function Method() {
  return (
    <Section id="method">
      <SectionHead eyebrow="05 · METHOD & ABLATIONS" title="Three stages, one honest bug hunt." />
      <ol className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-3">
        {STAGES.map((s, i) => (
          <li key={s.step} className="flex">
            <Reveal delay={i * 110} className="flex flex-1">
              <div
                className={cn(
                  SURFACE,
                  "flex flex-1 flex-col overflow-hidden transition-all duration-500 hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0",
                )}
              >
                <div className="flex-1 px-6 pb-7 pt-6 lg:px-8">
                  <span className="inline-flex rounded-full bg-cypress/8 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-cypress">
                    {s.step}
                  </span>
                  <h3 className="mt-5 text-[20px] font-bold leading-tight tracking-[-0.02em] text-ink">{s.name}</h3>
                  <p className="mt-3 text-[14px] leading-[1.7] text-ink-muted">
                    <Rich>{s.body}</Rich>
                  </p>
                </div>
                <div className="flex items-baseline justify-between gap-4 bg-band/70 px-6 py-4 lg:px-8">
                  <span className="font-mono text-[11px] text-ink-muted">{s.result[0]}</span>
                  <span className="font-mono text-[15px] font-medium tabular-nums text-ink">{s.result[1]}</span>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal delay={120} className="mt-6">
        <aside className={cn(SURFACE, "grid lg:grid-cols-[16rem_minmax(0,1fr)]")}>
          <div className="px-6 pt-6 lg:px-8 lg:py-6">
            <Eyebrow className="text-ink">Honest limitations</Eyebrow>
          </div>
          <div className="space-y-3 px-6 py-5 text-[14px] leading-[1.7] text-ink-muted lg:px-8 lg:py-6">
            <p>
              <Rich>
                {
                  "Dense `CAI-1-E4B` reaches `90.0%` on 4-5-step Gate 5 Alarm Flood RCA while 128-expert MoE `CAI-1-26B-A4B` stays at `30.0%` strict accuracy (`79.2%` root cause, `20.5%` valve F1); text-only RL on 26B also trades mild vision recall (`81.7% -> 72.4%` BBox F1)."
                }
              </Rich>
            </p>
            <p className="font-medium text-ink">
              Read-only engineering co-pilots only - never wire directly to live PLC/SIS actuators without
              human sign-off.
            </p>
          </div>
        </aside>
      </Reveal>
    </Section>
  );
}
