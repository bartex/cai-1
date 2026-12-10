import { cn } from "@/lib/utils";
import { Eyebrow, Reveal, Rich, Section, SectionHead } from "./primitives";

type Model = {
  name: string;
  repo: string;
  kicker: string;
  title: string;
  body: string;
  image: string;
  alt: string;
  metrics: { value: string; label: string }[];
  text: string;
  bg: string;
  tint: string;
  specs: string[];
};

const MODELS: Model[] = [
  {
    name: "CAI-1-E4B",
    repo: "bartdarebel/cai-1-e4b",
    kicker: "DENSE · FROM GOOGLE/GEMMA-4-E4B-IT",
    title: "Small enough for the edge.",
    body: "A dense model sized for an edge IPC or an on-prem rack beside the control room. Spoken questions go straight into the native `audio_tower` and solve `8.0x` more tasks than base, and it works multi-step Alarm Flood RCA through to the root cause on `90.0%` of Gate 5.",
    image: "/images/card_e4b_edge.jpg",
    alt: "Rugged DIN-rail edge industrial PC with a push-to-talk microphone in a stainless-steel wall niche",
    metrics: [
      { value: "90.0%", label: "Gate 5 RCA" },
      { value: "84.4%", label: "Gate 2" },
      { value: "50.0%", label: "Spoken non-abs · 8.0x" },
      { value: "62.2%", label: "Gate 1B BBox F1" },
    ],
    text: "text-cypress",
    bg: "bg-cypress",
    tint: "bg-cypress/8 text-cypress",
    specs: ["Dense", "Edge IPC or on-prem rack", "Native audio_tower", "Apache 2.0"],
  },
  {
    name: "CAI-1-26B-A4B",
    repo: "bartdarebel/cai-1-26b-a4b",
    kicker: "128-EXPERT MOE · FROM GOOGLE/GEMMA-4-26B-A4B-IT",
    title: "Built for dense drawings.",
    body: "Higher P&ID OCR on held-out sheets: `64.5%` Tag F1 and `72.4%` BBox F1, with a pre-RL SFT peak of `77.1%` / `81.7%`. It also carries broader zero-shot engineering reasoning, `52.8%` on `MMMU-Engineering` with `96.7%` of Gate 4 kept, at about 4B active params per token.",
    image: "/images/card_26b_digitizer.jpg",
    alt: "ISA-5.1 P&ID drawing on tracing paper laid over a light table with a scale ruler and pencil",
    metrics: [
      { value: "72.4%", label: "Gate 1B BBox F1" },
      { value: "64.5%", label: "Gate 1B Tag F1" },
      { value: "52.8%", label: "MMMU-Engineering" },
      { value: "96.7%", label: "Gate 4 kept" },
    ],
    text: "text-navy",
    bg: "bg-navy",
    tint: "bg-navy/8 text-navy",
    specs: ["128-expert MoE", "~4B active params per token", "Dense drawings", "Apache 2.0"],
  },
];

function ModelCard({ model }: { model: Model }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-soft ring-1 ring-hairline transition-all duration-500 hover:-translate-y-1 hover:shadow-lift motion-reduce:hover:translate-y-0">
      <div className="relative m-3 aspect-[16/10] overflow-hidden rounded-2xl bg-cream">
        <img
          src={model.image}
          alt={model.alt}
          width={1152}
          height={864}
          loading="lazy"
          decoding="async"
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        />
        <span className="absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full bg-card/80 px-3 py-1.5 font-mono text-[10.5px] tracking-[0.04em] text-ink ring-1 ring-hairline backdrop-blur-xl">
          <span className={cn("size-1.5 shrink-0 rounded-full", model.bg)} aria-hidden="true" />
          <span className="truncate">{model.repo}</span>
        </span>
      </div>

      <div className="flex flex-1 flex-col px-6 pb-7 pt-5 lg:px-8">
        <span className={cn("h-1 w-12 rounded-full", model.bg)} aria-hidden="true" />
        <Eyebrow className={cn("mt-5", model.text)}>{model.kicker}</Eyebrow>
        <p className="mt-3 font-mono text-[13px] font-medium text-ink">{model.name}</p>
        <h3 className="mt-1 text-[clamp(1.6rem,2.6vw,2.25rem)] font-bold leading-[1.06] tracking-[-0.03em] text-ink">
          {model.title}
        </h3>
        <p className="mt-4 text-[15px] leading-[1.65] text-ink-muted">
          <Rich>{model.body}</Rich>
        </p>
        <ul className="mt-5 flex flex-wrap gap-2">
          {model.specs.map((spec) => (
            <li key={spec} className={cn("rounded-full px-3 py-1 font-mono text-[11px] font-medium", model.tint)}>
              {spec}
            </li>
          ))}
        </ul>
        <dl className="mt-6 grid grid-cols-2 gap-2.5">
          {model.metrics.map((m) => (
            <div key={m.label} className="flex flex-col-reverse rounded-xl bg-band px-4 py-4">
              <dt className="mt-1.5 font-mono text-[11px] text-ink-muted">{m.label}</dt>
              <dd className={cn("font-mono text-[26px] font-medium leading-none tracking-[-0.02em] tabular-nums", model.text)}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
        <a
          href={`https://huggingface.co/${model.repo}`}
          target="_blank"
          rel="noreferrer"
          className={cn(
            "group/link mt-6 inline-flex h-11 items-center justify-between gap-3 rounded-full px-5 font-mono text-[12px] font-medium ring-1 ring-hairline transition-all duration-300 hover:-translate-y-0.5 hover:shadow-soft motion-reduce:hover:translate-y-0",
            model.text,
          )}
        >
          <span className="min-w-0 truncate">huggingface.co/{model.repo}</span>
          <span aria-hidden="true" className="transition-transform duration-300 group-hover/link:translate-x-0.5">
            ↗
          </span>
        </a>
      </div>
    </article>
  );
}

export function Models() {
  return (
    <Section>
      <SectionHead eyebrow="02 · TWO MODELS" title="One for the edge, one for the table." />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        {MODELS.map((m, i) => (
          <Reveal key={m.name} delay={i * 120} className="h-full">
            <ModelCard model={m} />
          </Reveal>
        ))}
      </div>
    </Section>
  );
}
