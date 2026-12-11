import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site-header";
import { Digitizer } from "@/components/studio/digitizer";
import { AgentDesk } from "@/components/studio/agent-desk";

const TITLE = "CAI-1 Live Studio - read a P&ID sheet, question the plant graph";
const DESCRIPTION =
  "The CAI-1 live workbench: read full OPEN100 P&ID sheets or your own drawing into DEXPI XML, and ask the 12-sheet plant graph by text or voice.";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>): { mode?: "agent" } =>
    search["mode"] === "agent" ? { mode: "agent" } : {},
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

function Studio() {
  const { mode } = Route.useSearch();
  const agent = mode === "agent";
  return (
    <div className="flex h-dvh flex-col bg-band text-ink">
      <SiteHeader variant="studio" mode={agent ? "agent" : "digitizer"} />
      <main className="relative min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <h1 className="sr-only">CAI-1 Live Studio: {agent ? "Plant Graph and Voice Agent" : "P&ID Digitizer"}</h1>
        {agent ? <AgentDesk /> : <Digitizer />}
      </main>
    </div>
  );
}
