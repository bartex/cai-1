import { useCallback, useEffect, useRef, useState } from "react";
import { Reveal, Section, SectionHead } from "./primitives";

const FIGURES = [
  {
    src: "/charts/cai1_gate2_progression.png",
    label: "Figure 01",
    title: "Gate 2 Plant-Graph Progression",
    alt: "Line charts of Gate 2 task accuracy by stage: CAI-1-E4B rises from 30.4 to 84.4 and CAI-1-26B-A4B from 52.6 to 84.4",
  },
  {
    src: "/charts/cai1_drawings_and_rca.png",
    label: "Figure 02",
    title: "Unseen Drawings & Alarm Flood RCA",
    alt: "Chart of held-out OPEN100 drawing scores and Gate 5 alarm-flood root cause accuracy for both CAI-1 models",
  },
  {
    src: "/charts/cai1_zero_shot_transfer.png",
    label: "Figure 03",
    title: "Zero-Shot Transfer (MMMU & Native Voice)",
    alt: "Chart of zero-shot transfer results on MMMU-Engineering and native voice questions",
  },
  {
    src: "/charts/cai1_judges_and_safety.png",
    label: "Figure 04",
    title: "Blind Pairwise Judges & Safety Retention",
    alt: "Chart of blind pairwise judge verdicts and safety retention",
  },
] as const;

function Lightbox({
  index,
  onClose,
  onStep,
}: {
  index: number;
  onClose: () => void;
  onStep: (delta: number) => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const fig = FIGURES[index];

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onStep(1);
      if (e.key === "ArrowLeft") onStep(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, onStep]);

  if (!fig) return null;
  const control =
    "inline-flex h-10 items-center justify-center rounded-full bg-card/90 px-4 font-mono text-[12px] text-ink ring-1 ring-hairline backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-card motion-reduce:hover:translate-y-0";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${fig.label} · ${fig.title}`}
      className="fixed inset-0 z-[70] flex cursor-zoom-out flex-col items-center justify-center gap-4 bg-ink/80 p-3 backdrop-blur-md sm:p-8"
      onClick={onClose}
    >
      <img
        src={fig.src}
        alt={fig.alt}
        width={1500}
        height={690}
        onClick={(e) => e.stopPropagation()}
        className="h-auto max-h-[80vh] w-auto max-w-full cursor-default rounded-2xl bg-cream shadow-lift"
      />
      <div
        className="flex w-full max-w-[1500px] cursor-default flex-wrap items-center justify-between gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 font-mono text-[12px] text-primary-foreground">
          {fig.label} · {fig.title}
        </p>
        <div className="flex gap-2">
          <button type="button" className={control} onClick={() => onStep(-1)} aria-label="Previous figure">
            ←
          </button>
          <button type="button" className={control} onClick={() => onStep(1)} aria-label="Next figure">
            →
          </button>
          <button ref={closeRef} type="button" className={control} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function Benchmarks() {
  const [open, setOpen] = useState<number | null>(null);
  const trigger = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    setOpen(null);
    trigger.current?.focus();
  }, []);
  const step = useCallback((delta: number) => {
    setOpen((i) => (i === null ? i : (i + delta + FIGURES.length) % FIGURES.length));
  }, []);

  return (
    <Section id="benchmarks" wash="cypress">
      <SectionHead
        eyebrow="04 · BENCHMARKS"
        title="Held out, every one."
        note="Every benchmark is held out: PID2Graph OPEN100 (CC BY-SA 4.0) and MMMU never entered training. Click a figure to inspect it full size."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2">
        {FIGURES.map((fig, i) => (
          <Reveal key={fig.src} delay={(i % 2) * 120}>
            <figure>
              <button
                type="button"
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  setOpen(i);
                }}
                aria-label={`Zoom ${fig.label}: ${fig.title}`}
                className="block w-full cursor-zoom-in rounded-2xl bg-cream p-3 shadow-soft ring-1 ring-hairline transition-all duration-500 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress motion-reduce:hover:translate-y-0"
              >
                <img
                  src={fig.src}
                  alt={fig.alt}
                  width={1500}
                  height={690}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full rounded-xl"
                />
              </button>
              <figcaption className="mt-3 flex items-baseline gap-2.5 px-1 text-[13.5px] text-ink">
                <span className="shrink-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-cypress">
                  {fig.label}
                </span>
                <span className="min-w-0 font-medium">{fig.title}</span>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
      {open !== null ? <Lightbox index={open} onClose={close} onStep={step} /> : null}
    </Section>
  );
}
