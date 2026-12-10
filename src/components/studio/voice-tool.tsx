import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { toClip, type AudioClip } from "./api";

const BARS = 28;
const MAX_SECONDS = 30;
const PROMPTS = [
  "Which valves are directly connected to ACC-PU-151?",
  "What is the relief pressure setpoint of ACC PID 150-1?",
];

export function VoiceInput({
  clip,
  onClip,
  busy,
}: {
  clip: AudioClip | null;
  onClip: (c: AudioClip | null) => void;
  busy: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [levels, setLevels] = useState<number[]>(() => Array.from({ length: BARS }, () => 0));
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => cleanup.current?.(), []);

  const accept = async (blob: Blob, name: string) => {
    setWorking(true);
    try {
      if (clip) URL.revokeObjectURL(clip.url);
      onClip(await toClip(blob, name));
      setError(null);
    } catch {
      setError("That audio could not be read. Try recording again or choose a .wav file.");
    } finally {
      setWorking(false);
    }
  };

  const start = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow it in the browser, or upload a .wav file instead.");
      return;
    }
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 128;
    ctx.createMediaStreamSource(stream).connect(analyser);
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    const t0 = performance.now();
    let raf = 0;
    const tick = () => {
      analyser.getByteFrequencyData(bins);
      setLevels(Array.from({ length: BARS }, (_, i) => (bins[i + 2] ?? 0) / 255));
      const elapsed = (performance.now() - t0) / 1000;
      setSeconds(elapsed);
      if (elapsed >= MAX_SECONDS) {
        rec.stop();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    const stopAll = () => {
      cancelAnimationFrame(raf);
      stream.getTracks().forEach((t) => t.stop());
      void ctx.close();
      cleanup.current = null;
    };
    cleanup.current = stopAll;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      stopAll();
      setRecording(false);
      setLevels(Array.from({ length: BARS }, () => 0));
      void accept(new Blob(chunks, { type: rec.mimeType }), "recording.wav");
    };
    recorder.current = rec;
    rec.start();
    setRecording(true);
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  };

  return (
    <div>
      <div className="flex flex-col items-center gap-5 rounded-xl bg-band/60 px-5 py-8 ring-1 ring-hairline">
        <button
          type="button"
          disabled={busy || working}
          onClick={recording ? stop : () => void start()}
          aria-pressed={recording}
          className={cn(
            "flex size-20 items-center justify-center rounded-full text-[13px] font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift disabled:pointer-events-none disabled:opacity-40 motion-reduce:hover:translate-y-0",
            recording ? "bg-navy" : "bg-cypress hover:bg-cypress-hover",
          )}
        >
          {recording ? "Stop" : "Record"}
        </button>
        <div className="flex h-14 w-full max-w-md items-center justify-center gap-[3px]" aria-hidden="true">
          {levels.map((level, i) => (
            <span
              key={i}
              className={cn("w-1.5 rounded-full transition-[height] duration-75", recording ? "bg-cypress-tint" : "bg-rule")}
              style={{ height: `${Math.max(6, level * 100)}%` }}
            />
          ))}
        </div>
        <p className="font-mono text-[12px] tabular-nums text-ink-muted" aria-live="polite">
          {recording
            ? `Recording ${seconds.toFixed(1)}s of ${MAX_SECONDS}s`
            : working
              ? "Encoding 16 kHz mono PCM WAV..."
              : clip
                ? `Ready · ${clip.name} · ${clip.seconds.toFixed(1)}s · 16 kHz mono WAV`
                : "Record a question, or upload a .wav file"}
        </p>
        {clip && !recording ? <audio controls src={clip.url} className="h-9 w-full max-w-md" /> : null}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            disabled={busy || recording || working}
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 items-center rounded-full px-4 font-mono text-[11px] text-ink ring-1 ring-hairline transition-colors hover:bg-band disabled:opacity-40"
          >
            Upload .wav
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".wav,audio/wav,audio/x-wav,audio/*"
            className="sr-only"
            aria-label="Upload audio file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (!file) return;
              if (file.size > 10 * 1024 * 1024) {
                setError("That file is over 10 MB. Choose a shorter clip.");
                return;
              }
              void accept(file, file.name);
            }}
          />
        </div>
        {error ? <p className="text-center text-[12.5px] text-amber">{error}</p> : null}
      </div>

      <p className="mt-5 font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">
        Try saying · audio goes straight into audio_tower, 0% Whisper
      </p>
      <ul className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        {PROMPTS.map((prompt) => (
          <li key={prompt} className="rounded-xl px-3.5 py-3 text-[13px] leading-relaxed text-ink ring-1 ring-hairline">
            "{prompt}"
          </li>
        ))}
      </ul>
    </div>
  );
}
