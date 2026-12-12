import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { ModelSwitch, Resources, SiteHeader, StudioStatus } from "@/components/site-header";
import { MODELS } from "@/components/studio/api";
import { startWarmup, stopWarmup } from "@/lib/gpu-status";
import { InfoButton } from "@/components/info";
import { Digitizer } from "@/components/studio/digitizer";
import { AgentDesk } from "@/components/studio/agent-desk";

const TITLE = "CAI-1 Live Studio - read a P&ID sheet, question the plant graph";
const DESCRIPTION =
  "The CAI-1 live workbench: read full OPEN100 P&ID sheets or your own drawing into DEXPI XML, and ask the 12-sheet plant graph by text or voice.";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>): { mode?: "agent"; model?: "26b" } => ({
    ...(search["mode"] === "agent" ? { mode: "agent" as const } : {}),
    ...(search["model"] === "26b" ? { model: "26b" as const } : {}),
  }),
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
  const search = Route.useSearch();
  const agent = search.mode === "agent";
  const mode = agent ? "agent" : "digitizer";
  const model = search.model === "26b" ? "26b" : "e4b";
  // CAI-1-26B-A4B starts on demand: warm it whenever it becomes the selected model, in either mode.
  useEffect(() => {
    if (model === "26b") startWarmup(MODELS["26b"].id);
    else stopWarmup();
  }, [model]);
  useEffect(() => stopWarmup, []);
  return (
    <div className="flex h-dvh flex-col bg-band text-ink">
      <SiteHeader variant="studio" mode={mode} model={model} />
      <div className="flex flex-col gap-2 border-b border-hairline bg-card px-3 py-2 xl:hidden">
        <div className="flex items-center gap-2 md:hidden">
          <ModelSwitch mode={mode} model={model} wide />
          <InfoButton topic="model" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <Resources className="flex" />
          <StudioStatus model={model} className="inline-flex lg:hidden" />
        </div>
      </div>
      <main className="relative min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        <h1 className="sr-only">CAI-1 Live Studio: {agent ? "Plant Graph and Voice Agent" : "P&ID Digitizer"}</h1>
        {agent ? <AgentDesk model={model} /> : <Digitizer model={model} />}
      </main>
    </div>
  );
}
