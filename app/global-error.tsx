"use client";

/** Shown when the whole app fails to render. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <head>
        <title>Fynda</title>
      </head>
      <body style={{ display: "grid", minHeight: "100vh", margin: 0, placeContent: "center", justifyItems: "center", gap: 12, fontFamily: "system-ui, sans-serif" }}>
        <p style={{ margin: 0 }}>This page couldn’t load.</p>
        <button type="button" onClick={reset} style={{ padding: "8px 16px", cursor: "pointer" }}>
          Try again
        </button>
      </body>
    </html>
  );
}
