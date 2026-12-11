import { ArrowUp, Mic, Square } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import { markGpuReady, useGpuStatus } from "@/lib/gpu-status";
import { SheetMini, type SheetMark, type Tone } from "@/components/sheet-view";
import { ApiError, FALLBACK_SHEETS, MODEL, PROMPTS, normalizeGraph, postJson, toWavBase64, type GraphResult } from "./api";
import { SAMPLE_TRAP } from "./sample-data";

const CARD = "rounded-lg border border-hairline bg-card shadow-soft";
const TIMEOUT_MS = 240_000;
const MAX_SECONDS = 30;
const DEFAULT_SHEETS = ["0", "2", "4"];
const SHEET_TITLE = new Map(FALLBACK_SHEETS.map((s) => [s.id, `Sheet ${s.id} · ${s.number}`]));

type Shown = { result: GraphResult; live: boolean; asked: string };

const delay = (i: number) => ({ "--turn-delay": `${i * 160}ms` }) as CSSProperties;

export function AgentDesk() {
  const gpu = useGpuStatus();
  const [text, setText] = useState<string>(PROMPTS[2].question);
  const [shown, setShown] = useState<Shown>(() => ({
    result: normalizeGraph(SAMPLE_TRAP),
    live: false,
    asked: PROMPTS[2].question,
  }));
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState<{ startedAt: number; asked: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopMic = useRef<(() => void) | null>(null);

  useEffect(
    () => () => {
      abort.current?.abort();
      stopMic.current?.();
    },
    [],
  );
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((Date.now() - running.startedAt) / 1000), 100);
    return () => window.clearInterval(id);
  }, [running]);

  const busy = running !== null;

  const ask = async (body: { question: string } | { audio_b64: string }, asked: string) => {
    if (busy) return;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setError(null);
    setElapsed(0);
    setRunning({ startedAt: Date.now(), asked });
    try {
      const result = normalizeGraph(await postJson("/api/graph/run", body, controller.signal));
      markGpuReady();
      setShown({ result, live: true, asked });
      setRun((n) => n + 1);
    } catch (err) {
      if (timedOut) setError("No answer within 4 minutes. Try again in a moment.");
      else if (!controller.signal.aborted)
        setError(err instanceof ApiError ? err.message : "The run failed unexpectedly. Try again.");
    } finally {
      window.clearTimeout(timer);
      setRunning(null);
    }
  };

  const send = () => {
    const question = text.trim();
    if (question) void ask({ question }, question);
  };

  const record = async () => {
    setError(null);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access was blocked. Allow it in the browser, or type the question instead.");
      return;
    }
    const chunks: Blob[] = [];
    const rec = new MediaRecorder(stream);
    const t0 = performance.now();
    const tick = window.setInterval(() => {
      const s = (performance.now() - t0) / 1000;
      setSeconds(s);
      if (s >= MAX_SECONDS && rec.state === "recording") rec.stop();
    }, 100);
    const release = () => {
      window.clearInterval(tick);
      stream.getTracks().forEach((t) => t.stop());
      stopMic.current = null;
    };
    stopMic.current = release;
    rec.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    rec.onstop = () => {
      release();
      setRecording(false);
      toWavBase64(new Blob(chunks, { type: rec.mimeType })).then(
        ({ b64, seconds: length }) => void ask({ audio_b64: b64 }, `Spoken question · ${length.toFixed(1)} s · 16 kHz mono WAV`),
        () => setError("That recording could not be read. Try again."),
      );
    };
    recorder.current = rec;
    rec.start();
    setSeconds(0);
    setRecording(true);
  };

  const { result, live } = shown;
  const ids = [...result.sheetIds, ...DEFAULT_SHEETS].filter((id, i, all) => all.indexOf(id) === i).slice(0, 3);
  const tone: Tone = result.abstain ? "amber" : "cypress";
  const marks: SheetMark[] = [
    ...result.askedTags.map((tag) => ({ tag, tone: result.abstain ? ("amber" as const) : ("navy" as const) })),
    ...result.tags.map((tag) => ({ tag, tone: "cypress" as const })),
  ];
  const origin = result.askedTags[0];
  const routes: [string, string][] = result.abstain
    ? []
    : result.path
      ? [result.path]
      : origin
        ? result.tags.slice(0, 4).map((tag): [string, string] => [origin, tag])
        : [];

  return (
    <div className="bg-band lg:relative lg:h-full">
      <div className="flex flex-col gap-3 p-3 lg:absolute lg:inset-y-0 lg:left-0 lg:right-[392px]">
        <p className={cn(CARD, "self-start px-3 py-2 font-mono text-[11px] text-ink-muted")}>
          <b className="font-medium text-ink">Plant graph</b> · 12 OPEN100 sheets · 4,629 nodes · read-only tools
        </p>

        <div className="flex min-h-0 flex-1 items-center justify-center lg:overflow-y-auto">
          <div className={cn(CARD, "w-full max-w-[980px]")}>
            <div key={run} className="grid grid-cols-[minmax(0,1fr)] gap-3 p-3 sm:grid-cols-3">
              {ids.map((id) => {
                const touched = result.sheetIds.includes(id);
                return (
                  <SheetMini
                    key={id}
                    id={id}
                    source="live"
                    title={SHEET_TITLE.get(id) ?? `Sheet ${id}`}
                    tone={touched ? tone : undefined}
                    marks={touched ? marks : []}
                    routes={touched ? routes : []}
                  />
                );
              })}
            </div>
            <p className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-hairline px-4 py-2.5 font-mono text-[10.5px] text-ink-muted">
              <span className="inline-flex items-center gap-2">
                <span className="h-[1.5px] w-4 bg-cypress" aria-hidden="true" />
                route the tools returned
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-[1.5px] w-4 bg-amber" aria-hidden="true" />
                checked before abstaining
              </span>
              <span className="sm:ml-auto">PlantGraphStore · 12 OPEN100 sheets</span>
            </p>
          </div>
        </div>

        {/* Voice-first dock */}
        <div className={cn(CARD, "mx-auto w-full max-w-[760px] p-3")}>
          <div className="flex flex-wrap gap-1.5">
            {PROMPTS.map((p) => (
              <button
                key={p.label}
                type="button"
                disabled={busy || recording}
                aria-pressed={text === p.question}
                onClick={() => setText(p.question)}
                className={cn(
                  "h-7 rounded-full border px-3 font-mono text-[11px] transition-colors duration-200 disabled:opacity-60",
                  text === p.question ? "border-cypress bg-cypress-tint text-cypress" : "border-hairline text-ink hover:bg-band",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="mt-2.5 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3">
            {recording ? (
              <p className="self-center font-mono text-[12.5px] tabular-nums text-ink" role="status">
                Recording {seconds.toFixed(1)} s of {MAX_SECONDS} s. Press stop to send it to the audio_tower.
              </p>
            ) : (
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                rows={3}
                disabled={busy}
                aria-label="Question for the plant graph"
                placeholder="Ask about a tag, a valve or a path across the 12 sheets"
                className="min-w-0 resize-none bg-transparent text-[14px] leading-[1.55] text-ink outline-hidden placeholder:text-ink-muted disabled:opacity-60"
              />
            )}
            <div className="flex items-center gap-2">
              {recording ? null : (
                <button
                  type="button"
                  onClick={send}
                  disabled={busy || text.trim().length === 0}
                  aria-label="Send question"
                  className="flex size-9 items-center justify-center rounded-full border border-rule text-ink transition-colors duration-200 hover:bg-band disabled:opacity-40"
                >
                  <ArrowUp className="size-4" />
                </button>
              )}
              <span className="relative flex size-11 items-center justify-center">
                {recording ? <span aria-hidden="true" className="rec-ring absolute inset-0 rounded-full bg-cypress" /> : null}
                <button
                  type="button"
                  disabled={busy}
                  aria-pressed={recording}
                  aria-label={recording ? "Stop and send the recording" : "Ask by voice"}
                  onClick={() => (recording ? recorder.current?.stop() : void record())}
                  className="relative flex size-11 items-center justify-center rounded-full bg-cypress text-primary-foreground transition-colors duration-200 hover:bg-cypress-hover disabled:opacity-40"
                >
                  {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-[18px]" />}
                </button>
              </span>
            </div>
          </div>
          {error ? (
            <p role="alert" className="mt-2 text-[12.5px] leading-snug text-amber">
              {error}
            </p>
          ) : null}
        </div>
      </div>

      {/* Execution trace */}
      <aside
        aria-label="Execution trace"
        className={cn(CARD, "m-3 mt-0 flex flex-col overflow-hidden lg:absolute lg:inset-y-3 lg:right-3 lg:m-0 lg:w-[380px]")}
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            Execution trace · <span className="text-ink">{MODEL.label}</span>
          </p>
          <span className="shrink-0 font-mono text-[10.5px] text-ink-muted">{busy ? "running" : live ? "live" : "saved run"}</span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-3" aria-live="polite">
          {running ? (
            <div>
              <p className="break-words text-[13px] leading-relaxed text-ink">{running.asked}</p>
              <span className="relative mt-4 block h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden="true">
                <span className="progress-sweep absolute inset-y-0 left-0 w-2/5 rounded-full bg-cypress" />
              </span>
              <p className="mt-3 font-mono text-[11px] tabular-nums text-ink-muted" role="status">
                CAI-1-E4B is calling tools · {elapsed.toFixed(1)} s
                {gpu === "standby" ? <span className="mt-1 block">First live run wakes the GPU</span> : null}
              </p>
              <button
                type="button"
                onClick={() => abort.current?.abort()}
                className="mt-3 font-mono text-[11px] text-ink underline-offset-2 hover:underline"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div key={run}>
              <p className="mb-3 break-words text-[12.5px] leading-relaxed text-ink-muted">
                {live ? null : <span className="font-medium text-ink">Saved run, shown until you send one. </span>}
                {shown.asked}
              </p>
              <ol className="space-y-2">
                {result.turns.map((turn, i) => (
                  <li key={i} style={delay(i)} className="turn-in rounded-md border border-hairline bg-card px-3 py-2.5 font-mono text-[11px] leading-relaxed">
                    <p className="break-words text-ink-muted">
                      <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>{" "}
                      <span className="font-medium text-navy">{turn.tool}</span> ({turn.args})
                    </p>
                    <p className="mt-1.5 break-words text-ink">
                      <span className="text-[10px] font-medium tracking-[0.06em] text-navy">TOOL_RESULT</span> {turn.summary}
                    </p>
                    {turn.raw ? (
                      <details className="mt-1.5">
                        <summary className="cursor-pointer text-[10px] text-ink-muted hover:text-ink">full result</summary>
                        <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-band p-2 text-[10.5px] text-ink">
                          {turn.raw}
                        </pre>
                      </details>
                    ) : null}
                  </li>
                ))}
              </ol>

              <div
                style={delay(result.turns.length)}
                className={cn(
                  "turn-in mt-2 rounded-md border px-3.5 py-3",
                  result.abstain ? "border-amber-line bg-amber-tint" : "border-cypress-line bg-cypress-tint",
                )}
              >
                <p className={cn("font-mono text-[11px] font-medium tracking-[0.08em]", result.abstain ? "text-amber" : "text-cypress")}>
                  {result.abstain ? "ABSTAIN · INSUFFICIENT_DATA" : "VERIFIED ANSWER"}
                </p>
                <p className="mt-2 break-words text-[14px] font-medium leading-snug text-ink">
                  {result.abstain
                    ? "CAI-1 refused to guess. The tools returned nothing that answers this, so it reports insufficient data instead of inventing a value."
                    : (result.answer ?? "No answer text was returned.")}
                </p>
                {!result.abstain && result.tags.length > 0 ? (
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {result.tags.map((tag) => (
                      <li key={tag} className="rounded-full border border-cypress-line bg-card px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink">
                        {tag}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {result.abstain ? (
                  <pre className="mt-2.5 whitespace-pre-wrap break-words rounded border border-amber-line bg-card px-2.5 py-2 font-mono text-[10.5px] leading-relaxed text-ink">
                    {result.finalJson}
                  </pre>
                ) : null}
                <p className="mt-2.5 font-mono text-[10.5px] tabular-nums text-ink-muted">
                  {result.toolCalls} tool {result.toolCalls === 1 ? "call" : "calls"}
                  {result.count !== null && !result.abstain ? ` · count ${result.count}` : ""}
                  {result.latency !== null ? ` · ${result.latency.toFixed(1)} s` : ""}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
