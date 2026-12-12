import { cn } from "@/lib/utils";
import { Reveal, Rich, Section, SectionHead, SURFACE } from "./primitives";

type Model = {
  name: string;
  repo: string;
  role: string;
  body: string;
  image: string;
  alt: string;
  metrics: { value: string; label: string }[];
  text: string;
  dot: string;
};

const MODELS: Model[] = [
  {
    name: "CAI-1-E4B",
    repo: "bartdarebel/cai-1-e4b",
    role: "Apache 2.0 · primary judged checkpoint",
    body: "Dense, about 8B total and 4.5B active parameters. Best for edge and on-prem servers, native `audio_tower` voice without Whisper, and long multi-turn tool chains.",
    image: "/images/card_e4b_edge.jpg",
    alt: "Rugged DIN-rail edge industrial PC with a push-to-talk microphone in a stainless-steel wall niche",
    metrics: [
      { value: "90.0%", label: "Gate 5 Alarm RCA" },
      { value: "86.7%", label: "Gate 2" },
      { value: "100%", label: "Gate 3 DCS" },
      { value: "0 of 36", label: "traps guessed" },
    ],
    text: "text-cypress",
    dot: "bg-cypress",
  },
  {
    name: "CAI-1-26B-A4B",
    repo: "bartdarebel/cai-1-26b-a4b",
    role: "Apache 2.0 · companion MoE",
    body: "128-expert MoE, about 25.2B total and 4B active parameters. Best for dense P&ID tag OCR and external `MMMU-Engineering`, where it gains `+11.3 pp`.",
    image: "/images/card_26b_digitizer.jpg",
    alt: "ISA-5.1 P&ID drawing on tracing paper laid over a light table with a scale ruler and pencil",
    metrics: [
      { value: "72.4%", label: "Gate 1B BBox F1" },
      { value: "64.5%", label: "Tag F1" },
      { value: "26.7%", label: "Edge F1" },
      { value: "52.8%", label: "MMMU-Engineering" },
    ],
    text: "text-navy",
    dot: "bg-navy",
  },
];

const NOTES = [
  {
    title: "How it was trained",
    body: "Three stages in Halo 1.3.0. Stage 1: multimodal LoRA SFT on synthetic P&ID tiles, plant-graph tool episodes and SCADA/DCS tag matching. Stage 1.5: repaired SFT on 260 synthetic multi-sheet plants, with one-sentence context prefixes for 400 alarm-flood questions from 4 Nebius models (`397/400` kept). Stage 2: offline GRPO on 120 disjoint plants; 6 White Circle policies scored `1,116` completions and flagged `133`, and the flags entered the reward. Most of the gain comes from Stage 1.5: GRPO adds `0.74 pp` on E4B Gate 2 as an unmerged adapter, and the merged release solves one more Gate 2 task.",
  },
  {
    title: "Where 26B fell short",
    body: "On Gate 5 alarm-flood RCA, dense `E4B` solves `90.0%` and the 128-expert MoE solves `30.0%`: it finds the root cause (`79.2%`) but misses isolation valves (valve F1 `20.5`). Text-only GRPO cost mini-graph BBox F1: `81.7 → 72.4` on 26B-A4B and `68.8 → 62.2` on E4B.",
  },
  {
    title: "Operational boundary",
    body: "Both models are read-only engineering assistants. Crowded tags can still merge adjacent numbers (the serving code flags these for engineer review), and neither checkpoint should ever be wired directly to live PLC, DCS or SIS actuators.",
  },
];

function ModelCard({ model }: { model: Model }) {
  return (
    <article className={cn(SURFACE, "flex h-full flex-col overflow-hidden")}>
      <img
        src={model.image}
        alt={model.alt}
        width={1152}
        height={864}
        loading="lazy"
        decoding="async"
        className="aspect-[16/8] w-full border-b border-hairline object-cover"
      />
      <div className="flex flex-1 flex-col px-6 py-6 lg:px-7">
        <p className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
          <span className={cn("size-1.5 rounded-full", model.dot)} aria-hidden="true" />
          {model.role}
        </p>
        <h3 className="mt-3 text-[26px] font-bold leading-tight tracking-[-0.02em] text-ink">{model.name}</h3>
        <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted">
          <Rich>{model.body}</Rich>
        </p>
        <dl className="mt-6 grid grid-cols-2 border-t border-rule sm:grid-cols-4">
          {model.metrics.map((m) => (
            <div key={m.label} className="flex flex-col border-b border-hairline py-3.5 pr-3 sm:border-b-0">
              <dt className="order-2 mt-1.5 font-mono text-[10.5px] leading-snug text-ink-muted">{m.label}</dt>
              <dd className={cn("font-mono text-[19px] font-medium leading-none tracking-[-0.02em] tabular-nums", model.text)}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
        {/* Phones: 72px under the link keeps it clear of the Lovable badge. */}
        <div className="pb-[72px] sm:pb-0">
        <a
          href={`https://huggingface.co/${model.repo}`}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "mt-5 inline-flex items-center gap-2 border-b border-rule pb-0.5 font-mono text-[12px] font-medium transition-colors hover:border-current",
            model.text,
          )}
        >
          huggingface.co/{model.repo}
          <span aria-hidden="true">↗</span>
        </a>
        </div>
      </div>
    </article>
  );
}

export function Models() {
  return (
    <Section id="models">
      <SectionHead eyebrow="05 · TWO OPEN MODELS" title="Two open models, and what actually worked." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
        {MODELS.map((m, i) => (
          <Reveal key={m.name} delay={i * 100} className="h-full">
            <ModelCard model={m} />
          </Reveal>
        ))}
      </div>
      <Reveal>
        <h3 className="mt-14 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
          Honest engineering notes and limits
        </h3>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)] border-t border-rule md:grid-cols-3">
          {NOTES.map((n, i) => (
            <div
              key={n.title}
              className={cn(
                "border-b border-hairline py-6 md:border-b-0 md:px-6",
                i === 0 ? "md:pl-0" : "md:border-l md:border-hairline",
                i === NOTES.length - 1 && "md:pr-0",
              )}
            >
              <h4 className="text-[15px] font-bold text-ink">{n.title}</h4>
              <p className="mt-2.5 text-[13.5px] leading-[1.7] text-ink-muted">
                <Rich>{n.body}</Rich>
              </p>
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}
