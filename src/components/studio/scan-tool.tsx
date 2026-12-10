import { useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  API_BASE,
  CROPS,
  MODELS,
  componentClassFor,
  downloadBlob,
  type ModelKey,
  type ScanResult,
} from "./api";

export type ScanSource =
  | { kind: "preset"; crop: string }
  | { kind: "upload"; name: string; dataUrl: string };

const CHIP =
  "inline-flex h-8 items-center rounded-full px-3 font-mono text-[11px] ring-1 transition-all duration-300";

export function ScanCanvas({
  source,
  onSource,
  result,
  results,
  view,
  onView,
  selected,
  onSelect,
  busy,
}: {
  source: ScanSource;
  onSource: (s: ScanSource) => void;
  result: ScanResult | undefined;
  results: Partial<Record<ModelKey, ScanResult>>;
  view: ModelKey;
  onView: (m: ModelKey) => void;
  selected: string | null;
  onSelect: (tag: string) => void;
  busy: boolean;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const src = source.kind === "preset" ? `${API_BASE}/api/crop/${source.crop}` : source.dataUrl;
  // The first held-out crop ships with the site, so it shows instantly under the live one.
  const instant = source.kind === "preset" && source.crop === CROPS[0];
  const centers = useMemo(() => {
    const map = new Map<string, [number, number]>();
    for (const o of result?.objects ?? []) map.set(o.tag, [(o.bbox[0] + o.bbox[2]) / 2, (o.bbox[1] + o.bbox[3]) / 2]);
    return map;
  }, [result]);

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadError("Choose an image file (JPG or PNG).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setUploadError("That image is over 8 MB. Choose a smaller one.");
      return;
    }
    setUploadError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") onSource({ kind: "upload", name: file.name, dataUrl: reader.result });
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {CROPS.map((crop) => {
          const on = source.kind === "preset" && source.crop === crop;
          return (
            <button
              key={crop}
              type="button"
              disabled={busy}
              aria-pressed={on}
              onClick={() => onSource({ kind: "preset", crop })}
              className={cn(
                CHIP,
                on
                  ? "bg-cypress/20 text-cypress-tint ring-cypress-tint/40"
                  : "text-ink-muted ring-hairline hover:bg-band hover:text-ink",
                busy && "opacity-60",
              )}
            >
              {crop}
            </button>
          );
        })}
        <button
          type="button"
          disabled={busy}
          onClick={() => fileRef.current?.click()}
          className={cn(
            CHIP,
            source.kind === "upload"
              ? "bg-navy/25 text-navy-tint ring-navy-tint/40"
              : "text-ink ring-hairline hover:bg-band",
            busy && "opacity-60",
          )}
        >
          {source.kind === "upload" ? `Uploaded · ${source.name}` : "Upload P&ID"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Upload P&ID image"
          onChange={(e) => {
            onFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
      {uploadError ? <p className="text-[12.5px] text-amber">{uploadError}</p> : null}

      <div className="flex flex-1 items-center justify-center">
        <div
          className="relative w-full max-w-[640px] overflow-hidden rounded-xl bg-paper shadow-lift ring-1 ring-hairline"
          style={instant ? { backgroundImage: "url(/images/open100_pos_01_s7.jpg)", backgroundSize: "100% 100%" } : undefined}
        >
          <img
            key={src}
            src={src}
            alt={source.kind === "preset" ? `Held-out OPEN100 crop ${source.crop}` : `Uploaded drawing ${source.name}`}
            width={640}
            height={640}
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(src)}
            className={cn("block h-auto w-full", !instant && loaded !== src && "min-h-[320px] opacity-0")}
          />
          {!instant && loaded !== src ? (
            <p className="absolute inset-0 flex items-center justify-center px-6 text-center font-mono text-[12px] text-navy">
              {failed === src ? "This crop could not be loaded from Modal." : "Loading crop from Modal L40S..."}
            </p>
          ) : null}

          {result ? (
            <>
              <svg
                viewBox="0 0 1000 1000"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
                aria-hidden="true"
              >
                {result.connections.map((c) => {
                  const a = centers.get(c.from);
                  const b = centers.get(c.to);
                  if (!a || !b) return null;
                  return (
                    <line
                      key={`${c.from}-${c.to}`}
                      x1={a[0]}
                      y1={a[1]}
                      x2={b[0]}
                      y2={b[1]}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                      vectorEffect="non-scaling-stroke"
                      className="dash-flow stroke-navy"
                    />
                  );
                })}
                {result.objects.map((o) => (
                  <rect
                    key={o.tag}
                    x={o.bbox[0]}
                    y={o.bbox[1]}
                    width={o.bbox[2] - o.bbox[0]}
                    height={o.bbox[3] - o.bbox[1]}
                    strokeWidth={selected === o.tag ? 3 : 2}
                    vectorEffect="non-scaling-stroke"
                    onClick={() => onSelect(o.tag)}
                    className={cn(
                      "cursor-pointer stroke-cypress transition-colors",
                      selected === o.tag ? "fill-cypress/25" : "fill-cypress/5 hover:fill-cypress/15",
                    )}
                  />
                ))}
              </svg>
              {result.objects.map((o, i) => {
                const below = i % 2 === 1;
                return (
                  <button
                    key={o.tag}
                    type="button"
                    onClick={() => onSelect(o.tag)}
                    aria-pressed={selected === o.tag}
                    aria-label={`Inspect ${o.tag}`}
                    className={cn(
                      "turn-in absolute whitespace-nowrap rounded-[3px] px-1.5 py-0.5 font-mono text-[10px] font-medium text-primary-foreground",
                      selected === o.tag ? "bg-navy" : "bg-cypress",
                      !below && "-translate-y-full",
                    )}
                    style={{
                      left: `${o.bbox[0] / 10}%`,
                      top: `${(below ? o.bbox[3] : o.bbox[1]) / 10}%`,
                      animationDelay: `${i * 90}ms`,
                    }}
                  >
                    {o.tag}
                  </button>
                );
              })}
            </>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-ink-muted">
          {result
            ? `${result.sheetId ?? "drawing"} · ${result.objects.length} symbols · ${result.connections.length} connections${result.latency !== null ? ` · ${result.latency.toFixed(1)}s` : ""}`
            : source.kind === "preset"
              ? "OPEN100 · held out · press Run on Modal L40S to scan"
              : "Your drawing · press Run on Modal L40S to scan"}
        </p>
        {results.cai && results.base ? (
          <div role="group" aria-label="Result shown" className="flex rounded-full bg-band p-0.5 font-mono text-[11px]">
            {(["cai", "base"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={view === key}
                onClick={() => onView(key)}
                className={cn(
                  "rounded-full px-3 py-1.5 transition-colors",
                  view === key ? "bg-card font-medium text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                {MODELS[key].label}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function ScanInspector({
  result,
  selected,
  modelLabel,
}: {
  result: ScanResult | undefined;
  selected: string | null;
  modelLabel: string;
}) {
  const [pane, setPane] = useState<"xml" | "json">("xml");
  const object = result?.objects.find((o) => o.tag === selected) ?? null;
  const linked = result
    ? result.connections
        .filter((c) => c.from === selected || c.to === selected)
        .map((c) => (c.from === selected ? c.to : c.from))
    : [];

  if (!result) {
    return (
      <div className="flex h-full flex-col">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">Inspector</p>
        <p className="mt-4 text-[14px] leading-relaxed text-ink-muted">
          Run the scan to see detected symbols, their DEXPI classes and the exported XML.
        </p>
      </div>
    );
  }

  const rows: [string, string][] = object
    ? [
        ["Tag", object.tag],
        ["Class", object.symbolClass],
        ["DEXPI ComponentClass", componentClassFor(result.dexpiXml, object.tag) ?? "not in XML"],
        ["Extent", object.bbox.join(" ")],
        ["Connected to", linked.length > 0 ? linked.join(", ") : "none returned"],
      ]
    : [];

  return (
    <div className="flex h-full min-w-0 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-ink-muted">
          Selected symbol · {modelLabel}
        </p>
        {result.askExpert ? (
          <span className="rounded-full bg-amber/15 px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.06em] text-amber ring-1 ring-amber/40">
            ASK EXPERT · ABSTAINED
          </span>
        ) : null}
      </div>

      {object ? (
        <>
          <p className="mt-2 font-mono text-[20px] font-medium text-ink">{object.tag}</p>
          <dl className="mt-3 divide-y divide-rule border-y border-rule text-[12.5px]">
            {rows.map(([term, value]) => (
              <div key={term} className="grid grid-cols-[9.5rem_minmax(0,1fr)] gap-3 py-2">
                <dt className="text-ink-muted">{term}</dt>
                <dd className="break-words font-mono text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p className="mt-3 text-[13.5px] leading-relaxed text-ink-muted">
          {result.objects.length > 0
            ? "Click a box on the drawing to inspect it."
            : result.askExpert
              ? "The model found nothing it could ground on this crop and asked for an expert instead of guessing."
              : "No tagged symbols were returned for this drawing."}
        </p>
      )}

      <div className="mt-5 flex items-center gap-1 font-mono text-[11px]" role="tablist" aria-label="Output format">
        {(
          [
            ["xml", "DEXPI XML"],
            ["json", "Grounded JSON"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={pane === key}
            onClick={() => setPane(key)}
            className={cn(
              "rounded-full px-3 py-1.5 transition-colors",
              pane === key ? "bg-band font-medium text-ink" : "text-ink-muted hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <pre className="mt-2 max-h-[300px] min-h-[140px] flex-1 overflow-auto rounded-xl bg-cream p-3.5 font-mono text-[11px] leading-[1.7] text-ink-muted ring-1 ring-hairline">
        <code>{pane === "xml" ? result.dexpiXml || "No DEXPI XML was returned." : result.groundedJson}</code>
      </pre>

      <button
        type="button"
        disabled={!result.dexpiXml}
        onClick={() =>
          downloadBlob(
            new Blob([result.dexpiXml], { type: "application/xml;charset=utf-8" }),
            `${(result.sheetId ?? "cai1_drawing").toLowerCase()}_dexpi.xml`,
          )
        }
        className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-cypress px-5 text-[13px] font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-cypress-hover hover:shadow-lift disabled:pointer-events-none disabled:opacity-40 motion-reduce:hover:translate-y-0"
      >
        Download DEXPI XML
      </button>
    </div>
  );
}
