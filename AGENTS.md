<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Benchmark chart PNGs live in `public/charts/` and are referenced as `/charts/<file>` (user asked for this location).
- Photos and drawings the pages show live in `public/images/` and are referenced as `/images/<file>` (user asked for this location; do not move them to asset pointers).
- All colors are tokens in `src/styles.css` (`ink`, `rule`, `hairline`, `band`, `card`, `paper`, `cypress`, `navy`, `ochre`, `slate`, `amber` and their `-tint`/`-line` surfaces); components use token classes only, so the palette can change in one place.
- One light palette for every route: there is no dark scope, so never add dark classes or a second token set (user ruled out dark mode).
- Scroll reveals use the `Reveal` primitive and motion is CSS keyframes in `src/styles.css` (no animation library), each with a `prefers-reduced-motion` fallback.
- `/studio` code lives in `src/components/studio/`; every service response is normalized in `api.ts` before a component reads it, because the service returns loosely typed JSON. The Studio mode is the `mode` search param on the route, so the header toggle is plain links. The Studio model is the `model` search param the same way (`MODELS` in `api.ts`); reads are cached per model.
- Real answers saved from the service feed the first views, so nothing shown before a live run is invented: `src/components/studio/sample-data.ts` for the Studio, and `public/data/xray-reads.json` (a copy of `/api/xray/reads`, kept out of the bundle because it is large) for the home X-ray, which the live answer replaces.
- Every sheet on screen is the original PNG from the service (`sheetImageUrl` / `SheetImage`), never a rendered SVG. The saved SVG copies in `public/images/sheets/` are read only as pipe geometry by `src/lib/sheet-svg.ts` for the small home sheets (`SheetMini`); the Studio draws no routes, only `Connector` curves (`src/components/studio/connector.tsx`) between located boxes.
- Box colours come from `boxColor` / `CLASS_COLOR` in `api.ts`, so every drawing uses the same class colours.
- `parseScan` keeps objects, connections and the service `summary` exactly as returned (the service merges repeats; `summarize` runs only when no summary is sent); split region reads go through `splitCrop` and `mergeScans`, so components never count, merge or dedupe detections themselves.
- `postJson` and `getJson` make one request and never retry (the user asked for no automatic retries); a failure surfaces as one error card with a manual Retry.
- The `?` explanations live in `src/components/info.tsx` (`INFO`, `InfoButton`), one place for all modal copy.
- GPU status is one shared store in `src/lib/gpu-status.ts` (header dot, run notes, silent wake-up ping, the 26B-A4B warm-up poll and the request-pending flag), so no component fetches `/health` or `/api/warmup` itself; the Studio route starts and stops the warm-up.
- `SiteHeader` (`src/components/site-header.tsx`) is the single header for every route; each route renders it itself with its variant.
- Home page sections live in `src/components/home/`; shared primitives (`Section`, `SectionHead`, `Metrics`, `Rich`, `Reveal`) in `src/components/home/primitives.tsx`. `Rich` renders backtick spans as mono code, so copy keeps its tags inline.
- External resource URLs (report, code, Hugging Face) live in `src/lib/links.ts`, so every link changes in one place.
