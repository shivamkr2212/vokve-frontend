/**
 * Structured data for search engines. `<` is escaped so no text the panel
 * holds — a question, a company name — can close the script tag early.
 */
export function JsonLd({ data }: { data: Record<string, unknown> | null }) {
  if (!data) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />;
}
