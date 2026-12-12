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
            className={cn("font-mono text-[0.9em] font-medium tabular-nums", codeClassName ?? "text-ink", part.length <= 30 && "whitespace-nowrap")}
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
        "font-mono text-[11px] font-medium uppercase tracking-[0.18em] tabular-nums text-ink-muted",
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

/** Floating white card: crisp hairline and one soft shadow. */
export const SURFACE = "rounded-xl border border-hairline bg-card shadow-soft";

export function Section({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <section {...(id ? { id } : {})} className="scroll-mt-[60px] border-t border-hairline">
      <div className="mx-auto max-w-[1440px] px-5 py-[72px] lg:px-12">{children}</div>
    </section>
  );
}

/** Numbered eyebrow, heading and one plain paragraph. Copy keeps its tags in `backticks`. */
export function SectionHead({
  eyebrow,
  title,
  body,
  children,
}: {
  eyebrow: string;
  title: string;
  body?: string;
  /** Sits under the intro paragraph, for example a link button. */
  children?: ReactNode;
}) {
  const [no, ...rest] = eyebrow.split(" · ");
  return (
    <Reveal className="mb-10">
      <Eyebrow>
        <span className="text-cypress">{no}</span>
        {rest.length > 0 ? ` · ${rest.join(" · ")}` : null}
      </Eyebrow>
      <h2 className="mt-4 max-w-[880px] text-[clamp(1.9rem,3.4vw,2.6rem)] font-bold leading-[1.08] tracking-[-0.03em] text-ink">
        {title}
      </h2>
      {body ? (
        <p className="mt-4 max-w-[880px] text-[15.5px] leading-[1.65] text-ink-muted">
          <Rich>{body}</Rich>
        </p>
      ) : null}
      {children ? <div className="mt-5">{children}</div> : null}
    </Reveal>
  );
}

export type Metric = { value: string; label: string; note: string };

/** Three ruled numbers under a section. */
export function Metrics({ items }: { items: Metric[] }) {
  return (
    <dl className="mt-8 grid grid-cols-[minmax(0,1fr)] border-t border-rule md:grid-cols-3">
      {items.map((m, i) => (
        <div
          key={m.label}
          className={cn(
            "flex flex-col border-b border-hairline py-5 md:border-b-0 md:px-6",
            i === 0 ? "md:pl-0" : "md:border-l md:border-hairline",
          )}
        >
          <dt className="order-2 mt-3 text-[14px] font-medium text-ink">{m.label}</dt>
          <dd className="order-1 font-mono text-[clamp(1.4rem,2.2vw,1.75rem)] font-medium leading-none tracking-[-0.02em] tabular-nums text-ink">
            {m.value}
          </dd>
          <dd className="order-3 mt-1 font-mono text-[11px] leading-relaxed text-ink-muted">{m.note}</dd>
        </div>
      ))}
    </dl>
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
