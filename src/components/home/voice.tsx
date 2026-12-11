import { useEffect, useRef, useState } from "react";
import { Metrics, Reveal, Section, SectionHead } from "./primitives";

const BARS = Array.from({ length: 110 }, (_, i) => {
  const speech = Math.abs(Math.sin(i * 0.19 + 0.4)) * 0.55 + Math.abs(Math.sin(i * 1.73)) * 0.45;
  const pause = Math.sin(i * 0.071 + 1.2) > 0.86 ? 0.25 : 1;
  return Math.max(0.12, Math.min(1, speech * pause));
});
const SWEEP_MS = 4200;
const RESTING = 0.58;

const ANSWER =
  '{"abstain": false, "answer": "On sheet 0, non-valve tags connected to PT-14087: RE-1403, TE-14090A, PT-14088, PT-14086. Check: MSIV-1402: other non-valve [RE-1403, TE-140...';

const METRICS = [
  { value: "6.3% → 50.0%", label: "Spoken questions answered", note: "1 to 8 of 16" },
  { value: "37.5% → 66.7%", label: "All 24 spoken tasks", note: "traps included" },
  { value: "0%", label: "Audio in training", note: "no ASR in the loop" },
];

function chirp() {
  try {
    const ctx = new AudioContext();
    [520, 660, 780].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.11;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.02);
      gain.gain.linearRampToValueAtTime(0, t + 0.1);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.11);
    });
    window.setTimeout(() => void ctx.close(), 800);
  } catch {
    // No audio device: the sweep still plays.
  }
}

function Bars({ className }: { className: string }) {
  return (
    <div className="flex size-full items-center gap-[2px]">
      {BARS.map((h, i) => (
        <span key={i} className={`min-w-0 flex-1 rounded-full ${className}`} style={{ height: `${h * 100}%` }} />
      ))}
    </div>
  );
}

export function Voice() {
  const played = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  const [playing, setPlaying] = useState(false);

  const paint = (p: number) => {
    if (played.current) played.current.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`;
  };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const play = () => {
    cancelAnimationFrame(raf.current);
    chirp();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      paint(1);
      return;
    }
    setPlaying(true);
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / SWEEP_MS);
      paint(p);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else setPlaying(false);
    };
    raf.current = requestAnimationFrame(tick);
  };

  return (
    <Section id="voice">
      <SectionHead
        eyebrow="03 · ZERO-SHOT NATIVE AUDIO"
        title="Audio in, tool call out."
        body="We put zero audio clips in training. Feeding raw 16 kHz WAV directly into Gemma 4's native `audio_tower` (no Whisper, no transcript in between) lifted spoken plant-graph accuracy from 1 of 16 to 8 of 16 answered."
      />
      <Reveal>
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 border-y border-rule py-5 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,300px)] lg:gap-8">
          <button
            type="button"
            onClick={play}
            disabled={playing}
            className="inline-flex h-9 w-[92px] items-center justify-center gap-2 justify-self-start rounded-full bg-ink text-[13px] font-medium text-primary-foreground transition-opacity duration-200 hover:opacity-90 disabled:opacity-60"
          >
            <span aria-hidden="true" className="text-[9px]">
              ▶
            </span>
            {playing ? "Playing" : "Play"}
          </button>
          <div className="relative h-14 min-w-0" role="img" aria-label="Waveform of the spoken question, 27.4 seconds">
            <Bars className="bg-wave" />
            <div ref={played} className="absolute inset-0" style={{ clipPath: `inset(0 ${(1 - RESTING) * 100}% 0 0)` }}>
              <Bars className="bg-cypress" />
            </div>
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              CAI-1-E4B · 3 TOOL CALLS
            </p>
            <p className="mt-2 break-words rounded-md border border-hairline bg-card px-3 py-2 font-mono text-[10.5px] leading-[1.6] text-ink">
              {ANSWER}
            </p>
          </div>
        </div>

        <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 font-mono text-[11.5px] text-ink">
          <li className="rounded-md border border-hairline bg-card px-2.5 py-1.5">16 kHz WAV · 27.4 s</li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="rounded-md border border-hairline bg-card px-2.5 py-1.5">
            <span className="text-destructive/80 line-through">Whisper ASR</span>
            <span className="sr-only"> (not used)</span>
          </li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="rounded-md border border-navy/25 bg-navy-tint px-2.5 py-1.5 text-navy">Gemma 4 audio_tower</li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="rounded-md border border-hairline bg-card px-2.5 py-1.5">tool_call find_sheet_by_tag</li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="rounded-md border border-cypress-line bg-cypress-tint px-2.5 py-1.5 text-cypress">MSIV-1402 · count 1</li>
        </ol>
      </Reveal>
      <Metrics items={METRICS} />
    </Section>
  );
}
