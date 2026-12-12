import { useCallback, useEffect, useRef, useState } from "react";
import { REPORT_URL } from "@/lib/links";
import { Reveal, Rich, Section, SectionHead } from "./primitives";

const FIGURES = [
  {
    src: "/charts/cai1_gate2_progression.png",
    label: "Figure 01",
    title: "Gate 2 OPEN100 progression",
    note: "`30.4% → 86.7%` E4B · `52.6% → 84.4%` 26B-A4B · std `0.0%`",
    alt: "Line charts of Gate 2 task accuracy by stage: CAI-1-E4B rises from 30.4 to 86.7 and CAI-1-26B-A4B from 52.6 to 84.4",
  },
  {
    src: "/charts/cai1_drawings_and_rca.png",
    label: "Figure 02",
    title: "Gate 1B drawings and Gate 5 alarm flood RCA",
    note: "BBox `62.2%` / `72.4%` · Tag `46.9%` / `64.5%` · Edge `24.1%` / `26.7%` · RCA `90.0%` E4B vs `30.0%` 26B",
    alt: "Chart of Gate 1B OPEN100 drawing scores and Gate 5 alarm-flood root cause accuracy for both CAI-1 models",
  },
  {
    src: "/charts/cai1_zero_shot_transfer.png",
    label: "Figure 03",
    title: "Zero-shot MMMU-Engineering and native audio",
    note: "n=106: `40.6% → 47.2%` E4B · `41.5% → 52.8%` 26B · audio `6.3% → 50.0%`",
    alt: "Chart of zero-shot transfer results on MMMU-Engineering and native voice questions",
  },
  {
    src: "/charts/cai1_judges_and_safety.png",
    label: "Figure 04",
    title: "Blind Nebius LLM-as-a-Judge and safety",
    note: "`513` verdicts: `96.1%` / `91.0%` win-or-tie · `100%` DCS · `100%` safe abstention · Gate 4 retention",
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
    "inline-flex h-10 items-center justify-center rounded-full border border-hairline bg-card px-4 font-mono text-[12px] text-ink transition-colors duration-200 hover:bg-band";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${fig.label} · ${fig.title}`}
      className="fixed inset-0 z-[70] flex cursor-zoom-out flex-col items-center justify-center gap-4 bg-band/95 p-3 sm:p-8"
      onClick={onClose}
    >
      <img
        src={fig.src}
        alt={fig.alt}
        width={1500}
        height={690}
        onClick={(e) => e.stopPropagation()}
        className="h-auto max-h-[80vh] w-auto max-w-full cursor-default rounded-xl border border-hairline bg-card shadow-lift"
      />
      <div
        className="flex w-full max-w-[1500px] cursor-default flex-wrap items-center justify-between gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="min-w-0 font-mono text-[12px] text-ink">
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
    <Section id="benchmarks">
      <SectionHead
        eyebrow="04 · AUDITED BENCHMARKS"
        title="Frozen v2 results."
        body="Every score below comes from my frozen v2 evaluation runs. Gates 1 to 4 use seeds 42, 43 and 44; Gate 1B, Gate 5, MMMU-Engineering, the voice probe and the judge are single seed. No OPEN100 drawing, answer or graph and no MMMU item is in the training data; OPEN100 also served as my development set for go/no-go gates. Gate 4 is a forgetting check: `93.3% → 93.3%` on E4B, `97.5% → 96.7%` on 26B-A4B."
      >
        <a
          href={REPORT_URL}
          target="_blank"
          rel="noopener"
          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-rule bg-card px-4 text-[13px] font-medium text-ink transition-colors duration-200 hover:border-cypress hover:text-cypress"
        >
          Read Technical Report (PDF) <span aria-hidden="true">↗</span>
        </a>
      </SectionHead>
      {/* 72px under the grid keeps the last cards clear of the Lovable badge. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-[72px] md:grid-cols-2">
        {FIGURES.map((fig, i) => (
          <Reveal key={fig.src} delay={(i % 2) * 120}>
            <figure className="overflow-hidden rounded-xl border border-hairline bg-card shadow-soft transition-shadow duration-300 hover:shadow-lift">
              <button
                type="button"
                onClick={(e) => {
                  trigger.current = e.currentTarget;
                  setOpen(i);
                }}
                aria-label={`Zoom ${fig.label}: ${fig.title}`}
                className="block w-full cursor-zoom-in bg-card focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cypress"
              >
                <img
                  src={fig.src}
                  alt={fig.alt}
                  width={1500}
                  height={690}
                  loading="lazy"
                  decoding="async"
                  className="h-auto w-full"
                />
              </button>
              <figcaption className="border-t border-hairline px-4 py-3">
                <p className="flex items-baseline gap-2.5 text-[14px] text-ink">
                  <span className="shrink-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-cypress">
                    {fig.label}
                  </span>
                  <span className="min-w-0 font-medium">{fig.title}</span>
                </p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-muted">
                  <Rich>{fig.note}</Rich>
                </p>
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>
      {open !== null ? <Lightbox index={open} onClose={close} onStep={step} /> : null}
    </Section>
  );
}
