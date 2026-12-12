import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { markGpuReady } from "@/lib/gpu-status";
import { API_BASE, ApiError, MODELS, normalizeGraph, postJson, toBase64, type GraphResult } from "@/components/studio/api";
import { Metrics, Reveal, Section, SectionHead } from "./primitives";

// The real spoken question g2_isol_24, a 16 kHz WAV served by the model service.
const CLIP_URL = `${API_BASE}/api/audio/sample`;
const CLIP_NAME = "g2_isol_24.wav";
const BAR_COUNT = 120;

const SAVED_ANSWER =
  '{"abstain": false, "answer": "On sheet 0, non-valve tags connected to PT-14087: RE-1403, TE-14090A, PT-14088, PT-14086. Check: MSIV-1402: other non-valve [RE-1403, TE-140...';

const METRICS = [
  { value: "6.3% → 50.0%", label: "Spoken questions answered", note: "1 to 8 of 16" },
  { value: "37.5% → 66.7%", label: "All 24 spoken tasks", note: "traps included" },
  { value: "0%", label: "Audio in training", note: "no ASR in the loop" },
];

type Clip = { peaks: number[]; seconds: number };
type Live = { state: "idle" } | { state: "running"; since: number } | { state: "done"; result: GraphResult } | { state: "failed"; message: string };

/** 120 peak values of the clip, each the loudest sample in its slice, scaled so the loudest is 1. */
function peaksOf(samples: Float32Array): number[] {
  const size = Math.max(1, Math.floor(samples.length / BAR_COUNT));
  const peaks: number[] = [];
  for (let b = 0; b < BAR_COUNT; b++) {
    let max = 0;
    for (let i = b * size; i < Math.min(samples.length, (b + 1) * size); i++) max = Math.max(max, Math.abs(samples[i] ?? 0));
    peaks.push(max);
  }
  const top = Math.max(...peaks, 1e-6);
  return peaks.map((p) => p / top);
}

function Bars({ peaks, className }: { peaks: number[]; className: string }) {
  return (
    <div className="flex size-full items-center gap-[2px]">
      {peaks.map((h, i) => (
        <span key={i} className={cn("min-w-0 flex-1 rounded-full", className)} style={{ height: `${Math.max(4, h * 100)}%` }} />
      ))}
    </div>
  );
}

/** `tag="PT-14087"` becomes `"PT-14087"`, so a step reads like a call. */
const callArgs = (args: string) => args.replace(/\b\w+=/g, "");

