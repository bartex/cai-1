import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Eyebrow } from "@/components/home/primitives";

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

const BENCHES = [
  ["01", "Drawing scan", "Unseen OPEN100 crops into ISO 15926 DEXPI XML"],
  ["02", "Plant-graph queries", "Multi-turn tool calls across 12 plant sheets"],
  ["03", "Safety traps", "Questions the graph cannot answer"],
  ["04", "Voice", "Spoken questions straight into audio_tower"],
] as const;

function Studio() {
  return (
    <div className="flex min-h-screen flex-col bg-obsidian">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-center px-6 py-16 lg:px-12">
        <Eyebrow className="text-cypress-tint">LIVE STUDIO · WORKBENCH IN PREPARATION</Eyebrow>
        <h1 className="mt-5 max-w-3xl text-[clamp(2.25rem,5vw,4.25rem)] font-bold leading-[1.02] tracking-[-0.03em] text-primary-foreground">
          The workbench opens here.
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-[1.65] text-primary-foreground/70">
          The interactive studio is being assembled. Until it is live, the full results and method are
          on the overview page.
        </p>
        <ul className="mt-10 grid gap-px border border-obsidian-rule bg-obsidian-rule sm:grid-cols-2 lg:grid-cols-4">
          {BENCHES.map(([n, name, body]) => (
            <li key={n} className="bg-obsidian-surface px-6 py-6">
              <p className="font-mono text-[11px] text-cypress-tint">{n}</p>
              <p className="mt-3 text-[16px] font-bold text-primary-foreground">{name}</p>
              <p className="mt-1.5 text-[13px] leading-relaxed text-primary-foreground/60">{body}</p>
            </li>
          ))}
        </ul>
        <div className="mt-10">
          <Link
            to="/"
            hash="overview"
            className="inline-flex h-11 items-center justify-center rounded-[5px] border border-obsidian-rule px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-obsidian-surface"
          >
            <span aria-hidden="true" className="mr-1.5">←</span> Back to overview
          </Link>
        </div>
      </main>
    </div>
  );
}
