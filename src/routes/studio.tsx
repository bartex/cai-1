import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/home/closing";
import { Workbench } from "@/components/studio/workbench";

const TITLE = "CAI-1 Live Studio - try the models on held-out P&IDs";
const DESCRIPTION =
  "The CAI-1 live workbench: scan held-out P&ID crops, query the plant graph with read-only tools, test safety traps and ask by voice.";

export const Route = createFileRoute("/studio")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Studio,
});

const METRICS = [
  ["84.4%", "Gate 2"],
  ["90.0%", "Gate 5 RCA"],
  ["52.8%", "MMMU-Eng"],
  ["0.0%", "false-confident"],
] as const;

function Studio() {
  return (
    <div className="studio-scope flex min-h-screen flex-col bg-background">
      <SiteHeader variant="studio" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-12 lg:py-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div className="min-w-0">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.2em] text-cypress-tint">
              L4 SPLIT WORKBENCH · LIVE ON MODAL L40S
            </p>
            <h1 className="mt-2 text-[clamp(1.25rem,2vw,1.6rem)] font-bold leading-tight tracking-[-0.02em] text-ink">
              CAI-1 reads P&amp;ID drawings and answers plant-graph questions.
            </h1>
          </div>
          <dl className="flex flex-wrap gap-2">
            {METRICS.map(([value, label]) => (
              <div
                key={label}
                className="flex items-baseline gap-2 rounded-full bg-card px-3.5 py-1.5 ring-1 ring-hairline"
              >
                <dt className="order-2 text-[11.5px] text-ink-muted">{label}</dt>
                <dd className="font-mono text-[12.5px] font-medium tabular-nums text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <Workbench />
      </main>
      <SiteFooter />
    </div>
  );
}
