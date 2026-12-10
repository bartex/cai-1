import { useState } from "react";
import { StudioLink } from "@/components/site-header";
import { cn } from "@/lib/utils";
import { Eyebrow, Reveal, Rich, Section, SectionHead, SURFACE } from "./primitives";

export function StudioPortal() {
  return (
    <section className="px-3 sm:px-4">
      <Reveal>
        <div className="studio-scope relative mx-auto max-w-[1720px] overflow-hidden rounded-3xl bg-background shadow-lift ring-1 ring-hairline">
          <div aria-hidden="true" className="wash-cypress pointer-events-none absolute inset-0" />
          <div className="relative mx-auto max-w-[1440px] px-6 py-16 lg:px-12 lg:py-24">
            <p className="inline-flex items-center gap-2.5 rounded-full bg-card px-3.5 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-cypress-tint ring-1 ring-hairline">
              <span className="size-1.5 rounded-full bg-cypress-tint" aria-hidden="true" />
              LIVE INTERACTIVE WORKBENCH · POWERED BY MODAL L40S
            </p>
            <h2 className="mt-6 max-w-3xl text-[clamp(2rem,4.2vw,3.5rem)] font-bold leading-[1.04] tracking-[-0.035em] text-ink">
              Try CAI-1 on real held-out P&amp;IDs right now.
            </h2>
            <p className="mt-5 max-w-2xl text-[16px] leading-[1.65] text-ink-muted">
              <Rich codeClassName="text-navy-tint">
                {
                  "Scan unseen OPEN100 crops into ISO 15926 DEXPI XML, run multi-turn tool queries across 12 plant sheets, test safety traps, or speak straight into Gemma 4's native `audio_tower`."
                }
              </Rich>
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <StudioLink className="h-12 px-6 text-sm" />
              <p className="font-mono text-[11px] tracking-[0.06em] text-ink-muted">
                Scale-to-zero Modal L40S · 0% Whisper · Optional Base Gemma 4 compare
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function CodeBlock({ label, note, code }: { label: string; note: string; code: string }) {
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
          {label} <span className="font-mono text-[11px] font-normal text-ink-muted">{note}</span>
        </p>
        <button
          type="button"
          onClick={copy}
          className="h-8 w-[72px] shrink-0 rounded-full font-mono text-[11px] text-ink ring-1 ring-hairline transition-all duration-300 hover:-translate-y-0.5 hover:bg-band hover:shadow-soft motion-reduce:hover:translate-y-0"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto bg-cream px-5 py-5 font-mono text-[12.5px] leading-[1.7] text-ink">
        <code>
          <span className="select-none text-ink-muted">$ </span>
          {code}
        </code>
      </pre>
    </div>
  );
}

export function Reproduce() {
  return (
    <Section id="reproduce">
      <SectionHead
        eyebrow="06 · REPRODUCE"
        title="One command on the public Halo image."
        note="public.ecr.aws/whitecircle/halo:hopper-1.3.0 · 1x H100 · zero tokens once public"
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Reveal>
        <CodeBlock
          label="Frozen 3-seed 4-gate evaluation"
          note="~9 min"
          code="python3 projects/cai1/eval/run_eval.py --backend hf --model bartdarebel/cai-1-e4b --run-name cai1_e4b_repro --seeds 42,43,44 --gates 1,2,3,4 --batch-size 16"
        />
        </Reveal>
        <Reveal delay={110}>
        <CodeBlock
          label="Public SFT retraining"
          note="from bartdarebel/cai-1-pid-dataset"
          code="bash projects/cai1/scripts/repro_train_e4b.sh"
        />
        </Reveal>
      </div>
    </Section>
  );
}

const PLATFORMS = [
  {
    name: "White Circle (Halo 1.3.0 & Policy API)",
    role: "Core LoRA SFT + GRPO trainer (`hopper-1.3.0`) and 6 live industrial safety policies",
    scale: "`1,681` multi-turn rollouts scored; `133` real safety/protocol violations caught (`12` E4B, `121` 26B)",
    why: "Reproducible post-training harness + real-time safety reward signal driving `0.0%` false-confident rate",
  },
  {
    name: "Modal",
    role: "Serverless GPU training/eval (`cai1-v2-pipeline`, volume `cai1-work`) + live inference (`cai1-inference`)",
    scale: "`H100` (E4B), `H200` (26B-A4B), scale-to-zero `L40S` OpenAI multimodal API powering `/studio` (`$0/h` idle)",
    why: "Durable cloud execution + zero-cost idle serverless serving for live demos",
  },
  {
    name: "Nebius Token Factory",
    role: "Multi-model synthetic alarm-flood synthesis + independent blind pairwise LLM-as-a-Judge",
    scale: "`397/400` accepted trajectories (`DeepSeek-V4-Pro-0813`, `GLM-5.4`, `Qwen3.8-27B`, `gpt-oss-120b`) + `513` blind verdicts (`335,955` judge tokens)",
    why: "Diverse multi-teacher data synthesis and unbiased external quality auditing",
  },
  {
    name: "Lovable",
    role: "Public, no-sign-in technical writeup (`/`) and interactive live engineering studio (`/studio`)",
    scale: "React + Tailwind + live Modal HTTPS integration",
    why: "Turns benchmark numbers into an inspectable, hands-on industrial engineering showcase",
  },
  {
    name: "Hugging Face",
    role: "Open-weights model cards & consolidated Apache 2.0 training dataset hosting",
    scale: "`bartdarebel/cai-1-e4b`, `bartdarebel/cai-1-26b-a4b`, `bartdarebel/cai-1-pid-dataset` (`5,537` text + `3,600` vision rows)",
    why: "Standard open-source distribution with zero eval overlap (`0` leaks)",
  },
  {
    name: "Base Models & Eval Benchmarks",
    role: "Starting weights and strictly held-out zero-shot evaluation sets",
    scale: "`google/gemma-4-E4B-it`, `google/gemma-4-26B-A4B-it`, `PID2Graph OPEN100` (CC BY-SA 4.0, eval-only), `MMMU/MMMU` (eval-only)",
    why: "Multimodal vision + native `audio_tower` foundation with auditable zero-leak benchmarks",
  },
];

export function Platforms() {
  return (
    <Section id="platforms" wash="navy">
      <SectionHead eyebrow="07 · PLATFORMS & STACK USED" title="Exact tools, compute and evaluation stack." />
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 xl:grid-cols-3">
        {PLATFORMS.map((p, i) => (
          <li key={p.name} className="flex">
            <Reveal delay={(i % 3) * 100} className="flex flex-1">
              <article
                className={cn(
                  SURFACE,
                  "flex flex-1 flex-col px-6 py-6 transition-all duration-500 hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0 lg:px-7",
                )}
              >
                <p className="font-mono text-[11px] font-medium text-cypress">0{i + 1}</p>
                <h3 className="mt-2 text-[18px] font-bold leading-snug tracking-[-0.01em] text-ink">{p.name}</h3>
                <dl className="mt-4 space-y-4 text-[13.5px] leading-[1.65] text-ink-muted">
                  {(
                    [
                      ["Role in CAI-1", p.role],
                      ["Scale & verified usage", p.scale],
                      ["Why", p.why],
                    ] as const
                  ).map(([term, text]) => (
                    <div key={term}>
                      <dt className="font-mono text-[10.5px] font-medium uppercase tracking-[0.14em] text-ink">
                        {term}
                      </dt>
                      <dd className="mt-1 break-words">
                        <Rich>{text}</Rich>
                      </dd>
                    </div>
                  ))}
                </dl>
              </article>
            </Reveal>
          </li>
        ))}
      </ul>
    </Section>
  );
}

const FOOTER_LINKS = [
  ["CAI-1-E4B HF", "https://huggingface.co/bartdarebel/cai-1-e4b"],
  ["CAI-1-26B-A4B HF", "https://huggingface.co/bartdarebel/cai-1-26b-a4b"],
  ["Dataset HF", "https://huggingface.co/datasets/bartdarebel/cai-1-pid-dataset"],
  ["GitHub Repo", "https://github.com/bartex/halo"],
] as const;

export function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-background">
      <div className="mx-auto max-w-[1440px] px-6 lg:px-12">
        <div className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:justify-between">
          <p className="text-[15px] font-bold text-ink">
            Built as part of the White Circle Halo Competition (December 2026).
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
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-2 border-t border-hairline py-5 font-mono text-[11px] text-ink-muted sm:flex-row sm:justify-between">
          <p>Team lead: @bartdarebel · Apache 2.0 · Read-only engineering co-pilot</p>
          <p>Gemma is a trademark of Google LLC.</p>
        </div>
      </div>
    </footer>
  );
}
