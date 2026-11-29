# Idea buckets

Every signed-in user sorts published ideas into their own private buckets. An idea is in at most one bucket per user. New users start with To review, In review, Shortlisted, Ready to build and Rejected, and can create (up to 50), rename or delete buckets; the last one cannot be deleted. Deleting a bucket leaves its ideas in no bucket.

- Tables: `idea_buckets`, `idea_bucket_items` (`data/sql/45_idea_buckets.sql`). The migration copied the earlier fixed stages from `user_idea_progress`, which is no longer read.
- API: `GET/POST /api/buckets`, `PATCH/DELETE /api/buckets/{id}`, `POST /api/buckets/move`. The owner always comes from verified authentication.
- The ideas page view (three columns, grid, list, table) is chosen in dashboard preferences and stored in the `fynda-idea-view` cookie.
- UI: a Bucket section in the ideas page Filter dropdown (`?bucket=<id>` or `none`), buttons beside the open idea, a select on cards, table rows and previews, and the dashboard's Buckets section.

## Inline listing edits

Admins edit ideas in place. `PATCH /api/admin/ideas/{id}/sections` validates a section payload, requires the database-backed admin role and uses a revision precondition so stale edits cannot overwrite a newer snapshot.

## Tests

`node --conditions=react-server --import tsx --test tests/idea-buckets.test.ts tests/idea-sections.test.ts tests/idea-directory.test.ts`. Database tests need `TEST_DATABASE_URL` and are otherwise skipped.
