import { Link } from "@tanstack/react-router";
import { StudioLink } from "@/components/site-header";

const METRICS = [
  { value: "84.4%", label: "plant-graph tasks solved", note: "Gate 2 · base 30.4%" },
  { value: "61.6%", label: "symbols found on OPEN100 drawings", note: "Gate 1 BBox F1 · base 0.0%" },
  { value: "8 of 16", label: "spoken questions answered with zero ASR", note: "base 1 of 16" },
];

// Inspection cards, in the photo's own pixel grid (1344 x 756) so each reticle stays on its pipe.
const HUD = [
  { tag: "PT-14087", badge: "READ", lines: ["TRANSMITTER", "SHEET 0 · PID 140-1"], card: [1064, 316], at: [1228, 482], amber: false },
  { tag: "MSIV-1402", badge: "READ", lines: ["ISOLATION", "7 HOPS FROM PT-14087"], card: [1000, 150], at: [1031, 367], amber: false },
  { tag: "ABSTAIN GUARD", badge: "TRAP", lines: ["0 OF 36 TRAPS GUESSED", "3 SEEDS"], card: [1040, 540], at: [938, 586], amber: true },
] as const;
const CARD_W = 226;
const CARD_H = 84;

function Hud() {
  return (
    <svg
      viewBox="0 0 1344 756"
      preserveAspectRatio="xMaxYMid slice"
      className="absolute inset-0 hidden size-full lg:block"
      role="img"
      aria-label="Inspection cards on the plant photo: PT-14087 transmitter on sheet 0, MSIV-1402 isolation valve 7 hops away, and the abstain guard with 0 of 36 traps guessed"
    >
      {HUD.map((h) => {
        const [cx, cy] = h.card;
        const [x, y] = h.at;
        // The leader leaves the card edge that faces the reticle.
        const fromX = x < cx ? cx : x > cx + CARD_W ? cx + CARD_W : x;
        const fromY = y > cy + CARD_H ? cy + CARD_H : y < cy ? cy : cy + CARD_H / 2;
        const tone = h.amber ? "var(--amber)" : "var(--cypress)";
        return (
          <g key={h.tag}>
            <line x1={fromX} y1={fromY} x2={x} y2={y} stroke="var(--card)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
            <path
              d={`M${x - 22} ${y - 12}V${y - 22}H${x - 12}M${x + 12} ${y - 22}H${x + 22}V${y - 12}M${x + 22} ${y + 12}V${y + 22}H${x + 12}M${x - 12} ${y + 22}H${x - 22}V${y + 12}`}
              fill="none"
              stroke="var(--card)"
              strokeWidth={1.25}
              vectorEffect="non-scaling-stroke"
            />
            <circle cx={x} cy={y} r={4} fill="var(--card)" stroke={tone} strokeWidth={1.5} />
            {/* The card shrinks to 90% on narrower screens, around the point its leader touches. */}
            <g className="max-[1280px]:scale-90" style={{ transformOrigin: `${fromX}px ${fromY}px` }}>
            <rect x={cx} y={cy} width={CARD_W} height={CARD_H} rx={3} fill="var(--card)" stroke="var(--hairline)" />
            <line x1={cx} y1={cy + 38} x2={cx + CARD_W} y2={cy + 38} stroke="var(--hairline)" />
            <text x={cx + 14} y={cy + 25} className="fill-ink font-mono text-[14px] font-medium">
              {h.tag}
            </text>
            <rect
              x={cx + CARD_W - 58}
              y={cy + 10}
              width={46}
              height={19}
              rx={3}
              fill={h.amber ? "var(--amber-tint)" : "var(--cypress-tint)"}
              stroke={h.amber ? "var(--amber-line)" : "var(--cypress-line)"}
            />
            <text x={cx + CARD_W - 35} y={cy + 23.5} textAnchor="middle" fill={tone} className="font-mono text-[9.5px] font-medium">
              {h.badge}
            </text>
            {h.lines.map((line, i) => (
              <text
                key={line}
                x={cx + 14}
                y={cy + 56 + i * 15}
                className="fill-ink-muted font-mono text-[9.5px]"
                style={{ letterSpacing: "0.08em" }}
              >
                {line}
              </text>
            ))}
            </g>
          </g>
        );
      })}
    </svg>
  );
}

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden bg-band">
      <div className="relative h-64 sm:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[62%]">
        <img
          src="/images/hero_plant.jpg"
          alt="Concrete plant hall with a gallery of stainless-steel process piping, valves and pumps"
          width={1344}
          height={756}
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 size-full object-cover object-right"
        />
        <Hud />
      </div>
      <div aria-hidden="true" className="hero-scrim pointer-events-none absolute inset-0 hidden lg:block" />

      <div className="relative mx-auto flex max-w-[1440px] items-center px-5 py-12 lg:min-h-[min(calc(100dvh-60px),780px)] lg:px-12 lg:py-20">
        <div className="w-full max-w-[520px]">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-ink-muted">
            CAI-1 · OPEN WEIGHTS · APACHE 2.0
          </p>
          <h1 className="mt-5 text-[clamp(2.6rem,5.2vw,4.1rem)] font-bold leading-[1.02] tracking-[-0.04em] text-ink">
            Industrial vision that <span className="text-cypress">never guesses.</span>
          </h1>
          <p className="mt-6 text-[17px] leading-[1.6] text-ink">
            CAI-1 reads P&amp;ID drawings, queries a 12-sheet plant graph through read-only tools, and abstains when
            the drawing does not say. Two open Gemma 4 fine-tunes, Apache 2.0.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <StudioLink className="h-11 px-5 text-[14px]" />
            <Link
              to="/"
              hash="xray"
              className="inline-flex h-11 items-center justify-center rounded-full border border-rule bg-card px-5 text-[14px] font-medium text-ink transition-colors duration-200 hover:bg-band focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cypress"
            >
              See the X-ray
            </Link>
          </div>
          <dl className="mt-10 border-t border-ink/70">
            {METRICS.map((m) => (
              <div key={m.label} className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-baseline gap-4 border-b border-hairline py-3.5">
                <dt className="order-2 text-[13.5px] leading-snug text-ink">
                  {m.label}
                  <span className="mt-0.5 block font-mono text-[11px] text-ink-muted">{m.note}</span>
                </dt>
                <dd className="font-mono text-[22px] font-medium leading-none tracking-[-0.02em] tabular-nums text-ink">
                  {m.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
