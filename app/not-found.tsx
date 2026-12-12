/** Stands in for the built-in 404 page, which puts its own title on the browser tab. */
export default function NotFound() {
  return (
    <main style={{ display: "grid", minHeight: "60vh", placeContent: "center", justifyItems: "center", gap: 8, padding: 24, textAlign: "center" }}>
      <h1 style={{ margin: 0, fontSize: 24, fontWeight: 600 }}>404</h1>
      <p style={{ margin: 0 }}>This page could not be found.</p>
    </main>
  );
}
