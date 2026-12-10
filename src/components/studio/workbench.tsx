import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ApiError,
  CROPS,
  GRAPH_PRESETS,
  MODELS,
  normalizeGraph,
  parseScan,
  postJson,
  type AudioClip,
  type GraphResult,
  type ModelKey,
  type ScanResult,
} from "./api";
import { GraphQuestion, GraphTrace, GraphVerdicts } from "./graph-tool";
import { ScanCanvas, ScanInspector, type ScanSource } from "./scan-tool";
import { VoiceInput } from "./voice-tool";

type Tool = "scan" | "graph" | "voice";
type Results<T> = Partial<Record<ModelKey, T>>;

const TOOLS: { key: Tool; letter: string; name: string; body: string }[] = [
  { key: "scan", letter: "A", name: "Scan to DEXPI XML", body: "OPEN100 crop or your scan, boxes and XML" },
  { key: "graph", letter: "B", name: "Plant Graph + Safety Trap", body: "12 sheets, tool trace, abstention" },
  { key: "voice", letter: "C", name: "Native Voice (audio_tower)", body: "Spoken question, 0% Whisper" },
];

const TIMEOUT_MS = 240_000;
const LABEL = "font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted";

export function Workbench() {
  const [tool, setTool] = useState<Tool>("scan");
  const [compare, setCompare] = useState(false);

  const [source, setSource] = useState<ScanSource>({ kind: "preset", crop: CROPS[0] });
  const [scans, setScans] = useState<Results<ScanResult>>({});
  const [scanView, setScanView] = useState<ModelKey>("cai");
  const [selected, setSelected] = useState<string | null>(null);

  const [question, setQuestion] = useState<string>(GRAPH_PRESETS[0].question);
  const [graphs, setGraphs] = useState<Results<GraphResult>>({});
  const [graphView, setGraphView] = useState<ModelKey>("cai");

  const [clip, setClip] = useState<AudioClip | null>(null);
  const [voices, setVoices] = useState<Results<GraphResult>>({});
  const [voiceView, setVoiceView] = useState<ModelKey>("cai");

  const [running, setRunning] = useState<{ startedAt: number; label: string } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setElapsed((Date.now() - running.startedAt) / 1000), 100);
    return () => window.clearInterval(id);
  }, [running]);

  const busy = running !== null;
  const canRun =
    !busy && (tool === "scan" || (tool === "graph" && question.trim().length > 0) || (tool === "voice" && clip !== null));

  const pickSource = (next: ScanSource) => {
    setSource(next);
    setScans({});
    setSelected(null);
    setError(null);
  };

  const run = async () => {
    if (!canRun) return;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    const order: ModelKey[] = compare ? ["cai", "base"] : ["cai"];
    setError(null);
    setElapsed(0);
    if (tool === "scan") {
      setScans({});
      setSelected(null);
      setScanView("cai");
    } else if (tool === "graph") {
      setGraphs({});
      setGraphView("cai");
    } else {
      setVoices({});
      setVoiceView("cai");
    }
    const startedAt = Date.now();
    try {
      for (const key of order) {
        setRunning({ startedAt, label: MODELS[key].label });
        const model = MODELS[key].id;
        if (tool === "scan") {
          const body =
            source.kind === "preset" ? { crop_name: source.crop, model } : { image_url: source.dataUrl, model };
          const result = parseScan(await postJson("/api/pid/analyze", body, controller.signal));
          setScans((prev) => ({ ...prev, [key]: result }));
          if (key === "cai") setSelected(result.objects[0]?.tag ?? null);
        } else if (tool === "graph") {
          const data = await postJson("/api/graph/run", { question: question.trim(), model, max_turns: 6 }, controller.signal);
          setGraphs((prev) => ({ ...prev, [key]: normalizeGraph(data) }));
        } else if (clip) {
          const data = await postJson("/api/graph/run", { audio_b64: clip.b64, model, max_turns: 6 }, controller.signal);
          setVoices((prev) => ({ ...prev, [key]: normalizeGraph(data) }));
        }
      }
    } catch (err) {
      if (timedOut) setError("The GPU did not answer within 4 minutes. Try again in a moment.");
      else if (!controller.signal.aborted)
        setError(err instanceof ApiError ? err.message : "The run failed unexpectedly. Try again.");
    } finally {
      window.clearTimeout(timer);
      setRunning(null);
    }
  };

  const scan = scans[scanView] ?? scans.cai;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-px overflow-hidden rounded-2xl bg-rule shadow-soft ring-1 ring-hairline lg:grid-cols-[260px_minmax(0,1fr)_340px]">
      {/* Left rail */}
      <aside className="flex flex-col bg-card p-4">
        <p className={LABEL}>Tools</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-1">
          {TOOLS.map((t) => {
            const on = tool === t.key;
            return (
              <button
                key={t.key}
                type="button"
                disabled={busy}
                aria-pressed={on}
                onClick={() => {
                  setTool(t.key);
                  setError(null);
                }}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-xl p-3 text-left ring-1 transition-all duration-300",
                  on
                    ? "bg-cypress/15 ring-cypress-tint/50 shadow-[0_0_28px_-10px_var(--cypress-tint)]"
                    : "ring-hairline hover:bg-band",
                  busy && !on && "opacity-50",
                )}
              >
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-md font-mono text-[11px] font-medium",
                    on ? "bg-cypress text-primary-foreground" : "bg-band text-ink-muted",
                  )}
                >
                  {t.letter}
                </span>
                <span className="min-w-0">
                  <span className="block text-[13.5px] font-medium text-ink">{t.name}</span>
                  <span className="mt-0.5 block text-[12px] leading-snug text-ink-muted">{t.body}</span>
                </span>
              </button>
            );
          })}
        </div>

        <p className={cn(LABEL, "mt-6")}>Model</p>
        <div className="mt-3 rounded-xl p-3 ring-1 ring-cypress-tint/40">
          <p className="flex items-center gap-2 font-mono text-[12.5px] font-medium text-cypress-tint">
            <span className="size-1.5 rounded-full bg-cypress-tint" aria-hidden="true" />
            CAI-1-E4B
          </p>
          <p className="mt-1 break-all font-mono text-[11px] text-ink-muted">{MODELS.cai.id}</p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={compare}
          disabled={busy}
          onClick={() => setCompare((v) => !v)}
          className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl p-3 text-left ring-1 ring-hairline transition-colors hover:bg-band disabled:opacity-60"
        >
          <span
            className={cn(
              "mt-0.5 flex h-5 w-9 items-center rounded-full p-0.5 transition-colors duration-300",
              compare ? "bg-cypress" : "bg-band",
            )}
            aria-hidden="true"
          >
            <span
              className={cn(
                "size-4 rounded-full bg-ink transition-transform duration-300",
                compare && "translate-x-4",
              )}
            />
          </span>
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-ink">Compare with Base Gemma 4</span>
            <span className="mt-0.5 block break-all font-mono text-[11px] text-navy-tint">{MODELS.base.id}</span>
          </span>
        </button>

        <div className="mt-6 lg:mt-auto lg:pt-6">
          <button
            type="button"
            onClick={() => void run()}
            disabled={!canRun}
            className="inline-flex h-11 w-full items-center justify-center rounded-full bg-cypress text-[13.5px] font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-cypress-hover hover:shadow-lift disabled:pointer-events-none disabled:opacity-40 motion-reduce:hover:translate-y-0"
          >
            {busy ? "Running..." : "Run on Modal L40S"}
          </button>
          {busy ? (
            <button
              type="button"
              onClick={() => abort.current?.abort()}
              className="mt-2 w-full text-center font-mono text-[11px] text-ink-muted hover:text-ink"
            >
              Cancel run
            </button>
          ) : (
            <p className="mt-2.5 text-[12px] leading-snug text-ink-muted">
              {tool === "voice" && !clip
                ? "Record or upload a question first."
                : "Scale-to-zero: the first run wakes the GPU."}
            </p>
          )}
        </div>
      </aside>

      {/* Center */}
      <section className="min-w-0 bg-card p-4 lg:p-6" aria-label="Workbench">
        {running ? (
          <p
            role="status"
            className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-cypress/15 px-4 py-2.5 text-[12.5px] leading-snug text-ink ring-1 ring-cypress-tint/40"
          >
            <span
              className="size-3.5 shrink-0 animate-spin rounded-full border-2 border-cypress-tint border-t-transparent motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span className="min-w-0 flex-1">
              Running on Modal L40S scale-to-zero GPU (cold start ~40s on first call; warm calls ~3-4s)
              {compare ? ` · ${running.label}` : ""}
            </span>
            <span className="w-14 text-right font-mono text-[13px] font-medium tabular-nums text-cypress-tint">
              {elapsed.toFixed(1)}s
            </span>
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="mb-4 rounded-2xl bg-amber/10 px-4 py-2.5 text-[13px] leading-snug text-amber ring-1 ring-amber/40">
            {error}
          </p>
        ) : null}

        {tool === "scan" ? (
          <ScanCanvas
            source={source}
            onSource={pickSource}
            result={scan}
            results={scans}
            view={scanView}
            onView={setScanView}
            selected={selected}
            onSelect={setSelected}
            busy={busy}
          />
        ) : tool === "graph" ? (
          <>
            <GraphQuestion question={question} onQuestion={setQuestion} busy={busy} />
            <GraphTrace result={graphs[graphView] ?? graphs.cai} />
          </>
        ) : (
          <>
            <VoiceInput clip={clip} onClip={setClip} busy={busy} />
            <GraphTrace result={voices[voiceView] ?? voices.cai} />
          </>
        )}
      </section>

      {/* Inspector */}
      <aside className="min-w-0 bg-card p-4 lg:p-5" aria-label="Inspector">
        {tool === "scan" ? (
          <ScanInspector
            result={scan}
            selected={selected}
            modelLabel={MODELS[scans[scanView] ? scanView : "cai"].label}
          />
        ) : tool === "graph" ? (
          <GraphVerdicts
            results={graphs}
            view={graphView}
            onView={setGraphView}
            idle="Pick a preset or write a question, then run it to see each tool call and the final verdict."
          />
        ) : (
          <GraphVerdicts
            results={voices}
            view={voiceView}
            onView={setVoiceView}
            idle="Record or upload a spoken question, then run it. The audio is sent as 16 kHz mono WAV with no transcription step."
          />
        )}
      </aside>
    </div>
  );
}
