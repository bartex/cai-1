import { Link } from "@tanstack/react-router";
import { StudioLink } from "@/components/site-header";
import { CountUp, Eyebrow } from "./primitives";

const TELEMETRY = [
  { value: 84.4, label: "plant-graph tasks · both models · std 0.0" },
  { value: 90.0, label: "alarm-flood root causes · E4B" },
  { value: 52.8, label: "MMMU-Engineering · 26B-A4B" },
  { value: 0.0, label: "false-confident answers" },
];

export function Hero() {
  return (
    <section id="overview" className="scroll-mt-[60px]">
      <div className="relative h-[clamp(540px,51vw,780px)] overflow-hidden bg-cream">
        <img
          src="/images/hero_plant.jpg"
          alt="Concrete plant hall with a gallery of stainless-steel process piping, valves and pumps"
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 size-full object-cover object-[70%_center]"
        />
        <div className="hero-fade absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto flex h-full max-w-[1440px] flex-col justify-center px-6 lg:px-12">
          <div className="max-w-[34rem]">
            <Eyebrow className="text-ink">CAI-1 · TWO OPEN MODELS · APACHE 2.0</Eyebrow>
            <h1 className="mt-5 text-[clamp(4.25rem,9.6vw,9.5rem)] font-black leading-[0.88] tracking-[-0.05em] text-ink">
              Read the
              <br />
              plant.
            </h1>
            <p className="mt-7 max-w-[26rem] text-[17px] leading-[1.55] text-ink">
              CAI-1 turns P&amp;ID scans into a plant graph you can question, calls read-only tools to
              answer, and says so when the drawing does not hold the answer.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <StudioLink className="h-11 px-5 text-sm" />
              <Link
                to="/"
                hash="method"
                className="inline-flex h-11 items-center justify-center rounded-[5px] border border-ink bg-background px-5 text-sm font-medium text-ink transition-colors hover:bg-band"
              >
                Read the method
              </Link>
            </div>
          </div>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-px border-t border-ink bg-ink lg:grid-cols-4">
        {TELEMETRY.map((item) => (
          <div key={item.label} className="flex flex-col-reverse bg-background px-6 py-5 lg:px-12 lg:py-6">
            <dt className="mt-2 text-[12px] leading-snug text-ink-muted">{item.label}</dt>
            <dd className="font-mono text-[clamp(1.75rem,2.6vw,2.25rem)] font-medium leading-none tracking-[-0.02em] text-ink">
              <CountUp value={item.value} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
