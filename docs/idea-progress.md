# Personal idea tracking and inline editing

Canvas is the selected idea-page design, with **Panels** selected as the default details layout. The comparison switcher still offers Split, Panels and Reading through the `body` URL parameter; new links without a variation use Panels. The Canvas header stays the same.

## Personal stages

The status menu stores a private stage under the authenticated user and stable idea ID. It works independently of favorites. An unset stage displays **Set status**; choosing **Clear status** removes that user's tracker entry. Signed-out badges display **No status** when unset. There is no visible “My status” label. `/dashboard?section=ideas` lists tracked ideas, filters them by stage, and lets the user update stages there. The dashboard overview also includes recent tracked ideas. The navigation and headings use **Idea tracker**, since these are catalog ideas a user is considering rather than ideas they own.

The fixed stage options are:

- Raw, To Review, Under Review, Reviewed, Analyzed, Potential, 🔥Ready for build
- In Progress, MVP / Build
- Live / Launched, Paused, Killed, Archived

The ideas page shows buckets as tabs (All, To review, In review, Shortlisted, Ready to build, Rejected, and No status when any exist) with one button per bucket beside the open idea (a bucket is the user's stage; the full stage menu stays on cards, the table and the tracker). **Rejected** is the `Killed` stage.

No stage is chosen automatically. Listing publication (`draft` / `published`) stays separate. Stages are stored only in Fynda Idea, per user, for admins and members alike. Idea Vault in Notion was retired on 2026-11-28 and nothing is written to Notion.

Idea cards and preview footers also show the personal stage. Every signed-in account can change its own stage directly on these surfaces, as well as on the tracker and full idea page. Nik confirmed these controls use the existing personal stage rather than a shared listing stage. Selectors and favorites are separate from the card's preview link.

The custom menu uses grouped stage options, colored indicators and a selected checkmark. A native auto popover provides top-layer placement and outside-click dismissal, including inside the native preview dialog. Positioning flips above the trigger near the bottom edge and keeps the list inside the viewport. Arrow keys, Home/End and typeahead move focus; Enter/Space choose a stage; Escape closes the menu and restores trigger focus without closing the preview. Stages remain optional; catalog stages are not automatically assigned as personal stages.

Cards, previews, and full-page selectors share an account-scoped client store. Visible cards load all tracked stages in one request, and successful saves update every mounted selector for the same idea. Reads revalidate on mount; failed saves retain the saved stage. Responses identify their authenticated owner, and saves include an expected account precondition so an account switch cannot silently apply an old view's change to a different account.

The preview footer places the listing's saved update date (UTC) and credited `authorName` on one line on the left, with the personal stage on the right. Long author names truncate rather than breaking the metadata into separate lines. **By** uses the existing author field; the database does not currently record a separate last-editor identity. Missing metadata displays **Not recorded**; partial previews show a loading placeholder until fetched.

`GET /api/idea-progress` returns only the authenticated account's tracked published ideas. Optional `ideaId` filters one idea. `PATCH` accepts `{ ideaId, status }`, with `null` clearing a stage. The owner always comes from verified session/API authentication; client-supplied user IDs are ignored. Responses are private and uncached.

Apply `data/sql/44_user_idea_progress.sql` before deployment. The `user_idea_progress` table uses a composite `(user_id, idea_id)` key, foreign keys, a status constraint, and owner-only row-level security. Renaming an idea preserves its tracked stages; dashboard links use the current slug. The existing app access gate is preserved.

## Inline listing edits

Admins see pencils on the overview, key points, details/tags/categories, full body, and individual top-level Markdown sections. Editing and saving happen within the current page. Failed saves preserve the draft; cancelling restores keyboard focus to the edit button.

`PATCH /api/admin/ideas/{id}/sections` validates a specific section payload and requires the database-backed admin role and verified authentication. A revision precondition prevents stale edits from overwriting a newer snapshot. Section slicing preserves all source outside the edited section, including intros, neighboring sections, and fenced code. The body still renders as one Markdown document, preserving cross-section references.

Listing edits increment the content revision, which protects against stale overwrites.

## Verification

With an explicit `TEST_DATABASE_URL` and migrations 43/44 applied:

```sh
node --conditions=react-server --import tsx --test tests/idea-progress.test.ts
```

Database fixtures, credential-free test identities, and edits are all rolled back. Tests cover source preservation, validated section fields, per-user isolation, actual RLS enforcement, stable ID tracking after renames, and revision conflicts. Without the environment variable, database tests are skipped.

## Directory controls

The Ideas toolbar has status, favorites-only and featured-only filters, five sorts (updated, newest added, oldest added, title and score) and several views. Controls persist in the URL, combine with search, and reset pagination when their result set changes. Server filters, counts and order run before pagination; favorites remain first in every sort. Status filters read the signed-in user's own stages. The `scope=effective&ideaIds=…` GET mode on `/api/idea-progress` accepts at most 100 published idea IDs and returns that user's stages. Responses are private and uncached.

## Table view and search polish (2026-10-19)

The directory now supports **Grid**, **List** and **Table** through the `view` URL parameter. Table view uses a semantic table with idea/summary, category, status, updated date and saved columns. Idea links open the same preview dialog; stage and favorite controls share the existing account-scoped state. Updated dates reuse the preview formatter. Narrow screens scroll the table inside its own focusable region rather than overflowing the page; loading uses table-shaped shimmer rows.

List favorites sit in the right-side action group beside status, instead of being stranded at the end of the title column. A **Clear search** button appears only when the search field contains text. It clears the query, resets pagination, preserves filters/sort/view and restores input focus.
