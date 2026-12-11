import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/** Mono XML listing; the active element's lines are tinted and scrolled into view. */
export function XmlView({
  lines,
  blocks,
  active,
  onActive,
  className,
}: {
  lines: string[];
  /** For each detected object, the first and last line of its XML element. */
  blocks: ([number, number] | null)[];
  active: number | null;
  onActive?: (index: number) => void;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const inside = useRef(false);
  const owner = new Map<number, number>();
  blocks.forEach((b, i) => {
    if (!b) return;
    for (let n = b[0]; n <= b[1]; n++) owner.set(n, i);
  });
  const block = active === null ? null : (blocks[active] ?? null);
  const start = block?.[0] ?? null;

  useEffect(() => {
    const el = box.current;
    if (!el || start === null || inside.current) return;
    const line = el.querySelector<HTMLElement>(`[data-line="${start}"]`);
    if (!line) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: Math.max(0, line.offsetTop - 36), behavior: reduced ? "auto" : "smooth" });
  }, [start]);

  return (
    <div
      ref={box}
      onPointerEnter={() => (inside.current = true)}
      onPointerLeave={() => (inside.current = false)}
      className={cn("relative overflow-y-auto overflow-x-hidden font-mono text-[11px] leading-[1.75]", className)}
    >
      <div className="py-2">
        {lines.map((line, n) => {
          const own = owner.get(n);
          const on = block !== null && n >= block[0] && n <= block[1];
          return (
            <div
              key={n}
              data-line={n}
              {...(own !== undefined && onActive ? { onPointerEnter: () => onActive(own) } : {})}
              className={cn(
                // Long lines wrap with a hanging indent; the TagName itself never breaks or clips.
                "whitespace-pre-wrap border-l-2 py-px pl-[calc(0.75rem+4ch)] pr-3 -indent-[4ch] [overflow-wrap:anywhere]",
                on ? "border-cypress bg-cypress-tint" : "border-transparent",
              )}
            >
              {line.split(/(TagName="[^"]*")/).map((chunk, c) => {
                const parts = chunk.split(/("[^"]*")/).map((part, i) => (
                  <span key={i} className={i % 2 === 1 ? "text-ink" : "text-navy"}>
                    {part}
                  </span>
                ));
                return c % 2 === 1 ? (
                  <span key={c} className="whitespace-nowrap font-medium">
                    {parts}
                  </span>
                ) : (
                  <span key={c}>{parts}</span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
