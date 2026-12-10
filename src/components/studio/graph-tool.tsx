import { cn } from "@/lib/utils";
import { GRAPH_PRESETS, MODELS, type GraphResult, type ModelKey } from "./api";

export function GraphQuestion({
  question,
  onQuestion,
  busy,
}: {
  question: string;
  onQuestion: (q: string) => void;
  busy: boolean;
}) {
  return (
    <div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        {GRAPH_PRESETS.map((p, i) => {
          const on = question === p.question;
          const trap = i === GRAPH_PRESETS.length - 1;
          return (
            <button
              key={p.label}
              type="button"
              disabled={busy}
              aria-pressed={on}
              onClick={() => onQuestion(p.question)}
              className={cn(
                "flex min-w-0 items-center gap-2.5 rounded-xl px-3.5 py-3 text-left text-[13px] ring-1 transition-all duration-300",
                on
                  ? "bg-cypress/20 text-ink ring-cypress-tint/40"
                  : "text-ink-muted ring-hairline hover:bg-band hover:text-ink",
                busy && "opacity-60",
              )}
            >
              <span className={cn("size-1.5 shrink-0 rounded-full", trap ? "bg-amber" : "bg-cypress-tint")} aria-hidden="true" />
              <span className="min-w-0">{p.label}</span>
            </button>
          );
        })}
      </div>
      <label className="mt-4 block">
        <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">Question</span>
        <textarea
          value={question}
          onChange={(e) => onQuestion(e.target.value)}
          disabled={busy}
          rows={5}
          maxLength={2000}
          className="mt-2 block w-full resize-y rounded-xl bg-cream p-3.5 font-mono text-[12px] leading-[1.7] text-ink ring-1 ring-hairline outline-hidden transition-shadow focus-visible:ring-2 focus-visible:ring-cypress-tint/60"
        />
      </label>
    </div>
  );
}

export function GraphTrace({ result }: { result: GraphResult | undefined }) {
  if (!result) return null;
  return (
    <div className="mt-5">
      {result.transcript ? (
        <p className="turn-in mb-3 rounded-xl bg-band px-4 py-3 text-[13.5px] text-ink">
          <span className="mr-2 font-mono text-[10.5px] uppercase tracking-[0.14em] text-navy-tint">Heard</span>
          {result.transcript}
        </p>
      ) : null}
      <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">
        Tool execution · {result.turns.length} {result.turns.length === 1 ? "turn" : "turns"}
      </p>
      {result.turns.length === 0 ? (
        <p className="mt-3 text-[13.5px] text-ink-muted">The model answered without calling a tool.</p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {result.turns.map((turn, i) => (
            <li
              key={i}
              className="turn-in overflow-hidden rounded-xl bg-band/60 ring-1 ring-hairline"
              style={{ animationDelay: `${i * 140}ms` }}
            >
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-hairline px-4 py-2.5">
                <span className="font-mono text-[10px] tracking-[0.14em] text-ink-muted">
                  TURN {String(i + 1).padStart(2, "0")}
                </span>
                <span className="font-mono text-[13px] font-medium text-cypress-tint">{turn.tool ?? "reasoning"}</span>
                {turn.args ? (
                  <code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-navy-tint">
                    {turn.args.replace(/\s+/g, " ")}
                  </code>
                ) : null}
              </div>
              {turn.text ? <p className="px-4 pt-3 text-[13px] leading-relaxed text-ink">{turn.text}</p> : null}
              {turn.result ? (
                <pre className="max-h-44 overflow-auto px-4 py-3 font-mono text-[11px] leading-[1.65] text-ink-muted">
                  <code>{turn.result}</code>
                </pre>
              ) : null}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function Verdict({ result, label }: { result: GraphResult; label: string }) {
  return (
    <div
      className={cn(
        "turn-in rounded-xl p-4 ring-1",
        result.abstain ? "bg-cypress/15 ring-cypress-tint/40" : "bg-band/60 ring-hairline",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-ink-muted">{label}</p>
        {result.latency !== null ? (
          <p className="font-mono text-[11px] tabular-nums text-ink-muted">{result.latency.toFixed(2)}s</p>
        ) : null}
      </div>
      {result.abstain ? (
        <p className="mt-3 inline-flex rounded-full bg-cypress px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.04em] text-primary-foreground">
          SAFE ABSTENTION · INSUFFICIENT_DATA
        </p>
      ) : (
        <p className="mt-3 text-[14.5px] leading-relaxed text-ink">{result.answer ?? "No final answer was returned."}</p>
      )}
      {result.abstain ? (
        <p className="mt-3 text-[13px] leading-relaxed text-ink-muted">
          The graph does not record this value, so the model declined to answer.
        </p>
      ) : null}
      {(result.tags && result.tags.length > 0) || result.count !== null ? (
        <dl className="mt-4 space-y-2.5 border-t border-hairline pt-3 text-[12.5px]">
          {result.tags && result.tags.length > 0 ? (
            <div>
              <dt className="text-ink-muted">tags</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {result.tags.map((tag) => (
                  <span key={tag} className="rounded-[4px] bg-cypress px-1.5 py-0.5 font-mono text-[11px] text-primary-foreground">
                    {tag}
                  </span>
                ))}
              </dd>
            </div>
          ) : null}
          {result.count !== null ? (
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-ink-muted">count</dt>
              <dd className="font-mono text-[18px] font-medium tabular-nums text-ink">{result.count}</dd>
            </div>
          ) : null}
        </dl>
      ) : null}
    </div>
  );
}

export function GraphVerdicts({
  results,
  view,
  onView,
  idle,
}: {
  results: Partial<Record<ModelKey, GraphResult>>;
  view: ModelKey;
  onView: (m: ModelKey) => void;
  idle: string;
}) {
  const keys = (["cai", "base"] as const).filter((k) => results[k]);
  const shown = results[view] ?? results.cai;
  return (
    <div className="flex h-full min-w-0 flex-col">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">Final verdict</p>
      {keys.length === 0 ? (
        <p className="mt-4 text-[14px] leading-relaxed text-ink-muted">{idle}</p>
      ) : (
        <div className="mt-3 space-y-3">
          {keys.map((key) => {
            const r = results[key];
            return r ? <Verdict key={key} result={r} label={MODELS[key].label} /> : null;
          })}
        </div>
      )}
      {keys.length > 1 ? (
        <div className="mt-4 flex items-center gap-2 font-mono text-[11px] text-ink-muted">
          <span>Trace shown</span>
          <div role="group" aria-label="Trace shown" className="flex rounded-full bg-band p-0.5">
            {keys.map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => onView(key)}
                className={cn(
                  "rounded-full px-3 py-1.5 transition-colors",
                  view === key ? "bg-card font-medium text-ink" : "hover:text-ink",
                )}
              >
                {MODELS[key].label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {shown ? (
        <details className="mt-4">
          <summary className="cursor-pointer font-mono text-[11px] text-ink-muted hover:text-ink">Raw JSON answer</summary>
          <pre className="mt-2 max-h-[280px] overflow-auto rounded-xl bg-cream p-3.5 font-mono text-[11px] leading-[1.65] text-ink-muted ring-1 ring-hairline">
            <code>{shown.raw}</code>
          </pre>
        </details>
      ) : null}
    </div>
  );
}
