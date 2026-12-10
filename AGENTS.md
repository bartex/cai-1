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
- All colors are tokens in `src/styles.css` (`ink`, `rule`, `hairline`, `band`, `card`, `cypress`, `navy`, `paper`); components use token classes only, so the palette can change in one place.
- Dark areas wrap themselves in the `studio-scope` class, which re-points the same tokens to the obsidian palette; never write separate dark classes.
- Scroll reveals use the `Reveal` primitive and motion is CSS keyframes in `src/styles.css` (no animation library), each with a `prefers-reduced-motion` fallback.
- `/studio` code lives in `src/components/studio/`; every Modal response is normalized in `api.ts` before a component reads it, because the service returns loosely typed JSON.
- `SiteHeader` (`src/components/site-header.tsx`) is the single header for every route; each route renders it itself so `/` and `/studio` stay identical.
- Home page sections live in `src/components/home/`; shared primitives (`Section`, `SectionHead`, `Rich`, `CountUp`, `Reveal`) in `src/components/home/primitives.tsx`. `Rich` renders backtick spans as mono code, so copy keeps its tags inline.
