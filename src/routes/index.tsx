import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Hero } from "@/components/home/hero";
import { Xray } from "@/components/home/xray";
import { Agent } from "@/components/home/agent";
import { Voice } from "@/components/home/voice";
import { Benchmarks } from "@/components/home/benchmarks";
import { Models } from "@/components/home/models";
import { SiteFooter, Stack } from "@/components/home/stack";

const TITLE = "CAI-1 - Industrial vision that never guesses";
const DESCRIPTION =
  "CAI-1 reads P&ID drawings, queries a 12-sheet plant graph through read-only tools, and abstains when the drawing does not say. Two open Gemma 4 fine-tunes, Apache 2.0.";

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
    <div className="min-h-screen bg-band text-ink">
      <SiteHeader />
      <main>
        <Hero />
        <Xray />
        <Agent />
        <Voice />
        <Benchmarks />
        <Models />
        <Stack />
      </main>
      <SiteFooter />
    </div>
  );
}
