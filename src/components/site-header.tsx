import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const HEALTH_URL = "https://bart-szczepanski--cai1-inference-cai1server-web.us-east.modal.run/health";

const NAV = [
  { label: "Overview", id: "overview" },
  { label: "Story", id: "story" },
  { label: "Benchmarks", id: "benchmarks" },
  { label: "Method", id: "method" },
  { label: "Reproduce", id: "reproduce" },
  { label: "Platforms", id: "platforms" },
] as const;

function GpuStatus() {
  const [live, setLive] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10_000);
    fetch(HEALTH_URL, { signal: controller.signal })
      .then((res) => setLive(res.ok))
      .catch(() => setLive(false))
      .finally(() => window.clearTimeout(timer));
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, []);

  return (
    <span
      className="hidden h-7 w-[112px] items-center justify-center gap-1.5 rounded-full border border-rule bg-background font-mono text-[10px] tracking-[0.04em] text-ink-muted sm:inline-flex"
      aria-live="polite"
    >
      <span
        className={cn("size-1.5 rounded-full", live ? "bg-cypress" : "bg-ink-muted/60")}
        aria-hidden="true"
      />
      {live ? "L40S live" : "L40S standby"}
    </span>
  );
}

export function StudioLink({ className }: { className?: string }) {
  return (
    <Link
      to="/studio"
      className={cn(
        "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[5px] bg-cypress font-medium text-primary-foreground transition-colors hover:bg-cypress-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress",
        className,
      )}
    >
      Open Live Studio <span aria-hidden="true">→</span>
    </Link>
  );
}

export function SiteHeader() {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const els = NAV.map((n) => document.getElementById(n.id)).filter(
      (el): el is HTMLElement => el !== null,
    );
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
    <header className="sticky top-0 z-50 h-[60px] border-b border-ink bg-background">
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-6 lg:px-12">
        <Link to="/" hash="overview" className="flex shrink-0 items-center gap-3" aria-label="CAI-1 home">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-2 bg-cypress" />
            <span className="size-2 bg-navy" />
          </span>
          <span className="text-[17px] font-bold tracking-[-0.01em] text-ink">CAI-1</span>
          <span className="hidden border-l border-rule pl-3 font-mono text-[9px] tracking-[0.2em] text-ink-muted xl:inline">
            P&amp;ID · PLANT GRAPH · VOICE
          </span>
        </Link>

        <nav aria-label="Sections" className="hidden h-full items-stretch justify-center gap-7 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.id}
              to="/"
              hash={item.id}
              className={cn(
                "relative inline-flex items-center text-[13px] transition-colors hover:text-ink",
                active === item.id ? "font-medium text-ink" : "text-ink-muted",
              )}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-x-0 -bottom-px h-0.5 bg-cypress transition-opacity",
                  active === item.id ? "opacity-100" : "opacity-0",
                )}
              />
            </Link>
          ))}
        </nav>
        <span className="lg:hidden" />

        <div className="flex shrink-0 items-center gap-2.5">
          <GpuStatus />
          <StudioLink className="h-9 px-4 text-[13px]" />
        </div>
      </div>
    </header>
  );
}
