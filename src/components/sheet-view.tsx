import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { findRoute, parseSheetSvg, routeLength, type Pt, type SheetGeometry } from "@/lib/sheet-svg";
import { API_BASE } from "@/components/studio/api";

export type LoadedSheet = { href: string; geo: SheetGeometry };
export type Tone = "cypress" | "navy" | "amber";
export type SheetMark = { tag: string; tone: Tone };

const cache = new Map<string, Promise<LoadedSheet>>();

async function fetchSvg(url: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (!res.ok) throw new Error(`sheet ${res.status}`);
  const text = await res.text();
  if (!text.includes("<svg")) throw new Error("not an svg");
  return text;
}

/** "live" asks the service first and falls back to the saved copy; "static" reads the saved copy. */
export function loadSheet(id: string, source: "static" | "live"): Promise<LoadedSheet> {
  const key = `${source}:${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const local = `/images/sheets/s${id}.svg`;
  const job = (async () => {
    let text: string;
    if (source === "live") {
      try {
        text = await fetchSvg(`${API_BASE}/api/sheet/${encodeURIComponent(id)}/svg`);
      } catch {
        text = await fetchSvg(local);
      }
    } else {
      text = await fetchSvg(local);
    }
    return { href: URL.createObjectURL(new Blob([text], { type: "image/svg+xml" })), geo: parseSheetSvg(text) };
  })();
  job.catch(() => cache.delete(key));
  cache.set(key, job);
  return job;
}

export function useSheet(id: string | null, source: "static" | "live"): LoadedSheet | null {
  const [state, setState] = useState<{ key: string; sheet: LoadedSheet } | null>(null);
  const key = id === null ? null : `${source}:${id}`;
  useEffect(() => {
    if (id === null) return;
    let live = true;
    loadSheet(id, source).then(
      (sheet) => {
        if (live) setState({ key: `${source}:${id}`, sheet });
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [id, source]);
  return state && state.key === key ? state.sheet : null;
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

/**
 * One small plant sheet. Routes follow the drawn pipes as a thin continuous line with a
 * gliding dot; tags sit in opaque pills above the line so nothing crosses their text.
 */
export function SheetMini({
  id,
  source,
  title,
  tone,
  marks = [],
  routes = [],
  caption,
}: {
  id: string;
  source: "static" | "live";
  title: string;
  tone?: Tone | undefined;
  marks?: SheetMark[];
  routes?: [string, string][];
  caption?: string | undefined;
}) {
  const sheet = useSheet(id, source);
  const reduced = usePrefersReducedMotion();
  const height = sheet?.geo.height ?? 667;

  const lines: Pt[][] = [];
  if (sheet) {
    for (const [from, to] of routes) {
      const pts = findRoute(sheet.geo, from, to);
      if (pts && pts.length > 1) lines.push(pts);
    }
  }
  const pills: { tag: string; tone: Tone; at: Pt }[] = [];
  if (sheet) {
    for (const mark of marks) {
      const at = sheet.geo.labels.get(mark.tag)?.[0];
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
        {sheet ? (
          <img src={sheet.href} alt={`Drawing of ${title}`} className="absolute inset-0 size-full" draggable={false} />
        ) : null}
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
