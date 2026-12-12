import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { RESOURCES } from "@/lib/links";
import {
  WARM_FAILED,
  startWarmup,
  useGpuStatus,
  useRequestPending,
  useSeconds,
  useWarm,
  warmingText,
} from "@/lib/gpu-status";
import { MODELS, type ModelKey } from "@/components/studio/api";
import { InfoButton } from "@/components/info";

const NAV = [
  { label: "X-ray", id: "xray" },
  { label: "Agent", id: "agent" },
  { label: "Voice", id: "voice" },
  { label: "Benchmarks", id: "benchmarks" },
  { label: "Models", id: "models" },
  { label: "Stack", id: "stack" },
] as const;

export type StudioMode = "digitizer" | "agent";

/** Phones and tablets: a menu button that opens the section links under the header. */
function MobileNav() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);
  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="section-menu"
        aria-label={open ? "Close the section menu" : "Open the section menu"}
        onClick={() => setOpen((o) => !o)}
        className="flex size-9 flex-col items-center justify-center gap-[5px] rounded-md border border-hairline bg-card text-ink transition-colors duration-200 hover:bg-band"
      >
        <span aria-hidden="true" className={cn("h-px w-4 bg-ink transition-transform duration-200", open && "translate-y-[3px] rotate-45")} />
        <span aria-hidden="true" className={cn("h-px w-4 bg-ink transition-transform duration-200", open && "-translate-y-[3px] -rotate-45")} />
      </button>
      {open ? (
        <nav id="section-menu" aria-label="Sections" className="absolute inset-x-0 top-[60px] border-b border-hairline bg-card shadow-soft">
          <ul className="mx-auto grid max-w-[1440px] grid-cols-2 gap-1 px-4 py-3 sm:grid-cols-3">
            {NAV.map((item) => (
              <li key={item.id}>
                <Link
                  to="/"
                  hash={item.id}
                  onClick={() => setOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-[14px] font-medium text-ink transition-colors duration-200 hover:bg-band"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mx-auto max-w-[1440px] border-t border-hairline px-4 pb-4 pt-3">
            <p className="px-3 font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-ink-muted">Resources</p>
            <ul className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3">
              {RESOURCES.map(([label, href]) => (
                <li key={href}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener"
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-2.5 text-[14px] font-medium text-ink transition-colors duration-200 hover:bg-band"
                  >
                    {label} ↗
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>
      ) : null}
    </div>
  );
}

/** Quiet dot: the page pings the service on load, so the GPU wakes while the visitor reads. */
function GpuStatus({ className }: { className?: string }) {
  const ready = useGpuStatus() === "ready";
  return (
    <span
      className={cn("inline-flex items-center gap-2 font-mono text-[11px] text-ink-muted", className)}
      aria-live="polite"
    >
      <span className={cn("size-1.5 rounded-full", ready ? "bg-cypress" : "bg-ink-muted/50")} aria-hidden="true" />
      {ready ? "Ready" : "Standby"}
    </span>
  );
}

/** Paper, Code and Hugging Face: quiet external links, shared by both headers. */
export function Resources({ className }: { className?: string }) {
  return (
    <ul className={cn("items-center gap-4 font-mono text-[11px]", className)} aria-label="Resources">
      {RESOURCES.map(([label, href]) => (
        <li key={href}>
          <a
            href={href}
            target="_blank"
            rel="noopener"
            className="whitespace-nowrap text-ink-muted transition-colors duration-200 hover:text-ink"
          >
            {label} ↗
          </a>
        </li>
      ))}
    </ul>
  );
}

const Divider = ({ className }: { className?: string }) => (
  <span className={cn("h-4 w-px shrink-0 bg-hairline", className)} aria-hidden="true" />
);

/** Studio status: warming up 26B-A4B, a request in flight, or the plain Ready and Standby dot. */
export function StudioStatus({ model, className }: { model: ModelKey; className?: string }) {
  const gpu = useGpuStatus();
  const warm = useWarm();
  const pending = useRequestPending();
  const waiting = model === "26b" && warm.state !== "ready" && warm.state !== "failed";
  const failed = model === "26b" && warm.state === "failed";
  const seconds = useSeconds(warm.startedAt, waiting && warm.state === "warming");
  const amber = waiting || failed;
  const label = failed ? WARM_FAILED : waiting ? warmingText(seconds) : pending ? "Running" : gpu === "ready" ? "Ready" : "Standby";
  return (
    <span className={cn("items-center gap-2 whitespace-nowrap font-mono text-[11px] text-ink-muted", className)} aria-live="polite" data-testid="studio-status">
      <span
        className={cn(
          "size-1.5 shrink-0 rounded-full",
          amber ? "bg-amber" : pending || gpu === "ready" ? "bg-cypress" : "bg-ink-muted/50",
          (waiting || pending) && "animate-pulse motion-reduce:animate-none",
        )}
        aria-hidden="true"
      />
      <span className={cn("tabular-nums", amber && "text-amber")}>{label}</span>
      {failed ? (
        <button
          type="button"
          onClick={() => startWarmup(MODELS["26b"].id)}
          className="h-6 rounded-md border border-amber-line bg-amber-tint px-2 text-[10.5px] font-medium text-amber transition-colors duration-200 hover:bg-card"
        >
          Retry warm-up
        </button>
      ) : null}
    </span>
  );
}

const PILL =
  "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress";

export function StudioLink({ className }: { className?: string }) {
  return (
    <Link to="/studio" className={cn(PILL, "bg-cypress text-primary-foreground hover:bg-cypress-hover", className)}>
      Open Live Studio
      <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
        →
      </span>
    </Link>
  );
}

function Mark() {
  return (
    <span className="flex size-[18px] items-center justify-center rounded-full border-2 border-cypress" aria-hidden="true">
      <span className="size-1.5 rounded-full bg-cypress" />
    </span>
  );
}

function SectionNav() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;
    const onScroll = () => {
      let current: string | null = null;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= 140) current = el.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav aria-label="Sections" className="hidden items-center justify-self-center gap-1 lg:flex">
      {NAV.map((item) => (
        <Link
          key={item.id}
          to="/"
          hash={item.id}
          className={cn(
            "rounded-md px-2 py-1.5 text-[13px] font-medium transition-colors duration-200 hover:text-ink xl:px-3",
            active === item.id ? "bg-band text-ink" : "text-ink-muted",
          )}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Search params for a Studio link; the defaults (Digitizer, E4B) stay out of the URL. */
const studioSearch = (mode: StudioMode, model: ModelKey) => ({
  ...(mode === "agent" ? { mode: "agent" as const } : {}),
  ...(model === "26b" ? { model: "26b" as const } : {}),
});

function ModeToggle({ mode, model }: { mode: StudioMode; model: ModelKey }) {
  const item = (on: boolean) =>
    cn(
      "inline-flex h-8 items-center whitespace-nowrap rounded-md px-3 text-[12.5px] font-medium transition-colors duration-200",
      on ? "bg-ink text-primary-foreground" : "text-ink hover:bg-band",
    );
  return (
    <div className="flex items-center gap-0.5 rounded-lg border border-hairline bg-card p-0.5" role="group" aria-label="Studio mode">
      <Link
        to="/studio"
        search={studioSearch("digitizer", model)}
        aria-current={mode === "digitizer" ? "page" : undefined}
        className={item(mode === "digitizer")}
      >
        <span className="min-[1440px]:hidden">Digitizer</span>
        <span className="hidden min-[1440px]:inline">P&amp;ID Digitizer</span>
      </Link>
      <Link
        to="/studio"
        search={studioSearch("agent", model)}
        aria-current={mode === "agent" ? "page" : undefined}
        className={item(mode === "agent")}
      >
        <span className="min-[1440px]:hidden">Agent</span>
        <span className="hidden min-[1440px]:inline">Plant Graph &amp; Voice Agent</span>
      </Link>
    </div>
  );
}

/** Which CAI-1 model the Studio runs: Cypress for E4B, Steel Navy for 26B-A4B. */
export function ModelSwitch({ mode, model, wide = false }: { mode: StudioMode; model: ModelKey; wide?: boolean }) {
  return (
    <div
      className={cn("flex items-center gap-0.5 rounded-lg border border-hairline bg-card p-0.5", wide && "w-full")}
      role="group"
      aria-label="Model"
    >
      {(["e4b", "26b"] as const).map((key) => {
        const m = MODELS[key];
        const on = model === key;
        return (
          <Link
            key={key}
            to="/studio"
            search={studioSearch(mode, key)}
            replace
            aria-current={on ? "true" : undefined}
            title={`${m.id} · ${m.note}`}
            className={cn(
              "inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md px-3 font-mono text-[11.5px] font-medium transition-colors duration-200",
              wide && "flex-1",
              on ? (key === "e4b" ? "bg-cypress text-primary-foreground" : "bg-navy text-primary-foreground") : "text-ink hover:bg-band",
            )}
          >
            {wide ? m.label : (
              <>
                <span className="2xl:hidden">{m.short}</span>
                <span className="hidden 2xl:inline">{m.label}</span>
              </>
            )}
          </Link>
        );
      })}
    </div>
  );
}

export function SiteHeader({
  variant = "home",
  mode = "digitizer",
  model = "e4b",
}: {
  variant?: "home" | "studio";
  mode?: StudioMode;
  model?: ModelKey;
}) {
  const studio = variant === "studio";
  return (
    <header className="sticky top-0 z-50 h-[60px] shrink-0 border-b border-hairline bg-header">
      <div
        className={cn(
          "mx-auto grid h-full items-center gap-3 px-4 sm:gap-5 lg:px-6",
          studio ? "grid-cols-[minmax(0,1fr)_auto]" : "max-w-[1440px] grid-cols-[auto_minmax(0,1fr)_auto] lg:px-12",
        )}
      >
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label="CAI-1 home">
            <Mark />
            <span className="text-[17px] font-bold tracking-[-0.01em] text-ink">CAI-1</span>
          </Link>
          {studio ? (
            <>
              <span className="hidden font-mono text-[11px] text-ink-muted xl:inline">/ studio</span>
              <ModeToggle mode={mode} model={model} />
            </>
          ) : (
            <span className="hidden border-l border-hairline pl-4 font-mono text-[9.5px] tracking-[0.18em] text-ink-muted min-[1440px]:inline">
              P&amp;ID · PLANT GRAPH · VOICE
            </span>
          )}
        </div>

        {studio ? null : <SectionNav />}

        <div className="flex shrink-0 items-center gap-3 justify-self-end sm:gap-4">
          {/* When space runs out the status goes first, then the tagline (on the Studio: the crumb). */}
          <Resources className={studio ? "hidden xl:flex" : "hidden lg:flex"} />
          <Divider className="hidden xl:block" />
          {studio ? (
            <StudioStatus model={model} className="hidden lg:inline-flex" />
          ) : (
            <GpuStatus className="hidden sm:inline-flex lg:hidden xl:inline-flex" />
          )}
          {studio ? (
            <>
              <div className="hidden items-center gap-1.5 md:flex">
                <ModelSwitch mode={mode} model={model} />
                <InfoButton topic="model" />
              </div>
              <Link
                to="/"
                aria-label="Back to the overview"
                className={cn(PILL, "h-9 border border-hairline bg-card px-3.5 text-[13px] text-ink hover:bg-band")}
              >
                <span aria-hidden="true">←</span>
                <span className="hidden sm:inline">Overview</span>
              </Link>
            </>
          ) : (
            <>
              <StudioLink className="h-9 px-4 text-[13px]" />
              <MobileNav />
            </>
          )}
        </div>
      </div>
    </header>
  );
}
