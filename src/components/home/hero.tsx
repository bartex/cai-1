import { Link } from "@tanstack/react-router";
import { StudioLink } from "@/components/site-header";
import { cn } from "@/lib/utils";
import { CountUp } from "./primitives";

const TELEMETRY = [
  { value: 84.4, label: "Gate 2 plant-graph tasks · both models", bar: "bg-cypress" },
  { value: 90.0, label: "Gate 5 alarm-flood RCA · E4B", bar: "bg-cypress" },
  { value: 52.8, label: "MMMU-Engineering · 26B-A4B", bar: "bg-navy" },
  { value: 0.0, label: "False-confident answers", bar: "bg-ink" },
];

export function Hero() {
  return (
    <section id="overview" className="scroll-mt-[60px] px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="relative isolate mx-auto flex min-h-[78vh] max-w-[1720px] flex-col overflow-hidden rounded-3xl bg-cream shadow-soft ring-1 ring-hairline">
        <img
          src="/images/hero_plant.jpg"
          alt="Concrete plant hall with a gallery of stainless-steel process piping, valves and pumps"
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="kenburns absolute inset-0 -z-20 size-full object-cover object-[70%_center]"
        />
        <div className="hero-frost absolute inset-0 -z-10" aria-hidden="true" />
        <div className="hero-fade absolute inset-0 -z-10" aria-hidden="true" />

        <div className="flex flex-1 items-center px-6 py-14 sm:px-10 lg:px-16 lg:py-20">
          <div className="max-w-[42rem]">
            <p className="inline-flex items-center gap-2.5 rounded-full bg-card/80 px-3.5 py-1.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.16em] text-ink ring-1 ring-hairline backdrop-blur-xl">
              <span className="relative flex size-1.5" aria-hidden="true">
                <span className="absolute inset-0 animate-ping rounded-full bg-cypress opacity-70 motion-reduce:animate-none" />
                <span className="relative size-1.5 rounded-full bg-cypress" />
              </span>
              CAI-1 · OPEN-WEIGHTS GEMMA 4 · APACHE 2.0
            </p>
            <h1 className="mt-6 text-[clamp(2.8rem,5.5vw,4.75rem)] font-bold leading-[1.02] tracking-[-0.035em] text-ink">
              Industrial vision that never guesses.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-[1.55] text-ink-muted">
              Open-weights models for grounded P&amp;ID digitization, 12-sheet plant-graph reasoning, and
              verified safety abstention.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <StudioLink className="h-12 px-6 text-sm" />
              <Link
                to="/"
                hash="method"
                className="inline-flex h-12 items-center justify-center rounded-full bg-card/80 px-6 text-sm font-medium text-ink ring-1 ring-hairline backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:bg-card hover:shadow-lift motion-reduce:hover:translate-y-0"
              >
                Read the method
              </Link>
            </div>
          </div>
        </div>

        <dl className="m-3 grid grid-cols-2 overflow-hidden rounded-2xl bg-card/88 shadow-lift ring-1 ring-hairline backdrop-blur-xl sm:m-4 lg:grid-cols-4">
          {TELEMETRY.map((item, i) => (
            <div
              key={item.label}
              className={cn(
                "flex flex-col-reverse px-5 py-5 lg:px-8 lg:py-6",
                i % 2 === 1 && "border-l border-hairline",
                i > 1 && "border-t border-hairline lg:border-t-0",
                i === 2 && "lg:border-l",
              )}
            >
              <dt className="mt-2 text-[12px] leading-snug text-ink-muted">{item.label}</dt>
              <dd className="font-mono text-[clamp(1.75rem,2.6vw,2.4rem)] font-medium leading-none tracking-[-0.02em] text-ink">
                <CountUp value={item.value} />
              </dd>
              <span className={cn("mb-4 h-1 w-9 rounded-full", item.bar)} aria-hidden="true" />
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
