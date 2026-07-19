/**
 * Renders a JSON-LD structured-data script. Content lives in <head>/<body> as
 * machine-readable metadata only — it is never shown to the reader.
 */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      // Structured data is trusted, static content built on the server.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
