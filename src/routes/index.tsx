import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/components/home/hero";
import { Story } from "@/components/home/story";
import { Models } from "@/components/home/models";
import { Safety } from "@/components/home/safety";
import { Benchmarks } from "@/components/home/benchmarks";
import { Method } from "@/components/home/method";
import { Platforms, Reproduce, SiteFooter, StudioPortal } from "@/components/home/closing";

const TITLE = "CAI-1 - Read the plant. Open P&ID and plant-graph models";
const DESCRIPTION =
  "CAI-1 turns P&ID scans into a plant graph you can question, calls read-only tools to answer, and says so when the drawing does not hold the answer. Two open models, Apache 2.0.";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background text-ink">
      <SiteHeader />
      <main>
        <Hero />
        <Story />
        <Models />
        <Safety />
        <Benchmarks />
        <Method />
        <StudioPortal />
        <Reproduce />
        <Platforms />
      </main>
      <SiteFooter />
    </div>
  );
}
