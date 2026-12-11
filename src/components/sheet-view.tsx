import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { findRoute, parseSheetSvg, routeLength, type Pt, type SheetGeometry } from "@/lib/sheet-svg";
import { FALLBACK_SHEETS, sheetImageUrl } from "@/components/studio/api";

export type Tone = "cypress" | "navy" | "amber";
export type SheetMark = { tag: string; tone: Tone };

const cache = new Map<string, Promise<SheetGeometry>>();

/**
 * Pipe and tag geometry of a sheet, read from its saved vector copy. The copy is never drawn:
 * every drawing on screen is the original PNG, and this only tells routes where the pipes run.
 */
export function loadGeometry(id: string): Promise<SheetGeometry> {
  const hit = cache.get(id);
  if (hit) return hit;
  const job = (async () => {
    const res = await fetch(`/images/sheets/s${id}.svg`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error(`geometry ${res.status}`);
    return parseSheetSvg(await res.text());
  })();
  job.catch(() => cache.delete(id));
  cache.set(id, job);
  return job;
}

export function useGeometry(id: string | null): SheetGeometry | null {
  const [state, setState] = useState<{ id: string; geo: SheetGeometry } | null>(null);
  useEffect(() => {
    if (id === null) return;
    let live = true;
    loadGeometry(id).then(
      (geo) => {
        if (live) setState({ id, geo });
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [id]);
  return state && state.id === id ? state.geo : null;
}

/**
 * The original PNG of a sheet, uncropped. The note sits behind the opaque drawing, so it only
 * shows while the drawing loads. Retries a few times, because the service may still be waking up.
 */
export function SheetImage({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const [state, setState] = useState({ id, attempt: 0 });
  const attempt = state.id === id ? state.attempt : 0;
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const base = sheetImageUrl(id);
  const failed = attempt > 4;
  return (
    <>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-[11px] text-ink-muted">
        {failed ? "Drawing unavailable right now" : "Loading original drawing"}
      </span>
      {failed ? null : (
        <img
          key={`${id}:${attempt}`}
          src={attempt === 0 ? base : `${base}?retry=${attempt}`}
          alt={alt}
          draggable={false}
          decoding="async"
          onError={() => {
            window.clearTimeout(timer.current);
            timer.current = window.setTimeout(() => setState({ id, attempt: attempt + 1 }), 2500);
          }}
          className={cn("absolute inset-0 size-full object-contain", className)}
        />
      )}
    </>
  );
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

const TONE_BORDER: Record<Tone, string> = {
  cypress: "border-cypress",
  navy: "border-navy",
  amber: "border-amber",
};
const TONE_TEXT: Record<Tone, string> = { cypress: "text-cypress", navy: "text-navy", amber: "text-amber" };
const TONE_VAR: Record<Tone, string> = { cypress: "var(--cypress)", navy: "var(--navy)", amber: "var(--amber)" };

const RATIO = new Map(FALLBACK_SHEETS.map((s) => [s.id, s.height / s.width]));
/** Height of a sheet when its width is 1000. */
export const sheetHeight = (id: string) => 1000 * (RATIO.get(id) ?? 0.667);

/**
 * One small plant sheet. Routes follow the drawn pipes as a thin continuous line with a
 * gliding dot; tags sit in opaque pills above the line so nothing crosses their text.
 */
export function SheetMini({
  id,
  title,
  tone,
  marks = [],
  routes = [],
  caption,
}: {
  id: string;
  title: string;
  tone?: Tone | undefined;
  marks?: SheetMark[];
  routes?: [string, string][];
  caption?: string | undefined;
}) {
  const geo = useGeometry(id);
  const reduced = usePrefersReducedMotion();
  const height = sheetHeight(id);

  const lines: Pt[][] = [];
  if (geo) {
    for (const [from, to] of routes) {
      const pts = findRoute(geo, from, to);
      if (pts && pts.length > 1) lines.push(pts);
    }
  }
  const pills: { tag: string; tone: Tone; at: Pt }[] = [];
  if (geo) {
    for (const mark of marks) {
      const at = geo.labels.get(mark.tag)?.[0];
      if (at && !pills.some((p) => p.tag === mark.tag)) pills.push({ ...mark, at });
    }
  }
  const lineTone = tone ?? "cypress";

  return (
    <figure
      className={cn(
        "flex min-w-0 flex-col rounded-lg border bg-card p-2.5 transition-colors duration-500",
        tone ? TONE_BORDER[tone] : "border-hairline",
      )}
    >
      <figcaption className="mb-2 truncate font-mono text-[11px] font-medium text-ink">{title}</figcaption>
      <div
        className="relative overflow-hidden rounded-sm border border-hairline bg-paper"
        style={{ aspectRatio: `1000 / ${height}` }}
      >
        <SheetImage id={id} alt={`Original drawing of ${title}`} />
        <svg viewBox={`0 0 1000 ${height}`} className="absolute inset-0 size-full" aria-hidden="true">
          {lines.map((pts, i) => {
            const d = pts.map((p, j) => `${j === 0 ? "M" : "L"}${p[0]} ${p[1]}`).join(" ");
            return (
              <g key={i}>
                <path
                  d={d}
                  fill="none"
                  stroke={TONE_VAR[lineTone]}
                  strokeWidth={1.5}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
                {reduced ? null : (
                  <circle r={4.5} fill={TONE_VAR[lineTone]}>
                    <animateMotion
                      dur={`${Math.max(2.4, routeLength(pts) / 70).toFixed(1)}s`}
                      repeatCount="indefinite"
                      path={d}
                    />
                  </circle>
                )}
              </g>
            );
          })}
        </svg>
        {pills.map((pill, i) => (
          <span
            key={pill.tag}
            className={cn(
              // Neighbouring tags alternate above and below their symbol so pills never stack.
              i % 2 === 0 ? "-translate-y-[125%]" : "translate-y-[25%]",
              "absolute -translate-x-1/2 whitespace-nowrap rounded-full border bg-card px-1.5 py-px font-mono text-[9px] font-medium leading-[1.5] text-ink",
              TONE_BORDER[pill.tone],
            )}
            style={{
              left: `${Math.min(84, Math.max(16, pill.at[0] / 10))}%`,
              top: `${Math.min(94, Math.max(6, (pill.at[1] / height) * 100))}%`,
            }}
          >
            {pill.tag}
          </span>
        ))}
      </div>
      <p className={cn("mt-2 truncate font-mono text-[10.5px]", tone ? TONE_TEXT[tone] : "text-ink-muted")}>
        {caption ?? (pills.length > 0 ? pills.map((p) => p.tag).join(" · ") : "not here")}
      </p>
    </figure>
  );
}
