import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Renders `backtick` spans as mono code so tags and numbers stay inline in copy. */
export function Rich({ children, codeClassName }: { children: string; codeClassName?: string }) {
  return (
    <>
      {children.split("`").map((part, i) =>
        i % 2 === 1 ? (
          <code
            key={i}
            className={cn("font-mono text-[0.9em] font-medium tabular-nums", codeClassName ?? "text-ink")}
          >
            {part}
          </code>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        "font-mono text-[11px] font-medium uppercase tracking-[0.2em] tabular-nums text-ink-muted",
        className,
      )}
    >
      {children}
    </p>
  );
}

/** Glides its children in (y 24 -> 0, fade) the first time they enter the viewport. */
export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        setShown(true);
        io.disconnect();
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-shown={shown}
      className={cn("reveal", className)}
      style={{ "--reveal-delay": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/** Floating white card: soft hairline ring and layered diffused shadow. */
export const SURFACE = "rounded-2xl bg-card shadow-soft ring-1 ring-hairline";

export function Section({
  id,
  wash,
  children,
}: {
  id?: string;
  wash?: "cypress" | "navy";
  children: ReactNode;
}) {
  return (
    <section {...(id ? { id } : {})} className="relative scroll-mt-[60px]">
      {wash ? (
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0", wash === "cypress" ? "wash-cypress" : "wash-navy")}
        />
      ) : null}
      <div className="relative mx-auto max-w-[1440px] px-5 py-24 lg:px-12">{children}</div>
    </section>
  );
}

export function SectionHead({
  eyebrow,
  title,
  note,
}: {
  eyebrow: string;
  title: string;
  note?: string;
}) {
  return (
    <Reveal className="mb-10 grid items-end gap-6 lg:mb-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-12">
      <div className="min-w-0">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-4 max-w-4xl text-[clamp(2rem,4vw,3.25rem)] font-bold leading-[1.04] tracking-[-0.035em] text-ink">
          {title}
        </h2>
      </div>
      {note ? <p className="text-sm leading-relaxed text-ink-muted lg:pb-1.5">{note}</p> : null}
    </Reveal>
  );
}

/** Counts up from 0 when it scrolls into view; static for reduced-motion visitors. */
export function CountUp({
  value,
  decimals = 1,
  suffix = "%",
}: {
  value: number;
  decimals?: number;
  suffix?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        io.disconnect();
        const t0 = performance.now();
        const duration = 1200;
        const tick = (t: number) => {
          const p = Math.min(1, (t - t0) / duration);
          setShown(value * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <span ref={ref} className="tabular-nums">
      {shown.toFixed(decimals)}
      {suffix}
    </span>
  );
}
