import { Link } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
      className="hidden h-8 w-[124px] items-center justify-center gap-2 rounded-full bg-card/70 font-mono text-[10px] tracking-[0.04em] text-ink-muted ring-1 ring-hairline sm:inline-flex"
      aria-live="polite"
    >
      <span className="relative flex size-1.5" aria-hidden="true">
        {live ? (
          <span className="absolute inset-0 animate-ping rounded-full bg-cypress-tint motion-reduce:animate-none" />
        ) : null}
        <span className={cn("relative size-1.5 rounded-full", live ? "bg-cypress-tint" : "bg-ink-muted/60")} />
      </span>
      {live ? "Modal L40S live" : "L40S standby"}
    </span>
  );
}

export function StudioLink({ className }: { className?: string }) {
  return (
    <Link
      to="/studio"
      className={cn(
        "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-cypress font-medium text-primary-foreground transition-all duration-300 hover:-translate-y-0.5 hover:bg-cypress-hover hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress motion-reduce:hover:translate-y-0",
        className,
      )}
    >
      Open Live Studio
      <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}

export function SiteHeader({ variant = "home" }: { variant?: "home" | "studio" }) {
  const [active, setActive] = useState<string | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);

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

  // One underline that slides to the active link.
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const link = active ? nav.querySelector<HTMLElement>(`[data-nav="${active}"]`) : null;
      setBar(link ? { left: link.offsetLeft, width: link.offsetWidth } : null);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [active]);

  return (
    <header className="sticky top-0 z-50 h-[60px] border-b border-hairline bg-header backdrop-blur-xl">
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-6 px-5 lg:px-12">
        <Link to="/" hash="overview" className="flex shrink-0 items-center gap-3" aria-label="CAI-1 home">
          <span className="flex gap-[3px]" aria-hidden="true">
            <span className="size-2 rounded-[2px] bg-cypress" />
            <span className="size-2 rounded-[2px] bg-navy" />
          </span>
          <span className="text-[17px] font-bold tracking-[-0.01em] text-ink">CAI-1</span>
          <span className="hidden border-l border-rule pl-3 font-mono text-[9px] tracking-[0.2em] text-ink-muted xl:inline">
            P&amp;ID · PLANT GRAPH · VOICE
          </span>
        </Link>

        <nav
          ref={navRef}
          aria-label="Sections"
          className="relative hidden h-full items-stretch justify-self-center gap-7 lg:flex"
        >
          {NAV.map((item) => (
            <Link
              key={item.id}
              to="/"
              hash={item.id}
              data-nav={item.id}
              className={cn(
                "inline-flex items-center text-[13px] transition-colors duration-300 hover:text-ink",
                active === item.id ? "font-medium text-ink" : "text-ink-muted",
              )}
            >
              {item.label}
            </Link>
          ))}
          <span
            aria-hidden="true"
            className={cn(
              "absolute -bottom-px left-0 h-0.5 rounded-full bg-cypress transition-[transform,width,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              bar ? "opacity-100" : "opacity-0",
            )}
            style={{ width: bar?.width ?? 0, transform: `translateX(${bar?.left ?? 0}px)` }}
          />
        </nav>
        <span className="lg:hidden" />

        <div className="flex shrink-0 items-center gap-2.5">
          <GpuStatus />
          {variant === "studio" ? (
            <span
              aria-current="page"
              className="inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full bg-cypress px-4 text-[13px] font-medium text-primary-foreground ring-1 ring-cypress-tint/40"
            >
              <span className="size-1.5 rounded-full bg-cypress-tint" aria-hidden="true" />
              Live Studio
            </span>
          ) : (
            <StudioLink className="h-9 px-4 text-[13px]" />
          )}
        </div>
      </div>
    </header>
  );
}
