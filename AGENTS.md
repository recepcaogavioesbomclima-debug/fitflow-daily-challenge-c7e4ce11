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
- Mobile-first screens wrap in `src/components/fit/AppShell.tsx` (max-w-md column + bottom nav) — keeps the phone-app look from the reference image consistent.
- Sample exercise data lives in `src/lib/fit-data.ts` until a database exists — single place to swap for real data.
- Signed-in screens live under `src/routes/_authenticated/` (client-only gate, Google sign-in at `/auth`) — session is in browser storage.
- Student data is read/written from the browser via the Cloud client with per-user RLS; helpers in `src/lib/evolution.ts` — one place for queries.
- Body photos go to the private `body-photos` bucket under `<user_id>/...`, shown only via 1h signed URLs — health data (LGPD).
- Never show sample numbers as if they were the student's: empty states instead — product rule from the brief.
- Body Fat AI results live in `body_fat_records` with `kind` formula | bioimpedance | visual; never chart or compare across kinds, and `visual` rows never hold body_fat_pct (DB check); photo-only estimates (range, central guess, confidence, reference sex) go in visual_range_low/high + ai_report jsonb; the reference bands are `VISUAL_BANDS` in `src/lib/bodyfat.ts` — brief forbids mixing methods.
- Body-fat formulas are pure functions in `src/lib/bodyfat.ts` (tested in `src/test/bodyfat.test.ts`); AI text via server fn `src/lib/bodyfat-ai.functions.ts` (auth middleware, photos signed server-side with the user's own client).
