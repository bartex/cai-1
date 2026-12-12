import { ArrowUp, Mic, Minus, Plus, Square } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { cn } from "@/lib/utils";
import {
  WARM_FAILED,
  WARM_WAIT_TIP,
  markGpuReady,
  setRequestPending,
  startWarmup,
  useGpuStatus,
  useSeconds,
  useWarm,
  warmingText,
} from "@/lib/gpu-status";
import { SheetImage } from "@/components/sheet-view";
import { InfoButton } from "@/components/info";
import { Connector } from "./connector";
import {
  ApiError,
  FALLBACK_SHEETS,
  MODELS,
  PROMPTS,
  answerFocus,
  boxColor,
  getJson,
  keepTags,
  modelLabel,
  normalizeGraph,
  parseSheets,
  postJson,
  replaceTag,
  toWavBase64,
  type GraphResult,
  type ModelKey,
  type SheetInfo,
  type Suggestion,
  type TagLocation,
} from "./api";
import { SAMPLE_TRAP } from "./sample-data";
import { usePanZoom } from "./use-pan-zoom";

const CARD = "pointer-events-auto rounded-lg border border-hairline bg-card shadow-soft";
const TIMEOUT_MS = 240_000;
const MAX_SECONDS = 30;
const FOCUS_ZOOM = 2.2;

/** `question` is the typed question behind the answer, or null when it was spoken. */
type Shown = { result: GraphResult; live: boolean; asked: string; question: string | null };
/** What the canvas should fly to; `nonce` makes a repeated click fly again. */
type Focus = { sheetId: string; tags: string[]; nonce: number };

const delay = (i: number) => ({ "--turn-delay": `${i * 160}ms` }) as CSSProperties;
const byNumber = (a: SheetInfo, b: SheetInfo) => Number(a.id) - Number(b.id);

/** The sheet to show for these tags and the tags found there; stays on the current sheet when it has one. */
function target(locations: TagLocation[], tags: string[] | null, current: string, prefer: string[]): Omit<Focus, "nonce"> | null {
  const hits = tags ? locations.filter((l) => tags.includes(l.tag)) : locations;
  if (hits.length === 0) return null;
  const sheets = hits.map((l) => l.sheetId);
  const sheetId = (tags && sheets.includes(current) ? current : prefer.find((id) => sheets.includes(id))) ?? sheets[0];
  if (!sheetId) return null;
  return { sheetId, tags: [...new Set(hits.filter((l) => l.sheetId === sheetId).map((l) => l.tag))] };
}

