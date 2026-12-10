import { cn } from "@/lib/utils";
import { Eyebrow, Rich, Section, SectionHead } from "./primitives";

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
  border: string;
  imageFirst: boolean;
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
    border: "border-cypress",
    imageFirst: true,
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
    border: "border-navy",
    imageFirst: false,
  },
];

function ModelRow({ model, first }: { model: Model; first: boolean }) {
  return (
    <article
      className={cn(
        "grid",
        !first && "border-t border-ink",
        model.imageFirst ? "lg:grid-cols-[55fr_45fr]" : "lg:grid-cols-[45fr_55fr]",
      )}
    >
      <div
        className={cn(
          "relative min-h-[300px] overflow-hidden bg-cream lg:min-h-[520px]",
          model.imageFirst ? "lg:border-r lg:border-ink" : "lg:order-2 lg:border-l lg:border-ink",
        )}
      >
        <img
          src={model.image}
          alt={model.alt}
          width={1152}
          height={864}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
        <span
          className={cn(
            "absolute left-4 top-4 max-w-[calc(100%-2rem)] truncate px-2.5 py-1.5 font-mono text-[10.5px] tracking-[0.04em] text-primary-foreground",
            model.bg,
          )}
        >
          {model.name} · {model.repo}
        </span>
      </div>

      <div className="flex flex-col border-t border-ink bg-background lg:border-t-0">
        <div className={cn("h-[3px]", model.bg)} aria-hidden="true" />
        <div className="flex-1 px-6 py-9 lg:px-10 lg:py-12">
          <Eyebrow className={model.text}>{model.kicker}</Eyebrow>
          <h3 className="mt-4 text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-ink">
            {model.title}
          </h3>
          <p className="mt-4 max-w-[34rem] text-[15px] leading-[1.65] text-ink-muted">
            <Rich>{model.body}</Rich>
          </p>
          <a
            href={`https://huggingface.co/${model.repo}`}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "mt-6 inline-flex items-center gap-1.5 border-b pb-0.5 font-mono text-[12px] font-medium",
              model.text,
              model.border,
            )}
          >
            huggingface.co/{model.repo} <span aria-hidden="true">↗</span>
          </a>
        </div>
        <dl className="grid grid-cols-2 gap-px border-t border-rule bg-rule">
          {model.metrics.map((m) => (
            <div key={m.label} className="flex flex-col-reverse bg-background px-6 py-5 lg:px-10">
              <dt className="mt-1.5 font-mono text-[11px] text-ink-muted">{m.label}</dt>
              <dd className={cn("font-mono text-[26px] font-medium leading-none tracking-[-0.02em] tabular-nums", model.text)}>
                {m.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </article>
  );
}

export function Models() {
  return (
    <Section band>
      <SectionHead eyebrow="02 · TWO MODELS" title="One for the edge, one for the table." />
      <div className="border border-ink bg-background">
        {MODELS.map((m, i) => (
          <ModelRow key={m.name} model={m} first={i === 0} />
        ))}
      </div>
    </Section>
  );
}