export function Voice() {
  const audio = useRef<HTMLAudioElement>(null);
  const played = useRef<HTMLDivElement>(null);
  const wav = useRef<ArrayBuffer | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState<Live>({ state: "idle" });
  const [waited, setWaited] = useState(0);
  const abort = useRef<AbortController | null>(null);

  // Fetch the WAV once: its samples draw the waveform, its bytes feed the live run.
  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      const res = await fetch(CLIP_URL, { signal: controller.signal });
      if (!res.ok) throw new Error(`clip ${res.status}`);
      const bytes = await res.arrayBuffer();
      wav.current = bytes;
      const ctx = new AudioContext();
      try {
        const decoded = await ctx.decodeAudioData(bytes.slice(0));
        setClip({ peaks: peaksOf(decoded.getChannelData(0)), seconds: decoded.duration });
      } finally {
        void ctx.close();
      }
    })().catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => {
      controller.abort();
      abort.current?.abort();
    };
  }, []);

  const paint = () => {
    const el = audio.current;
    if (!el || !played.current) return;
    const p = el.duration > 0 ? Math.min(1, el.currentTime / el.duration) : 0;
    played.current.style.clipPath = `inset(0 ${(1 - p) * 100}% 0 0)`;
  };
  // The played part follows the clip on every animation frame.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      paint();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    if (live.state !== "running") return;
    const id = window.setInterval(() => setWaited((Date.now() - live.since) / 1000), 250);
    return () => window.clearInterval(id);
  }, [live]);

  const ready = clip !== null && !failed;
  const toggle = () => {
    const el = audio.current;
    if (!el || !ready) return;
    if (el.paused) el.play().catch(() => setFailed(true));
    else el.pause();
  };
  const seek = (clientX: number, box: DOMRect) => {
    const el = audio.current;
    if (!el || !ready || !(el.duration > 0)) return;
    el.currentTime = Math.min(1, Math.max(0, (clientX - box.left) / box.width)) * el.duration;
    paint();
  };

  const runLive = async () => {
    const bytes = wav.current;
    if (!bytes || live.state === "running") return;
    const controller = new AbortController();
    abort.current = controller;
    const timer = window.setTimeout(() => controller.abort(), 240_000);
    setWaited(0);
    setLive({ state: "running", since: Date.now() });
    try {
      const body = { model: MODELS.e4b.id, audio_b64: toBase64(bytes), sample_audio: CLIP_NAME };
      const result = normalizeGraph(await postJson("/api/graph/run", body, controller.signal));
      markGpuReady();
      setLive({ state: "done", result });
    } catch (err) {
      setLive({
        state: "failed",
        message: err instanceof ApiError ? err.message : "The live run did not finish. Try again in a moment.",
      });
    } finally {
      window.clearTimeout(timer);
    }
  };

  const result = live.state === "done" ? live.result : null;

  return (
    <Section id="voice">
      <SectionHead
        eyebrow="03 · ZERO-SHOT NATIVE AUDIO"
        title="Audio in, tool call out."
        body="I put no audio in training. Feeding the raw 16 kHz WAV straight into Gemma 4's native `audio_tower` (no Whisper, no transcript in between) lifted answered spoken plant-graph questions from 1 of 16 to 8 of 16. Single seed."
      />
      <Reveal>
        <audio
          ref={audio}
          src={CLIP_URL}
          crossOrigin="anonymous"
          preload="metadata"
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => {
            setPlaying(false);
            paint();
          }}
          onError={() => setFailed(true)}
          className="hidden"
        />
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-5 border-y border-rule py-5 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,320px)] lg:gap-8">
          <div className="flex flex-wrap items-center gap-2 lg:flex-col lg:items-stretch">
            <button
              type="button"
              onClick={toggle}
              disabled={!ready}
              aria-pressed={playing}
              className="inline-flex h-9 min-w-[92px] items-center justify-center gap-2 whitespace-nowrap rounded-full bg-ink px-4 text-[13px] font-medium text-primary-foreground transition-opacity duration-200 hover:opacity-90 disabled:opacity-50"
            >
              {failed ? (
                "Clip unavailable"
              ) : !clip ? (
                "Loading clip"
              ) : (
                <>
                  <span aria-hidden="true" className="text-[9px]">
                    {playing ? "❚❚" : "▶"}
                  </span>
                  {playing ? "Pause" : "Play"}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => void runLive()}
              disabled={!ready || live.state === "running"}
              className="inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-rule bg-card px-4 text-[13px] font-medium text-ink transition-colors duration-200 hover:bg-band disabled:opacity-50"
            >
              Run this WAV live <span aria-hidden="true">▸</span>
            </button>
          </div>

          {ready ? (
            <div
              className="relative h-14 min-w-0 cursor-pointer"
              role="img"
              aria-label={`Waveform of the spoken question, ${clip.seconds.toFixed(1)} seconds. Click to seek.`}
              onClick={(e) => seek(e.clientX, e.currentTarget.getBoundingClientRect())}
            >
              <Bars peaks={clip.peaks} className="bg-wave" />
              <div ref={played} className="absolute inset-0" style={{ clipPath: "inset(0 100% 0 0)" }}>
                <Bars peaks={clip.peaks} className="bg-cypress" />
              </div>
            </div>
          ) : (
            <p className="flex h-14 min-w-0 items-center font-mono text-[11px] text-ink-muted">
              {failed ? "The recorded question could not be loaded from the model service." : "Loading the recorded question"}
            </p>
          )}

          <div className="min-w-0" aria-live="polite">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-ink-muted">
              CAI-1-E4B · {result ? "LIVE RUN" : live.state === "running" ? "RUNNING" : "3 TOOL CALLS · SAVED RUN"}
            </p>
            {live.state === "running" ? (
              <p className="mt-2 rounded-md border border-hairline bg-card px-3 py-2 font-mono text-[10.5px] leading-[1.6] text-ink" role="status">
                Running on CAI-1-E4B audio_tower... <span className="tabular-nums text-ink-muted">{waited.toFixed(0)} s</span>
                {waited > 8 ? <span className="block text-ink-muted">First live run wakes the GPU</span> : null}
              </p>
            ) : result ? (
              <div className="mt-2 rounded-md border border-hairline bg-card px-3 py-2 font-mono text-[10.5px] leading-[1.6] text-ink">
                <ol>
                  {result.turns.map((t, i) => (
                    <li key={i} className="break-words">
                      <span className="tabular-nums text-ink-muted">{String(i + 1).padStart(2, "0")}</span>{" "}
                      <span className="text-navy">{t.tool}</span>({callArgs(t.args)})
                    </li>
                  ))}
                </ol>
                <p className={cn("mt-1.5 break-words font-sans text-[13px] font-medium leading-snug", result.abstain ? "text-amber" : "text-ink")}>
                  {result.abstain ? "ABSTAIN · INSUFFICIENT_DATA" : (result.answer ?? "No answer text was returned.")}
                </p>
                {result.tags.length > 0 ? (
                  <ul className="mt-1.5 flex flex-wrap gap-1">
                    {result.tags.map((tag) => (
                      <li key={tag} className="whitespace-nowrap rounded-full border border-cypress-line bg-cypress-tint px-2 py-px font-medium text-cypress">
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <p className="mt-1.5 tabular-nums text-ink-muted">
                  {result.toolCalls} tool calls{result.latency === null ? "" : ` · ${result.latency.toFixed(1)} s`}
                </p>
              </div>
            ) : (
              <p className="mt-2 break-words rounded-md border border-hairline bg-card px-3 py-2 font-mono text-[10.5px] leading-[1.6] text-ink">
                {SAVED_ANSWER}
              </p>
            )}
            {live.state === "failed" ? <p className="mt-2 text-[12.5px] leading-snug text-amber">{live.message}</p> : null}
          </div>
        </div>

        <ol className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-2 font-mono text-[11.5px] text-ink">
          <li className="whitespace-nowrap rounded-md border border-hairline bg-card px-2.5 py-1.5">
            16 kHz WAV{clip ? ` · ${clip.seconds.toFixed(1)} s` : ""}
          </li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="whitespace-nowrap rounded-md border border-hairline bg-card px-2.5 py-1.5">
            <span className="text-destructive/80 line-through">Whisper ASR</span>
            <span className="sr-only"> (not used)</span>
          </li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="whitespace-nowrap rounded-md border border-navy/25 bg-navy-tint px-2.5 py-1.5 text-navy">Gemma 4 audio_tower</li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="whitespace-nowrap rounded-md border border-hairline bg-card px-2.5 py-1.5">tool_call find_sheet_by_tag</li>
          <li aria-hidden="true" className="text-ink-muted">→</li>
          <li className="whitespace-nowrap rounded-md border border-cypress-line bg-cypress-tint px-2.5 py-1.5 text-cypress">MSIV-1402 · count 1</li>
        </ol>
      </Reveal>
      <Metrics items={METRICS} />
    </Section>
  );
}
