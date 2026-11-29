# Idea enrichment run

Nik asked (2026-11-29) for every idea to be enhanced with analysis, tables, images, market analysis and references.

**Progress lives in the database:** an idea is done when its body contains `## Deep dive`.

```sql
select count(*) from ideas where position('## Deep dive' in body) > 0;
```

## Rules

- Real research per idea. Never fill a template with guesses; attribute claims and say what was not checked.
- Sections: bottom line, problem and buyer, competitors, market analysis, wedges, MVP, risks, next steps, references.
- Prepend the deep dive and keep all earlier text. Fill highlights only when empty.
- Images: only ones we draw ourselves from sourced data (`public/idea-images/`). Do not copy third-party photos.
- Order: Nik's recent captures with a clear concept, then Shortlisted ideas, then the rest. One-line stubs and bare links need a clear concept before research.

## Log

| Date | Batch | Done in total |
| --- | --- | --- |
| 2026-11-29 | Sample: Shopify subscriptions app | 1 |
| 2026-11-29 | Teleprompter, AI motion designer, breathing app, Slack for AI agents, vibe coding platform | 6 |
