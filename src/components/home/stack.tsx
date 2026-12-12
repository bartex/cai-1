import { useState } from "react";
import { cn } from "@/lib/utils";
import { REPORT_URL } from "@/lib/links";
import { Reveal, Rich, Section, SectionHead, SURFACE } from "./primitives";

function CodeCard({ label, note, code }: { label: string; note: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(code).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
      },
      () => setCopied(false),
    );
  };
  return (
    <div className={cn(SURFACE, "min-w-0 overflow-hidden")}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-hairline px-5 py-3">
        <p className="min-w-0 text-[14px] font-medium text-ink">
          {label} <span className="ml-1 font-mono text-[11px] font-normal text-ink-muted">{note}</span>
        </p>
        <button
          type="button"
          onClick={copy}
          className="h-8 w-[72px] shrink-0 rounded-full border border-hairline font-mono text-[11px] text-ink transition-colors duration-200 hover:bg-band"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto bg-band px-5 py-4 font-mono text-[12.5px] leading-[1.7] text-ink">
        <code>
          <span className="select-none text-ink-muted">$ </span>
          {code}
        </code>
      </pre>
    </div>
  );
}

const PLATFORMS = [
  {
    name: "White Circle Halo 1.3.0 & Safety Policies",
    body: "Halo 1.3.0 ran every training stage. 6 White Circle policies (4 industrial safety, 2 protocol) scored `1,116` GRPO completions and flagged `133` (12 on E4B, 121 on 26B-A4B), which lowered those completions' reward.",
  },
  {
    name: "Modal",
    body: "Stage 1.5 SFT, GRPO and most evals on H100 (E4B) and H200 (26B-A4B). It also serves both models to `/studio` with GPU memory snapshots and scale to zero.",
  },
  {
    name: "Nebius Token Factory",
    body: "Wrote one-sentence context prefixes for 400 alarm-flood questions with `DeepSeek-V4-Pro-0813`, `GLM-5.4`, `Qwen3.8-27B` and `gpt-oss-120b` (`397/400` kept) and ran the `513` blind pairwise judge verdicts with `DeepSeek-V4-Pro-0813` and `GLM-5.4`.",
  },
  {
    name: "Lovable",
    body: "Public no-sign-in interactive technical writeup and full-sheet P&ID Studio.",
  },
  {
    name: "Hugging Face",
    body: "Public Apache 2.0 weights (`bartdarebel/cai-1-e4b`, `bartdarebel/cai-1-26b-a4b`) and full training dataset (`bartdarebel/cai-1-pid-dataset`). HF Jobs (H200) ran Stage 1.",
  },
];

export function Stack() {
  return (
    <Section id="stack">
      <SectionHead eyebrow="06 · REPRODUCE AND STACK" title="Reproduce it. Platforms used." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
        <Reveal>
          <CodeCard
            label="3-seed 4-gate evaluation"
            note="1x H100 · Halo hopper-1.3.0 · my 3-seed runs took 12.3 min (released CAI-1-E4B) and 6.2 min (base)"
            code="python3 projects/cai1/eval/run_eval.py --backend hf --model bartdarebel/cai-1-e4b --run-name cai1_e4b_repro --seeds 42,43,44 --gates 1,2,3,4 --batch-size 8 --out-dir /tmp/cai1_repro"
          />
        </Reveal>
        <Reveal delay={80}>
          <CodeCard
            label="Public SFT retraining"
            note="from bartdarebel/cai-1-pid-dataset"
            code="bash projects/cai1/scripts/repro_train_e4b.sh"
          />
        </Reveal>
      </div>

      <Reveal>
        <h3 className="mt-14 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
          Platforms and stack used
        </h3>
        <ul className="mt-4 grid grid-cols-[minmax(0,1fr)] border-t border-rule sm:grid-cols-2 lg:grid-cols-5">
          {PLATFORMS.map((p, i) => (
            <li
              key={p.name}
              className={cn(
                "min-w-0 border-b border-hairline py-5 lg:border-b-0 lg:px-5",
                i === 0 ? "lg:pl-0" : "lg:border-l lg:border-hairline",
                i % 2 === 1 ? "sm:pl-5 lg:pl-5" : "sm:pr-5",
              )}
            >
              <p className="font-mono text-[11px] font-medium text-cypress">0{i + 1}</p>
              <h4 className="mt-1.5 text-[15px] font-bold leading-snug text-ink">{p.name}</h4>
              <p className="mt-2 break-words text-[13px] leading-[1.65] text-ink-muted">
                <Rich>{p.body}</Rich>
              </p>
            </li>
          ))}
        </ul>
      </Reveal>
    </Section>
  );
}

const FOOTER_LINKS = [
  ["CAI-1-E4B", "https://huggingface.co/bartdarebel/cai-1-e4b"],
  ["CAI-1-26B-A4B", "https://huggingface.co/bartdarebel/cai-1-26b-a4b"],
  ["Dataset", "https://huggingface.co/datasets/bartdarebel/cai-1-pid-dataset"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-card">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-12">
        <div className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[14px] leading-relaxed text-ink">
            Team lead: <span className="font-medium">@bartdarebel</span> · Built for the{" "}
            <span className="font-bold">White Circle Halo Competition</span>
          </p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12px]">
            {FOOTER_LINKS.map(([label, href]) => (
              <li key={href}>
                <a
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="border-b border-rule pb-0.5 text-ink transition-colors hover:border-cypress hover:text-cypress"
                >
                  {label} on Hugging Face
                </a>
              </li>
            ))}
            <li>
              <a
                href={REPORT_URL}
                target="_blank"
                rel="noopener"
                className="border-b border-rule pb-0.5 text-ink transition-colors hover:border-cypress hover:text-cypress"
              >
                Technical Report (PDF) ↗
              </a>
            </li>
          </ul>
        </div>
        <p className="border-t border-hairline pb-[72px] pt-5 font-mono text-[11px] leading-relaxed text-ink-muted sm:pr-40">
          Gemma is a trademark of Google LLC. · Drawings: PID2Graph OPEN100, CC BY-SA 4.0, evaluation only.
        </p>
      </div>
    </footer>
  );
}