export function AgentDesk({ model }: { model: ModelKey }) {
  const gpu = useGpuStatus();
  const [sheets, setSheets] = useState<SheetInfo[]>(() => [...FALLBACK_SHEETS].sort(byNumber));
  const [text, setText] = useState<string>(PROMPTS[2].question);
  const [shown, setShown] = useState<Shown>(() => ({
    result: normalizeGraph(SAMPLE_TRAP),
    live: false,
    asked: PROMPTS[2].question,
    question: PROMPTS[2].question,
  }));
  // Tags whose curved links are drawn: the hovered trace step or answer tag, else the one last clicked.
  const [hoverLink, setHoverLink] = useState<string[] | null>(null);
  const [stickyLink, setStickyLink] = useState<string[] | null>(null);
  const [sheetId, setSheetId] = useState<string>(() => shown.result.sheetIds[0] ?? "0");
  const [focus, setFocus] = useState<Focus | null>(() => {
    const t = target(shown.result.locations, null, sheetId, shown.result.sheetIds);
    return t ? { ...t, nonce: 0 } : null;
  });
  const [run, setRun] = useState(0);
  const [running, setRunning] = useState<{ startedAt: number; asked: string; voice: boolean } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [error, setErrorText] = useState<string | null>(null);
  // What the last failed request sent, so the error card can offer a manual Retry.
  const [retry, setRetry] = useState<{ body: { question: string } | { audio_b64: string }; asked: string } | null>(null);
  const setError = (text: string | null) => {
    setErrorText(text);
    setRetry(null);
  };
  const warm = useWarm();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const stopMic = useRef<(() => void) | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getJson("/api/sheets", controller.signal).then(
      (data) => {
        const live = parseSheets(data).sheets;
        if (live.length > 0) setSheets(live.sort(byNumber));
      },
      () => undefined,
    );
    return () => controller.abort();
  }, []);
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

  const { result, live } = shown;
  const busy = running !== null;
  useEffect(() => {
    setRequestPending(busy);
    return () => setRequestPending(false);
  }, [busy]);
  // CAI-1-26B-A4B starts on demand: nothing can be sent until its warm-up reports ready.
  const blocked = model === "26b" && warm.state !== "ready";
  const warmFailed = blocked && warm.state === "failed";
  const warmSeconds = useSeconds(warm.startedAt, blocked && warm.state === "warming");
  const waitTip = blocked ? WARM_WAIT_TIP : undefined;
  const info = sheets.find((s) => s.id === sheetId) ?? null;
  const content = useMemo(() => ({ w: 1000, h: 1000 * (info ? info.height / info.width : 0.667) }), [info]);
  const ky = content.h / 1000; // tag boxes arrive in a 0 to 1000 grid on both axes
  const pz = usePanZoom(content, (width) =>
    width >= 1024 ? { l: 24, r: 416, t: 76, b: 212 } : { l: 12, r: 12, t: 64, b: 16 },
  );
  const here = result.locations.filter((l) => l.sheetId === sheetId);

  // Fly to the focused tags once the sheet is on the canvas; a sheet picked by hand is shown whole.
  const { fit, focusRect } = pz;
  const focusKey = focus ? `${focus.sheetId}:${focus.nonce}` : "none";
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const boxes = focus && focus.sheetId === sheetId ? here.filter((l) => focus.tags.includes(l.tag)).map((l) => l.bbox) : [];
      if (boxes.length === 0) {
        fit();
        return;
      }
      const x1 = Math.min(...boxes.map((b) => b[0]));
      const y1 = Math.min(...boxes.map((b) => b[1])) * ky;
      const x2 = Math.max(...boxes.map((b) => b[2]));
      const y2 = Math.max(...boxes.map((b) => b[3])) * ky;
      focusRect({ x: x1, y: y1, w: x2 - x1, h: y2 - y1 }, FOCUS_ZOOM);
    });
    return () => cancelAnimationFrame(id);
    // Runs when the sheet or the focus request changes, not on every overlay recompute.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sheetId, focusKey, fit, focusRect]);

  const flyTo = (locations: TagLocation[], tags: string[] | null, prefer: string[], stay = sheetId) => {
    const t = target(locations, tags, stay, prefer);
    if (!t) return false;
    setSheetId(t.sheetId);
    setFocus((f) => ({ ...t, nonce: (f?.nonce ?? 0) + 1 }));
    return true;
  };
  const pickSheet = (id: string) => {
    setSheetId(id);
    setFocus((f) => ({ sheetId: id, tags: [], nonce: (f?.nonce ?? 0) + 1 }));
  };
  const located = (tags: string[]) => result.locations.some((l) => tags.includes(l.tag));

  const ask = async (body: { question: string } | { audio_b64: string }, asked: string) => {
    if (busy || blocked) return;
    const controller = new AbortController();
    abort.current = controller;
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, TIMEOUT_MS);
    setError(null);
    setElapsed(0);
    setRunning({ startedAt: Date.now(), asked, voice: "audio_b64" in body });
    try {
      const next = normalizeGraph(await postJson("/api/graph/run", { model: MODELS[model].id, ...body }, controller.signal));
      markGpuReady();
      setShown({ result: next, live: true, asked, question: "question" in body ? body.question : null });
      setRun((n) => n + 1);
      setHoverLink(null);
      setStickyLink(null);
      // The answer arrived: open the sheet that holds the first answer tag and zoom onto it.
      const at = answerFocus(next);
      if (at) {
        setSheetId(at.sheetId);
        setFocus((f) => ({ ...at, nonce: (f?.nonce ?? 0) + 1 }));
      } else {
        const first = next.sheetIds[0];
        if (first) pickSheet(first);
      }
    } catch (err) {
      const message = timedOut
        ? "No answer within 4 minutes."
        : controller.signal.aborted
          ? null
          : err instanceof ApiError
            ? err.message
            : "The run failed unexpectedly.";
      if (message) {
        setErrorText(message);
        setRetry({ body, asked });
      }
    } finally {
      window.clearTimeout(timer);
      setRunning(null);
    }
  };

  const send = () => {
    const question = text.trim();
    if (question) void ask({ question }, question);
  };
  /** The engineer confirms a suggested tag: it replaces the typo and the question runs again. */
  const confirm = (g: Suggestion) => {
    const base = shown.question ?? text;
    const question = replaceTag(base, g.queried, g.tag);
    if (question === base) {
      setText(g.tag);
      return;
    }
    setText(question);
    void ask({ question }, question);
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

  const voiceOn = model === "e4b";
  // Curved links run from the first located tag of the step to the others on this sheet.
  const linkTags = hoverLink ?? stickyLink ?? [];
  const linkHere = linkTags
    .map((tag) => here.find((l) => l.tag === tag))
    .filter((l): l is TagLocation => l !== undefined)
    .filter((l, i, all) => all.indexOf(l) === i);
  const rectOf = (l: TagLocation) => ({ x: l.bbox[0], y: l.bbox[1] * ky, w: l.bbox[2] - l.bbox[0], h: (l.bbox[3] - l.bbox[1]) * ky });
  const origin = result.askedTags[0];
  const withOrigin = (tag: string) => (origin && origin !== tag ? [origin, tag] : [tag]);
  const { x, y, k } = pz.view;
  const answering = modelLabel(result.model);

  const dock = (
    <div className={cn(CARD, "w-full max-w-[760px] p-3")}>
      <div className="flex flex-wrap gap-1.5">
        {PROMPTS.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={busy || recording || blocked}
              title={waitTip}
              aria-pressed={text === p.question}
              onClick={() => setText(p.question)}
              className={cn(
                "h-7 whitespace-nowrap rounded-full border px-3 font-mono text-[11px] transition-colors duration-200 disabled:opacity-60",
                text === p.question ? "border-cypress bg-cypress-tint text-cypress" : "border-hairline text-ink hover:bg-band",
              )}
            >
              {p.label}
            </button>
            <InfoButton topic={p.info} className="mr-1.5" />
          </span>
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
              disabled={busy || blocked || text.trim().length === 0}
              title={waitTip}
              aria-label="Send question"
              className="flex size-9 items-center justify-center rounded-full border border-rule text-ink transition-colors duration-200 hover:bg-band disabled:opacity-40"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
          <span
            className="relative flex size-11 items-center justify-center"
            {...(voiceOn ? {} : { title: "Voice requires CAI-1-E4B (native audio_tower). Switch to CAI-1-E4B to use voice." })}
          >
            {recording ? <span aria-hidden="true" className="rec-ring absolute inset-0 rounded-full bg-cypress" /> : null}
            <button
              type="button"
              disabled={busy || !voiceOn}
              aria-pressed={recording}
              aria-label={recording ? "Stop and send the recording" : "Ask by voice"}
              title={
                voiceOn
                  ? "Speak directly to CAI-1-E4B audio_tower, no Whisper ASR"
                  : "Voice requires CAI-1-E4B (native audio_tower). Switch to CAI-1-E4B to use voice."
              }
              onClick={() => (recording ? recorder.current?.stop() : void record())}
              className={cn(
                "relative flex size-11 items-center justify-center rounded-full transition-colors duration-200",
                voiceOn
                  ? "bg-cypress text-primary-foreground hover:bg-cypress-hover disabled:opacity-40"
                  : "cursor-not-allowed bg-hairline text-ink-muted",
              )}
            >
              {recording ? <Square className="size-3.5 fill-current" /> : <Mic className="size-[18px]" />}
            </button>
          </span>
        </div>
      </div>
      {blocked && !busy ? (
        <div className="mt-2" role="status" data-testid="warm-note">
          {warmFailed ? (
            <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-amber">
              {WARM_FAILED}
              <button
                type="button"
                onClick={() => startWarmup(MODELS["26b"].id)}
                className="h-6 rounded-md border border-amber-line bg-amber-tint px-2 text-[10.5px] font-medium text-amber transition-colors duration-200 hover:bg-card"
              >
                Retry warm-up
              </button>
            </p>
          ) : (
            <>
              <span className="relative block h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden="true">
                <span className="progress-sweep absolute inset-y-0 left-0 w-2/5 rounded-full bg-amber" />
              </span>
              <p className="mt-1.5 font-mono text-[11px] tabular-nums text-amber">{warmingText(warmSeconds)}</p>
            </>
          )}
        </div>
      ) : null}
      {error ? (
        <div role="alert" className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md border border-amber-line bg-amber-tint px-3 py-2">
          <p className="min-w-0 flex-1 basis-48 break-words text-[12.5px] leading-snug text-ink">{error}</p>
          {retry ? (
            <button
              type="button"
              onClick={() => void ask(retry.body, retry.asked)}
              disabled={busy || blocked}
              title={waitTip}
              className="h-7 shrink-0 rounded-md border border-amber-line bg-card px-3 text-[12px] font-medium text-ink transition-colors duration-200 hover:bg-band disabled:opacity-60"
            >
              Retry
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="bg-band pb-[72px] lg:relative lg:h-full lg:pb-0">
      <div className="relative h-[58dvh] min-h-[380px] lg:absolute lg:inset-0 lg:h-auto lg:min-h-0">
        {/* Canvas: the original drawing, with every located tag marked */}
        <div
          ref={pz.ref}
          {...pz.handlers}
          className={cn(
            "absolute inset-0 touch-none select-none overflow-hidden bg-paper",
            pz.dragging ? "cursor-grabbing" : "cursor-grab",
          )}
          aria-label={`Drawing canvas: ${info?.code ?? `sheet ${sheetId}`}`}
        >
          <div
            className="absolute left-0 top-0 origin-top-left bg-card ring-1 ring-hairline"
            style={{ width: content.w * k, height: content.h * k, transform: `translate(${x}px, ${y}px)` }}
          >
            <SheetImage id={sheetId} alt={`${info?.code ?? `Sheet ${sheetId}`} original drawing`} />
            <svg key={`${run}:${sheetId}`} viewBox={`0 0 1000 ${content.h}`} className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
              {linkHere.slice(1).map((l) => {
                const from = linkHere[0];
                return from ? <Connector key={l.tag} a={rectOf(from)} b={rectOf(l)} color={boxColor(from)} px={1 / k} /> : null;
              })}
              {here.map((l, i) => {
                const m = 5;
                const bx = l.bbox[0] - m;
                const by = l.bbox[1] * ky - m;
                const bw = l.bbox[2] - l.bbox[0] + m * 2;
                const bh = (l.bbox[3] - l.bbox[1]) * ky + m * 2;
                const c = Math.min(8, bw / 3, bh / 3);
                const tone = boxColor(l);
                return (
                  <g key={`${l.tag}:${i}`}>
                    <rect x={bx} y={by} width={bw} height={bh} fill="none" stroke={tone} strokeWidth={1.5} vectorEffect="non-scaling-stroke" className="reticle-pulse" />
                    <rect x={bx} y={by} width={bw} height={bh} fill={tone} fillOpacity={0.06} stroke="none" />
                    <path
                      d={`M${bx} ${by + c}V${by}H${bx + c}M${bx + bw - c} ${by}H${bx + bw}V${by + c}M${bx + bw} ${by + bh - c}V${by + bh}H${bx + bw - c}M${bx + c} ${by + bh}H${bx}V${by + bh - c}`}
                      fill="none"
                      stroke={tone}
                      strokeWidth={1.5}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </svg>
            {here.map((l, i) => (
              <span
                key={`${l.tag}:${i}`}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border bg-card px-2 py-0.5 font-mono text-[10.5px] font-medium text-ink shadow-sm"
                style={{ borderColor: boxColor(l), left: `${(l.bbox[0] + l.bbox[2]) / 20}%`, top: `calc(${l.bbox[1] / 10}% - ${5 * k + 6}px)` }}
              >
                {l.tag}
              </span>
            ))}
          </div>
        </div>

        {/* Top: 12-sheet switcher and zoom */}
        <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-wrap items-start gap-2 lg:right-[404px]">
          <div className={cn(CARD, "flex max-w-full items-center gap-0.5 overflow-x-auto p-1")} role="group" aria-label="Plant sheets">
            {sheets.map((s) => {
              const on = s.id === sheetId;
              const matched = result.sheetIds.includes(s.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  title={`${s.code} · ${s.number} · ${s.title}${matched ? (result.abstain ? " · checked before abstaining" : " · matched by the answer") : ""}`}
                  onClick={() => {
                    // A matched sheet opens on its located tags; any other sheet opens whole.
                    if (!flyTo(result.locations.filter((l) => l.sheetId === s.id), null, [s.id])) pickSheet(s.id);
                  }}
                  className={cn(
                    "relative h-8 shrink-0 rounded-md px-2.5 font-mono text-[11px] font-medium tabular-nums transition-colors duration-200",
                    on ? "bg-ink text-primary-foreground" : "text-ink hover:bg-band",
                  )}
                >
                  S{s.id.padStart(2, "0")}
                  {matched ? (
                    <span
                      aria-hidden="true"
                      className={cn("absolute right-1 top-1 size-1.5 rounded-full ring-2 ring-card", result.abstain ? "bg-amber" : "bg-cypress")}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <div className={cn(CARD, "flex items-center font-mono text-[11px] text-ink")}>
            <button type="button" onClick={() => pz.zoomBy(1 / 1.25)} aria-label="Zoom out" className="flex size-10 items-center justify-center rounded-l-lg hover:bg-band">
              <Minus className="size-3.5" />
            </button>
            <span className="w-12 border-x border-hairline text-center tabular-nums leading-10">{pz.percent}%</span>
            <button type="button" onClick={() => pz.zoomBy(1.25)} aria-label="Zoom in" className="flex size-10 items-center justify-center hover:bg-band">
              <Plus className="size-3.5" />
            </button>
            <button type="button" onClick={pz.fit} className="h-10 rounded-r-lg border-l border-hairline px-3 hover:bg-band">
              Fit
            </button>
          </div>
          <p className={cn(CARD, "hidden min-w-0 items-baseline gap-2 px-3 py-[11px] xl:flex")}>
            <span className="shrink-0 text-[13px] font-bold text-ink">{info?.code ?? `Sheet ${sheetId}`}</span>
            <span className="truncate font-mono text-[11px] text-ink-muted">{info ? `${info.number} · ${info.title}` : ""}</span>
          </p>
        </div>

      </div>

      {/* Voice-first dock: floats over the drawing on desktop, sits under it on small screens */}
      <div className="p-3 lg:pointer-events-none lg:absolute lg:bottom-3 lg:left-3 lg:right-[404px] lg:flex lg:justify-center lg:p-0">
        {dock}
      </div>

      {/* Execution trace */}
      <aside
        aria-label="Execution trace"
        className="m-3 mt-0 flex flex-col overflow-hidden rounded-lg border border-hairline bg-card shadow-soft lg:absolute lg:bottom-[72px] lg:right-3 lg:top-3 lg:m-0 lg:w-[380px]"
      >
        <div className="flex items-center justify-between gap-3 border-b border-hairline px-4 py-3">
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink-muted">
            Execution trace · <span className="text-ink">{busy ? (running.voice ? MODELS.e4b.label : MODELS[model].label) : answering}</span>
          </p>
          <span className="shrink-0 font-mono text-[10.5px] text-ink-muted">{busy ? "running" : live ? "live" : "saved run"}</span>
        </div>

        {/* 72px under the trace keeps its last controls clear of the Lovable badge. */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 pb-[72px]" aria-live="polite">
          {running ? (
            <div>
              <p className="break-words text-[13.5px] leading-relaxed text-ink">{keepTags(running.asked)}</p>
              <span className="relative mt-4 block h-[3px] overflow-hidden rounded-full bg-hairline" aria-hidden="true">
                <span className="progress-sweep absolute inset-y-0 left-0 w-2/5 rounded-full bg-cypress" />
              </span>
              <p className="mt-3 font-mono text-[11px] tabular-nums text-ink-muted" role="status">
                {running.voice ? `${MODELS.e4b.label} hears the question on its audio_tower` : `${MODELS[model].label} is calling tools`} ·{" "}
                {elapsed.toFixed(1)} s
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
              <p className="mb-3 break-words text-[13px] leading-relaxed text-ink-muted">
                {live ? null : <span className="font-medium text-ink">Saved run, shown until you send one. </span>}
                {keepTags(shown.asked)}
              </p>
              <ol className="space-y-2">
                {result.turns.map((turn, i) => {
                  const can = located(turn.tags);
                  return (
                    <li key={i} style={delay(i)} className="turn-in rounded-md border border-hairline bg-card font-mono text-[11.5px] leading-relaxed">
                      <button
                        type="button"
                        disabled={!can}
                        title={can ? "Show this step on the drawing" : undefined}
                        onPointerEnter={() => setHoverLink(turn.tags)}
                        onPointerLeave={() => setHoverLink(null)}
                        onFocus={() => setHoverLink(turn.tags)}
                        onBlur={() => setHoverLink(null)}
                        onClick={() => {
                          setStickyLink(turn.tags);
                          flyTo(result.locations, turn.tags, result.sheetIds, turn.sheetId ?? sheetId);
                        }}
                        className="block w-full rounded-md px-3 py-2.5 text-left transition-colors duration-200 enabled:hover:bg-band"
                      >
                        <span className="block break-words text-ink-muted">
                          <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>{" "}
                          <span className="font-medium text-navy">{turn.tool}</span> ({turn.args})
                        </span>
                        <span className="mt-1.5 block break-words text-ink">
                          <span className="text-[10px] font-medium tracking-[0.06em] text-navy">TOOL_RESULT</span> {turn.summary}
                        </span>
                      </button>
                      {turn.raw ? (
                        <details className="px-3 pb-2.5">
                          <summary className="cursor-pointer text-[10px] text-ink-muted hover:text-ink">full result</summary>
                          <pre className="mt-1.5 max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-band p-2 text-[10.5px] text-ink">
                            {turn.raw}
                          </pre>
                        </details>
                      ) : null}
                    </li>
                  );
                })}
              </ol>

              <div
                style={delay(result.turns.length)}
                className={cn(
                  "turn-in mt-2 rounded-md border px-3.5 py-3",
                  result.abstain ? "border-amber-line bg-amber-tint" : "border-cypress-line bg-cypress-tint",
                )}
              >
                <p className={cn("font-mono text-[11px] font-medium tracking-[0.08em]", result.abstain ? "text-amber" : "text-cypress")}>
                  {result.abstain ? "ABSTAIN · INSUFFICIENT_DATA" : "ANSWER · FROM TOOL OUTPUT"}
                </p>
                <p className="mt-2 break-words text-[14px] font-medium leading-snug text-ink">
                  {result.abstain
                    ? "CAI-1 refused to guess. The tools returned nothing that answers this, so it reports insufficient data instead of inventing a value."
                    : (result.answer ?? "No answer text was returned.")}
                </p>
                {(() => {
                  // On an abstention the pills are the tags it checked first.
                  const pills = result.abstain ? [...new Set(result.locations.map((l) => l.tag))] : result.tags;
                  return pills.length > 0 ? (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {pills.map((tag) => (
                        <li key={tag}>
                          <button
                            type="button"
                            disabled={!located([tag])}
                            title={located([tag]) ? "Show this tag on the drawing" : undefined}
                            onPointerEnter={() => setHoverLink(withOrigin(tag))}
                            onPointerLeave={() => setHoverLink(null)}
                            onClick={() => {
                              setStickyLink(withOrigin(tag));
                              flyTo(result.locations, [tag], result.sheetIds);
                            }}
                            className={cn(
                              "whitespace-nowrap rounded-full border bg-card px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink transition-colors duration-200 enabled:hover:bg-band",
                              result.abstain ? "border-amber-line" : "border-cypress-line",
                            )}
                          >
                            {tag}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null;
                })()}
                {result.abstain && result.suggestions.length > 0 ? (
                  <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[12.5px] text-ink" data-testid="suggestions">
                    Did you mean:
                    {result.suggestions.map((g) => (
                      <button
                        key={`${g.tag}:${g.sheetId ?? ""}`}
                        type="button"
                        title={`Ask again with ${g.tag} instead of ${g.queried}`}
                        onClick={() => confirm(g)}
                        className="whitespace-nowrap rounded-full border border-amber-line bg-card px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink transition-colors duration-200 hover:border-cypress hover:bg-cypress-tint"
                      >
                        {g.tag}
                        {g.sheetId ? ` · S${g.sheetId.padStart(2, "0")}` : ""}
                      </button>
                    ))}
                  </p>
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
